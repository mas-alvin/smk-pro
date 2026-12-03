<?php

namespace App\Services;

use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\StaffProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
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

        $query = Person::query()
            ->select(Person::STAFF_LIST_COLUMNS)
            ->where('person_type', 'STAFF')
            ->with([
                'staffProfile:'.implode(',', StaffProfile::LIST_COLUMNS),
                'activeRfidCredential:id,person_id,credential_value',
            ])
            ->orderByRaw("CASE WHEN status = 'ACTIVE' THEN 0 ELSE 1 END")
            ->orderBy('full_name');

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('full_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhereHas('staffProfile', fn ($q) => $q->where('position_title', 'like', '%'.$trimmedSearch.'%')
                        ->orWhere('work_unit', 'like', '%'.$trimmedSearch.'%')
                        ->orWhere('sso_role', 'like', '%'.$trimmedSearch.'%')
                        ->orWhere('campus_location', 'like', '%'.$trimmedSearch.'%'))
                    ->orWhereHas('activeRfidCredential', fn ($q) => $q->where('credential_value', 'like', '%'.$trimmedSearch.'%'));
            });
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'selected_columns' => Person::STAFF_LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA detail lazy staf (nomor kontak & catatan kepegawaian).
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(Person $staff): array
    {
        $loaded = Person::query()
            ->select(Person::STAFF_LAZY_DETAIL_COLUMNS)
            ->with(['staffProfile:'.implode(',', StaffProfile::LAZY_DETAIL_COLUMNS)])
            ->where('person_type', 'STAFF')
            ->findOrFail($staff->id);

        return [
            'id' => $loaded->id,
            'phone' => $loaded->staffProfile?->phone ?? '-',
            'notes' => $loaded->notes ?? '',
            'selected_columns' => StaffProfile::LAZY_DETAIL_COLUMNS,
        ];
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
                'guardian_phone' => $data['phone'] ?? null,
                'status' => $data['duty_status'] === 'Nonaktif' ? 'INACTIVE' : 'ACTIVE',
                'notes' => $data['notes'] ?? null,
            ]);

            StaffProfile::query()->updateOrCreate(
                ['person_id' => $staff->id],
                [
                    'position_title' => $data['position_title'],
                    'work_unit' => $data['work_unit'],
                    'sso_role' => $data['sso_role'] ?? 'Staf Operasional',
                    'campus_location' => $location,
                    'duty_status' => $data['duty_status'],
                    'phone' => $data['phone'] ?? null,
                ],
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
        return Person::query()
            ->select(Person::STAFF_LIST_COLUMNS)
            ->with([
                'staffProfile:'.implode(',', StaffProfile::LIST_COLUMNS),
                'activeRfidCredential:id,person_id,credential_value',
            ])
            ->findOrFail($id);
    }
}
