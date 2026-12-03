<?php

namespace App\Services;

use App\Models\AttendanceDevice;
use App\Models\Person;
use App\Models\PersonCredential;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PersonCredentialService
{
    /**
     * Ambil daftar kartu RFID terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, PersonCredential>,
     *     summary: array<string, int>,
     *     student_options: array<int, array<string, mixed>>,
     *     device_options: array<int, array<string, mixed>>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $status, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedStatus = trim($status);
        $trimmedSearch = trim($search);

        $query = PersonCredential::query()
            ->select(PersonCredential::LIST_COLUMNS)
            ->where('credential_type', 'RFID')
            ->with([
                'person:id,full_name,identity_number,unit_placement',
                'device:id,device_name',
            ])
            ->withCount('allowedDevices')
            ->orderByRaw("CASE status WHEN 'ACTIVE' THEN 0 WHEN 'UNLINKED' THEN 1 ELSE 2 END")
            ->orderByDesc('id');

        if (in_array($trimmedStatus, ['ACTIVE', 'UNLINKED', 'BLOCKED', 'LOST'], true)) {
            $query->where('status', $trimmedStatus);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('credential_value', 'like', '%'.$trimmedSearch.'%')
                    ->orWhereHas('person', fn ($q) => $q->where('full_name', 'like', '%'.$trimmedSearch.'%')
                        ->orWhere('identity_number', 'like', '%'.$trimmedSearch.'%'));
            });
        }

        $studentOptions = Person::query()
            ->select(['id', 'full_name', 'identity_number', 'unit_placement'])
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->orderBy('full_name')
            ->get()
            ->map(fn (Person $p): array => [
                'id' => $p->id,
                'full_name' => $p->full_name,
                'identity_number' => $p->identity_number,
                'unit_placement' => $p->unit_placement,
            ])
            ->all();

        $deviceOptions = AttendanceDevice::query()
            ->select(AttendanceDevice::OPTION_COLUMNS)
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get()
            ->map(fn (AttendanceDevice $d): array => [
                'id' => $d->id,
                'device_name' => $d->device_name,
                'device_type' => $d->device_type,
            ])
            ->all();

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'student_options' => $studentOptions,
            'device_options' => $deviceOptions,
            'selected_columns' => PersonCredential::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA detail lazy kartu (alasan blokir & daftar terminal yang diizinkan).
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(PersonCredential $credential): array
    {
        $loaded = PersonCredential::query()
            ->select(PersonCredential::LAZY_DETAIL_COLUMNS)
            ->with(['allowedDevices:id,device_name'])
            ->findOrFail($credential->id);

        return [
            'id' => $loaded->id,
            'block_reason' => $loaded->block_reason ?? '',
            'device_ids' => $loaded->allowedDevices->pluck('id')->map(fn ($id): int => (int) $id)->values()->all(),
            'selected_columns' => PersonCredential::LAZY_DETAIL_COLUMNS,
        ];
    }

    /**
     * Daftarkan kartu RFID baru secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: PersonCredential, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function create(array $data): array
    {
        $created = DB::transaction(function () use ($data): PersonCredential {
            $personId = ! empty($data['person_id']) ? (int) $data['person_id'] : null;
            $status = $data['status'] ?? ($personId ? 'ACTIVE' : 'UNLINKED');
            if (! $personId && $status === 'ACTIVE') {
                $status = 'UNLINKED';
            }

            if ($personId) {
                $this->validatePersonIsStudent($personId);
                PersonCredential::query()
                    ->where('person_id', $personId)
                    ->where('credential_type', 'RFID')
                    ->where('is_active', true)
                    ->update(['is_active' => false, 'status' => 'UNLINKED', 'person_id' => null]);
            }

            $deviceIds = array_values(array_unique(array_map('intval', (array) ($data['device_ids'] ?? []))));
            $primaryDeviceId = ! empty($data['device_id']) ? (int) $data['device_id'] : ($deviceIds[0] ?? null);

            $credential = PersonCredential::query()->create([
                'person_id' => $personId,
                'device_id' => $primaryDeviceId,
                'credential_type' => 'RFID',
                'credential_value' => strtoupper(trim((string) $data['credential_value'])),
                'status' => $status,
                'is_active' => $status === 'ACTIVE' && $personId !== null,
                'block_reason' => $status === 'BLOCKED' ? ($data['block_reason'] ?? null) : null,
                'issued_at' => now(),
                'blocked_at' => $status === 'BLOCKED' ? now() : null,
            ]);

            if (count($deviceIds) > 0) {
                $credential->allowedDevices()->sync($deviceIds);
            } elseif ($primaryDeviceId) {
                $credential->allowedDevices()->sync([$primaryDeviceId]);
            }

            return $credential;
        });

        return [
            'record' => $this->loadProjected($created->id),
            'detail' => $this->getLazyDetail($created),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Perbarui penautan pemilik, akses gerbang, atau status kartu secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: PersonCredential, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function update(PersonCredential $credential, array $data): array
    {
        DB::transaction(function () use ($credential, $data): void {
            $personId = ! empty($data['person_id']) ? (int) $data['person_id'] : null;
            $status = $data['status'];
            if (! $personId && $status === 'ACTIVE') {
                $status = 'UNLINKED';
            }

            if ($personId) {
                $this->validatePersonIsStudent($personId);
                PersonCredential::query()
                    ->where('person_id', $personId)
                    ->where('credential_type', 'RFID')
                    ->where('id', '!=', $credential->id)
                    ->update(['is_active' => false, 'status' => 'UNLINKED', 'person_id' => null]);
            }

            $deviceIds = array_values(array_unique(array_map('intval', (array) ($data['device_ids'] ?? []))));
            $primaryDeviceId = ! empty($data['device_id']) ? (int) $data['device_id'] : ($deviceIds[0] ?? $credential->device_id);

            $credential->update([
                'person_id' => $status === 'UNLINKED' ? null : $personId,
                'device_id' => $primaryDeviceId,
                'credential_value' => strtoupper(trim((string) $data['credential_value'])),
                'status' => $status,
                'is_active' => $status === 'ACTIVE' && $personId !== null,
                'block_reason' => in_array($status, ['BLOCKED', 'LOST'], true) ? ($data['block_reason'] ?? 'Diblokir oleh administrator') : null,
                'blocked_at' => in_array($status, ['BLOCKED', 'LOST'], true) ? now() : null,
            ]);

            if (array_key_exists('device_ids', $data)) {
                $credential->allowedDevices()->sync($deviceIds);
            }
        });

        return [
            'record' => $this->loadProjected($credential->id),
            'detail' => $this->getLazyDetail($credential),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Lepas tautan pemilik kartu ke stok cadangan.
     *
     * @return array{record: PersonCredential, summary: array<string, int>}
     */
    public function unlink(PersonCredential $credential): array
    {
        $credential->update([
            'person_id' => null,
            'status' => 'UNLINKED',
            'is_active' => false,
            'block_reason' => null,
            'blocked_at' => null,
        ]);

        return [
            'record' => $this->loadProjected($credential->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Blokir atau buka blokir kartu RFID secara atomik.
     *
     * @return array{record: PersonCredential, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function toggleBlock(PersonCredential $credential, ?string $reason = null): array
    {
        $willBlock = $credential->status !== 'BLOCKED';
        $nextStatus = $willBlock ? 'BLOCKED' : ($credential->person_id ? 'ACTIVE' : 'UNLINKED');

        $credential->update([
            'status' => $nextStatus,
            'is_active' => $nextStatus === 'ACTIVE',
            'block_reason' => $willBlock ? (trim((string) $reason) ?: 'Diblokir administrator keamanan gerbang') : null,
            'blocked_at' => $willBlock ? now() : null,
        ]);

        return [
            'record' => $this->loadProjected($credential->id),
            'detail' => $this->getLazyDetail($credential),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hitung ringkasan status seluruh kartu RFID.
     *
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        $base = PersonCredential::query()->where('credential_type', 'RFID');

        return [
            'total_cards' => (clone $base)->count(),
            'active_cards' => (clone $base)->where('status', 'ACTIVE')->count(),
            'unlinked_cards' => (clone $base)->where('status', 'UNLINKED')->count(),
            'blocked_cards' => (clone $base)->whereIn('status', ['BLOCKED', 'LOST'])->count(),
        ];
    }

    private function loadProjected(int $id): PersonCredential
    {
        return PersonCredential::query()
            ->select(PersonCredential::LIST_COLUMNS)
            ->with(['person:id,full_name,identity_number,unit_placement', 'device:id,device_name'])
            ->withCount('allowedDevices')
            ->findOrFail($id);
    }

    private function validatePersonIsStudent(int $personId): void
    {
        $exists = Person::query()->where('id', $personId)->where('person_type', 'STUDENT')->exists();
        if (! $exists) {
            throw ValidationException::withMessages([
                'person_id' => 'Kartu RFID hanya dapat ditautkan ke data siswa yang valid.',
            ]);
        }
    }
}
