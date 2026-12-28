<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\StaffProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class StaffService
{
    /**
     * Ambil daftar pengurus dan staf terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, Person>,
     *     summary: array<string, int>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedSearch = trim($search);

        $selectColumns = [
            'p.id',
            'p.full_name',
            'p.identity_number',
            'p.unit_placement',
            'p.status',
            'sp.position_title',
            'sp.work_unit',
            'sp.sso_role',
            'sp.campus_location',
            'sp.duty_status',
            'pc.credential_value as rfid_uid',
        ];
        if ($this->hasExtendedProfileColumns()) {
            $selectColumns[] = 'sp.photo';
        }

        $query = DB::table('people as p')
            ->leftJoin('staff_profiles as sp', 'sp.person_id', '=', 'p.id')
            ->leftJoin('person_credentials as pc', function ($join): void {
                $join->on('pc.person_id', '=', 'p.id')
                    ->where('pc.credential_type', '=', 'RFID')
                    ->where('pc.is_active', '=', true);
            })
            ->select($selectColumns)
            ->where('p.person_type', 'STAFF')
            ->orderByRaw("CASE WHEN p.status = 'ACTIVE' THEN 0 ELSE 1 END")
            ->orderBy('p.full_name');

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('p.full_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('sp.position_title', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('sp.work_unit', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('sp.sso_role', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('sp.campus_location', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('pc.credential_value', 'like', '%'.$trimmedSearch.'%');
            });
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'selected_columns' => Person::STAFF_LIST_COLUMNS,
        ];
    }

    /**
     * Ambil detail lazy staf (dan opsi base info saat halaman Show diakses langsung).
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(Person|int|string $identifier, bool $includeBase = false): array
    {
        $staff = $this->resolveStaff($identifier);
        $hasExtended = $this->hasExtendedProfileColumns();
        $profileColumns = $hasExtended
            ? StaffProfile::LAZY_DETAIL_COLUMNS
            : ['id', 'person_id', 'phone'];

        $loaded = Person::query()
            ->select(array_values(array_unique([
                ...Person::STAFF_LIST_COLUMNS,
                ...Person::STAFF_LAZY_DETAIL_COLUMNS,
                'gender',
            ])))
            ->with([
                'staffProfile:'.implode(',', array_values(array_unique([
                    ...StaffProfile::LIST_COLUMNS,
                    ...$profileColumns,
                ]))),
                'activeRfidCredential:id,person_id,credential_value,is_active',
            ])
            ->where('person_type', 'STAFF')
            ->findOrFail($staff->id);

        $profile = $loaded->staffProfile;

        $payload = [
            'id' => $loaded->id,
            'full_name' => $loaded->full_name,
            'identity_number' => $loaded->identity_number,
            'gender' => $loaded->gender ?? 'L',
            'unit_placement' => $loaded->unit_placement,
            'status' => $loaded->status,
            'position_title' => $profile?->position_title ?? '-',
            'work_unit' => $profile?->work_unit ?? '-',
            'sso_role' => $profile?->sso_role ?? '-',
            'campus_location' => $profile?->campus_location ?? 'Kantor Pusat SMK',
            'duty_status' => $profile?->duty_status ?? 'Aktif',
            'rfid_uid' => $loaded->activeRfidCredential?->credential_value ?? 'BELUM-TAUT',
            'phone' => $profile?->phone ?? ($loaded->guardian_phone ?? '-'),
            'notes' => $loaded->notes ?? '',
            'birth_place' => $hasExtended ? ($profile?->birth_place ?? '') : '',
            'birth_date' => $hasExtended ? ($profile?->birth_date ?? '') : '',
            'education' => $hasExtended ? ($profile?->education ?? '') : '',
            'address' => $hasExtended ? ($profile?->address ?? '') : '',
            'employment_status' => $hasExtended ? ($profile?->employment_status ?? 'Pegawai Tetap Yayasan') : 'Pegawai Tetap Yayasan',
            'join_year' => $hasExtended ? ($profile?->join_year ?? '') : '',
            'sso_account' => $hasExtended ? ($profile?->sso_account ?? '') : '',
            'photo' => $hasExtended ? $profile?->photo : null,
            'selected_columns' => $profileColumns,
        ];

        if ($includeBase) {
            $payload['attendance_history'] = Attendance::query()
                ->select(['id', 'person_id', 'attendance_date', 'first_check_in_event_id', 'first_check_in_at', 'last_check_out_at', 'attendance_status'])
                ->with(['firstCheckInEvent:id,device_id', 'firstCheckInEvent.device:id,device_name'])
                ->where('person_id', $loaded->id)
                ->orderByDesc('attendance_date')
                ->limit(20)
                ->get()
                ->map(fn (Attendance $att): array => [
                    'date' => $att->attendance_date?->toDateString() ?? '-',
                    'tap_in' => $att->first_check_in_at?->format('H:i:s') ?? '-',
                    'tap_out' => $att->last_check_out_at?->format('H:i:s') ?? '-',
                    'terminal' => $att->firstCheckInEvent?->device?->device_name ?? 'Gerbang Utama',
                    'status' => $att->attendance_status,
                ])
                ->values()
                ->all();
        }

        return $payload;
    }

    private function resolveStaff(Person|int|string $identifier): Person
    {
        if ($identifier instanceof Person) {
            return $identifier;
        }

        if (is_numeric($identifier)) {
            return Person::query()->where('person_type', 'STAFF')->findOrFail((int) $identifier);
        }

        $trimmed = trim((string) $identifier);

        return Person::query()
            ->where('person_type', 'STAFF')
            ->where(function ($q) use ($trimmed): void {
                $q->where('identity_number', $trimmed)
                    ->orWhere('central_user_uuid', $trimmed);
            })
            ->firstOrFail();
    }

    private function hasExtendedProfileColumns(): bool
    {
        return Schema::hasColumn('staff_profiles', 'photo');
    }

    /**
     * Tambah data staf baru secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: Person, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function create(array $data): array
    {
        $created = DB::transaction(function () use ($data): Person {
            $location = (string) $data['campus_location'];
            $isPutri = str_contains($location, 'Putri') && ! str_contains($location, 'Putra');
            $unitPlacement = str_contains($location, 'Putra & Putri') ? 'Lintas Unit Pa/Pi' : ($isPutri ? 'Putri' : 'Putra');

            $person = Person::query()->create([
                'central_user_uuid' => (string) Str::uuid(),
                'educational_unit_uuid' => $isPutri
                    ? '22222222-2222-4222-8222-222222222202'
                    : '11111111-1111-4111-8111-111111111101',
                'unit_code' => $isPutri ? 'UNIT-SMK-PI' : 'UNIT-SMK-PA',
                'unit_placement' => $unitPlacement,
                'person_type' => 'STAFF',
                'full_name' => $data['full_name'],
                'gender' => 'L',
                'identity_number' => 'STF-'.now()->format('Y').random_int(100, 999),
                'guardian_phone' => $data['phone'] ?? null,
                'status' => $data['duty_status'] === 'Nonaktif' ? 'INACTIVE' : 'ACTIVE',
                'notes' => $data['notes'] ?? null,
                'synced_at' => now(),
            ]);

            StaffProfile::query()->create([
                'person_id' => $person->id,
                'position_title' => $data['position_title'],
                'work_unit' => $data['work_unit'],
                'sso_role' => $data['sso_role'] ?? 'Staf Operasional',
                'campus_location' => $location,
                'duty_status' => $data['duty_status'],
                'phone' => $data['phone'] ?? null,
            ]);

            $rfidUid = strtoupper(trim((string) ($data['rfid_uid'] ?? '')));
            if ($rfidUid !== '' && $rfidUid !== '-') {
                PersonCredential::query()->updateOrCreate(
                    ['credential_type' => 'RFID', 'credential_value' => $rfidUid],
                    [
                        'person_id' => $person->id,
                        'status' => 'ACTIVE',
                        'is_active' => true,
                        'issued_at' => now(),
                    ],
                );
            }

            return $person;
        });

        return [
            'record' => $this->loadProjected($created->id),
            'detail' => $this->getLazyDetail($created),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Perbarui data staf & profil secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: Person, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function update(Person $staff, array $data): array
    {
        DB::transaction(function () use ($staff, $data): void {
            $location = (string) $data['campus_location'];
            $isPutri = str_contains($location, 'Putri') && ! str_contains($location, 'Putra');
            $unitPlacement = str_contains($location, 'Putra & Putri') ? 'Lintas Unit Pa/Pi' : ($isPutri ? 'Putri' : 'Putra');

            $staff->update([
                'unit_placement' => $unitPlacement,
                'full_name' => $data['full_name'],
                'identity_number' => ! empty($data['identity_number']) ? $data['identity_number'] : $staff->identity_number,
                'gender' => $data['gender'] ?? $staff->gender ?? 'L',
                'guardian_phone' => $data['phone'] ?? null,
                'status' => $data['duty_status'] === 'Nonaktif' ? 'INACTIVE' : 'ACTIVE',
                'notes' => $data['notes'] ?? null,
            ]);

            $profilePayload = [
                'position_title' => $data['position_title'],
                'work_unit' => $data['work_unit'],
                'sso_role' => $data['sso_role'] ?? 'Staf Operasional',
                'campus_location' => $location,
                'duty_status' => $data['duty_status'],
                'phone' => $data['phone'] ?? null,
            ];

            if ($this->hasExtendedProfileColumns()) {
                $profilePayload = array_merge($profilePayload, [
                    'birth_place' => $data['birth_place'] ?? null,
                    'birth_date' => $data['birth_date'] ?? null,
                    'education' => $data['education'] ?? null,
                    'address' => $data['address'] ?? null,
                    'employment_status' => $data['employment_status'] ?? 'Pegawai Tetap Yayasan',
                    'join_year' => $data['join_year'] ?? null,
                    'sso_account' => $data['sso_account'] ?? null,
                ]);
                if (array_key_exists('photo', $data)) {
                    $profilePayload['photo'] = $data['photo'];
                }
            }

            StaffProfile::query()->updateOrCreate(
                ['person_id' => $staff->id],
                $profilePayload,
            );

            $rfidUid = strtoupper(trim((string) ($data['rfid_uid'] ?? '')));
            if ($rfidUid !== '' && $rfidUid !== '-') {
                PersonCredential::query()
                    ->where('person_id', $staff->id)
                    ->where('credential_type', 'RFID')
                    ->where('credential_value', '!=', $rfidUid)
                    ->update(['is_active' => false, 'status' => 'UNLINKED', 'person_id' => null]);

                PersonCredential::query()->updateOrCreate(
                    ['credential_type' => 'RFID', 'credential_value' => $rfidUid],
                    [
                        'person_id' => $staff->id,
                        'status' => 'ACTIVE',
                        'is_active' => true,
                        'issued_at' => now(),
                    ],
                );
            }
        });

        return [
            'record' => $this->loadProjected($staff->id),
            'detail' => $this->getLazyDetail($staff),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hapus data staf.
     *
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, int>}
     */
    public function delete(Person $staff): array
    {
        $deletedId = $staff->id;
        $deletedName = $staff->full_name;
        $staff->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hitung ringkasan KPI staf & kartu aksesnya.
     *
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        $totalStaff = Person::query()->where('person_type', 'STAFF')->where('status', 'ACTIVE')->count();
        $activeCards = PersonCredential::query()
            ->where('credential_type', 'RFID')
            ->where('is_active', true)
            ->whereHas('person', fn ($q) => $q->where('person_type', 'STAFF'))
            ->count();

        return [
            'total_staf' => $totalStaff,
            'active_cards' => $activeCards,
        ];
    }

    private function loadProjected(int $id): Person
    {
        $profileColumns = $this->hasExtendedProfileColumns()
            ? array_values(array_unique([...StaffProfile::LIST_COLUMNS, 'photo']))
            : StaffProfile::LIST_COLUMNS;

        return Person::query()
            ->select(Person::STAFF_LIST_COLUMNS)
            ->with([
                'staffProfile:'.implode(',', $profileColumns),
                'activeRfidCredential:id,person_id,credential_value',
            ])
            ->findOrFail($id);
    }
}
