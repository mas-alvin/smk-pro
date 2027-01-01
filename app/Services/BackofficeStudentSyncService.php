<?php

namespace App\Services;

use App\Models\Person;
use App\Models\StudentProfile;
use App\Services\BackofficeApiService\BackofficeApiClient;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

/**
 * Memperbarui data siswa lokal dari GET /students/sync.
 *
 * Aturan aman:
 *  - hanya field yang dikirim backoffice (dan tidak kosong) yang ditimpa;
 *  - rombel, kartu RFID, dan alamat tidak disentuh;
 *  - tidak pernah menghapus siswa, dan tidak menghidupkan lagi siswa yang sudah dihapus.
 */
class BackofficeStudentSyncService
{
    private const DETERMINISTIC_PREFIX = '01950000-0000-7000-8000-';

    public function __construct(private readonly BackofficeApiClient $backoffice) {}

    /**
     * @param  list<int>|null  $onlyStudentIds  id siswa di backoffice; null = semua
     * @return array{total:int, created:int, updated:int, unchanged:int, ignored:int, issues:list<string>}
     */
    public function sync(?array $onlyStudentIds = null): array
    {
        $items = $this->backoffice->syncStudents();

        if ($onlyStudentIds !== null) {
            $items = array_values(array_filter($items, fn (array $i) => in_array((int) ($i['id'] ?? 0), $onlyStudentIds, true)));
        }

        $report = ['total' => count($items), 'created' => 0, 'updated' => 0, 'unchanged' => 0, 'ignored' => 0, 'issues' => []];

        // Siswa yang diminta tetapi belum muncul di data sync harus terlihat oleh operator
        $missing = count($onlyStudentIds ?? []) - count($items);
        if ($missing > 0) {
            $report['issues'][] = "{$missing} siswa belum muncul di data sinkronisasi backoffice.";
        }

        foreach ($items as $item) {
            $name = $item['identity']['full_name'] ?? $item['person']['full_name'] ?? 'Tanpa Nama';
            try {
                [$outcome, $issue] = DB::transaction(fn () => $this->apply($item, trim((string) $name)));
                if ($issue !== null) {
                    $report['issues'][] = "{$name}: {$issue}";
                } else {
                    $report[$outcome]++;
                }
            } catch (Throwable $e) {
                report($e);
                $report['issues'][] = "{$name}: gagal disimpan.";
            }
        }

        return $report;
    }

    /**
     * @return array{0:string, 1:?string} [hasil, masalah]
     */
    private function apply(array $item, string $name): array
    {
        $centralId = (int) ($item['person_id'] ?? 0);
        if ($centralId <= 0) {
            return ['ignored', 'data tanpa person_id.'];
        }

        $identity = $item['identity'] ?? [];
        $remote = $item['person'] ?? [];
        $enrollment = $item['enrollment'] ?? [];
        $uuid = DatacenterSyncService::deterministicUuid($centralId);

        // Urutan nomor induk sama dengan sinkronisasi datacenter: NISN, NIS, NIK
        $numbers = array_values(array_filter(array_map(
            fn ($v) => trim((string) $v),
            [$item['nisn'] ?? null, $item['nipd'] ?? null, $identity['identity_number'] ?? null],
        )));

        $person = Person::withTrashed()->where('central_user_uuid', $uuid)->first();

        if (! $person && $numbers !== []) {
            $matches = Person::withTrashed()->where('person_type', 'STUDENT')->whereIn('identity_number', $numbers)->get();
            if ($matches->count() > 1) {
                return ['ignored', 'nomor induk cocok dengan lebih dari satu data lokal.'];
            }
            $person = $matches->first();
            if ($person && str_starts_with((string) $person->central_user_uuid, self::DETERMINISTIC_PREFIX)) {
                return ['ignored', 'nomor induk sudah dipakai data pusat yang lain.'];
            }
        }

        if ($person?->trashed()) {
            return ['ignored', 'sudah dihapus di SMK, tidak dipulihkan otomatis.'];
        }

        $isActive = (bool) ($enrollment['is_active'] ?? false);

        if (! $person) {
            // Alumni / siswa nonaktif yang belum pernah ada di SMK tidak dibuat
            if (! $isActive) {
                return ['ignored', null];
            }
            $isPutri = ($identity['gender'] ?? null) === 'P';
            $person = new Person([
                'central_user_uuid' => $uuid,
                'educational_unit_uuid' => $isPutri ? DatacenterSyncService::UNIT_UUID_PUTRI : DatacenterSyncService::UNIT_UUID_PUTRA,
                'unit_code' => $isPutri ? 'UNIT-SMK-PI' : 'UNIT-SMK-PA',
                'unit_placement' => $isPutri ? 'Putri' : 'Putra',
                'person_type' => 'STUDENT',
                'identity_number' => "SMK-S-{$centralId}",
            ]);
        }

        $isNew = ! $person->exists;

        $person->fill($this->filled([
            'full_name' => $this->limit($name, 160),
            'gender' => $identity['gender'] ?? null,
            'identity_number' => $this->limit($numbers[0] ?? null, 50),
            'guardian_phone' => $this->limit($identity['guardian_phone'] ?? null, 30),
            'status' => $this->status($enrollment['status']['code'] ?? null, $isActive),
        ]));
        $changed = $person->isDirty();
        $person->synced_at = now();
        $person->save();

        $profile = StudentProfile::query()->firstOrNew(['person_id' => $person->id]);
        $profile->fill($this->filled([
            'birth_place' => $this->limit($remote['birth_place'] ?? null, 120),
            'birth_date' => $this->limit($remote['birth_date'] ?? null, 60),
            'religion' => $this->limit($remote['religion']['name'] ?? null, 40),
            'entry_year' => $this->limit($enrollment['entry_year'] ?? null, 30),
            'phone' => ($identity['guardian_phone_source'] ?? null) === 'student'
                ? $this->limit($identity['guardian_phone'] ?? null, 30)
                : null,
        ]));

        // Foto yang diunggah di SMK tidak ditimpa
        $photo = $remote['photo']['thumbnail_url'] ?? $remote['photo']['url'] ?? null;
        if ($photo && (empty($profile->photo) || str_starts_with((string) $profile->photo, 'http'))) {
            $profile->photo = $photo;
        }

        $changed = $changed || $profile->isDirty();
        $profile->save();

        return [$isNew ? 'created' : ($changed ? 'updated' : 'unchanged'), null];
    }

    private function status(?string $code, bool $isActive): string
    {
        return match (strtoupper((string) $code)) {
            'GRADUATED' => 'GRADUATED',
            'TRANSFERRED' => 'MUTATED',
            'DROPPED' => 'INACTIVE',
            default => $isActive ? 'ACTIVE' : 'INACTIVE',
        };
    }

    private function limit(mixed $value, int $max): ?string
    {
        $value = trim((string) $value);

        return $value === '' ? null : Str::limit($value, $max, '');
    }

    private function filled(array $values): array
    {
        return array_filter($values, fn ($v) => $v !== null && $v !== '');
    }
}
