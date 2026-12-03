<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\AttendanceDevice;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\SchoolClass;
use App\Models\StudentMutation;
use App\Models\StudentMutationStatus;
use App\Models\StudentProfile;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class StudentModuleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $activeYearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->first()?->id;

        if (! $activeYearId) {
            return;
        }

        // Seed 4 terminal gate devices
        $devicesData = [
            [
                'device_code' => 'GATE-PA-01',
                'device_name' => 'Gate Utama Putra (Inbound-01)',
                'educational_unit_uuid' => '11111111-1111-4111-8111-111111111101',
                'device_type' => 'MULTI_DIRECTION',
                'location_description' => 'Gerbang Utama Komplek SMK Putra',
            ],
            [
                'device_code' => 'GATE-PI-01',
                'device_name' => 'Gate Utama Putri (Inbound-01)',
                'educational_unit_uuid' => '22222222-2222-4222-8222-222222222202',
                'device_type' => 'MULTI_DIRECTION',
                'location_description' => 'Gerbang Utama Komplek SMK Putri',
            ],
            [
                'device_code' => 'GATE-SEC-01',
                'device_name' => 'Pos Satpam Barat',
                'educational_unit_uuid' => '11111111-1111-4111-8111-111111111101',
                'device_type' => 'GATE_OUT',
                'location_description' => 'Akses Keluar Izin Siang',
            ],
            [
                'device_code' => 'GATE-LAB-01',
                'device_name' => 'Perpustakaan & Lab Kejuruan',
                'educational_unit_uuid' => '11111111-1111-4111-8111-111111111101',
                'device_type' => 'MULTI_DIRECTION',
                'location_description' => 'Gedung Laboratorium PPLG & Tata Busana',
            ],
        ];

        $devicesByCode = [];
        foreach ($devicesData as $deviceItem) {
            $devicesByCode[$deviceItem['device_code']] = AttendanceDevice::query()->updateOrCreate(
                ['device_code' => $deviceItem['device_code']],
                [
                    'educational_unit_uuid' => $deviceItem['educational_unit_uuid'],
                    'device_name' => $deviceItem['device_name'],
                    'device_type' => $deviceItem['device_type'],
                    'device_token_hash' => hash('sha256', 'demo-token-'.$deviceItem['device_code']),
                    'ip_address' => '192.168.10.'.random_int(10, 80),
                    'location_description' => $deviceItem['location_description'],
                    'last_seen_at' => now(),
                    'status' => 'ACTIVE',
                ],
            );
        }

        // Seed StudentProfiles and RFID credentials for existing active students
        $students = Person::query()
            ->where('person_type', 'STUDENT')
            ->orderBy('id')
            ->get();

        $presetRfidUids = [
            '0081234567' => 'E2:80:68:5A',
            '0081234568' => 'C4:12:88:9F',
            '0081234569' => 'A9:44:32:1B',
            '0081234570' => 'D1:77:09:4E',
            '0081234571' => 'B3:91:22:7A',
            '0081234572' => 'F8:05:19:3C',
            '0081234573' => 'E7:64:11:8D',
            '0081234574' => '9A:21:44:0F',
        ];

        foreach ($students as $idx => $student) {
            $slug = Str::slug($student->full_name, '.');
            StudentProfile::query()->updateOrCreate(
                ['person_id' => $student->id],
                [
                    'birth_place' => 'Pamekasan, Jawa Timur',
                    'birth_date' => '14 Agustus 2009',
                    'religion' => 'Islam',
                    'phone' => '0852334455'.str_pad((string) ($idx + 10), 2, '0', STR_PAD_LEFT),
                    'address' => 'Jl. Raya Pegantenan Km. 6, Kab. Pamekasan',
                    'entry_year' => '2024 / 2025',
                    'guardian_name' => 'Wali '.$student->full_name,
                    'guardian_relation' => 'Ayah Kandung',
                    'guardian_job' => 'Wiraswasta',
                    'sso_account' => $slug.'@almujtama.sch.id',
                ],
            );

            $uid = $presetRfidUids[$student->identity_number]
                ?? sprintf('A%X:%02X:%02X:%02X', ($idx + 1) % 15, ($idx * 17 + 11) % 255, ($idx * 29 + 33) % 255, ($idx * 43 + 55) % 255);

            $defaultGate = $student->unit_placement === 'Putri'
                ? $devicesByCode['GATE-PI-01']
                : $devicesByCode['GATE-PA-01'];

            $credential = PersonCredential::query()->updateOrCreate(
                ['credential_type' => 'RFID', 'credential_value' => $uid],
                [
                    'person_id' => $student->id,
                    'device_id' => $defaultGate->id,
                    'status' => $student->status === 'GRADUATED' ? 'UNLINKED' : 'ACTIVE',
                    'is_active' => $student->status === 'ACTIVE',
                    'issued_at' => now()->subMonths(6),
                ],
            );

            $credential->allowedDevices()->syncWithoutDetaching([
                $defaultGate->id,
                $devicesByCode['GATE-LAB-01']->id,
            ]);
        }

        // Seed 2 standby cards & 1 blocked card
        $standby1 = PersonCredential::query()->updateOrCreate(
            ['credential_type' => 'RFID', 'credential_value' => 'FF:90:12:01'],
            [
                'person_id' => null,
                'device_id' => $devicesByCode['GATE-PA-01']->id,
                'status' => 'UNLINKED',
                'is_active' => false,
                'issued_at' => now()->subDays(5),
            ],
        );
        $standby1->allowedDevices()->syncWithoutDetaching([$devicesByCode['GATE-PA-01']->id]);

        $blockedCard = PersonCredential::query()->updateOrCreate(
            ['credential_type' => 'RFID', 'credential_value' => 'FF:10:88:99'],
            [
                'person_id' => null,
                'device_id' => $devicesByCode['GATE-SEC-01']->id,
                'status' => 'BLOCKED',
                'is_active' => false,
                'block_reason' => 'Kartu dilaporkan hilang oleh wali murid dan diganti dengan kartu baru.',
                'issued_at' => now()->subMonths(3),
                'blocked_at' => now()->subDays(2),
            ],
        );
        $blockedCard->allowedDevices()->syncWithoutDetaching([$devicesByCode['GATE-SEC-01']->id]);

        // Seed 2 sample StudentMutations if none exist yet
        if (! StudentMutation::query()->exists() && $students->count() >= 3) {
            $classes = SchoolClass::query()->where('academic_year_id', $activeYearId)->get();
            $firstClass = $classes->first();
            $secondClass = $classes->skip(1)->first() ?? $firstClass;
            $firstStudent = $students->firstWhere('status', 'ACTIVE');
            $secondStudent = $students->where('status', 'ACTIVE')->skip(1)->first();

            if ($firstStudent && $firstClass) {
                $mut1 = StudentMutation::query()->create([
                    'mutation_uuid' => (string) Str::uuid(),
                    'person_id' => $firstStudent->id,
                    'academic_year_id' => $activeYearId,
                    'from_class_id' => null,
                    'target_class_id' => $firstClass->id,
                    'mutation_type' => 'MUTATION_IN',
                    'effective_date' => now()->subDays(14)->toDateString(),
                    'external_school_name' => 'SMK Negeri 2 Pamekasan',
                    'certificate_number' => 'SK-MUT/2026/011',
                    'reason' => 'Kepindahan tugas orang tua ke wilayah Pegantenan, berkas Dapodik terverifikasi.',
                    'verification_status' => 'VERIFIED',
                    'recorded_by_name' => 'Ahmad Fauzi, S.Kom., M.T.',
                    'approved_at' => now()->subDays(13),
                ]);

                StudentMutationStatus::query()->create([
                    'mutation_id' => $mut1->id,
                    'status' => 'VERIFIED',
                    'notes' => 'Berkas mutasi masuk lengkap dan telah disinkronkan dengan rombel.',
                    'changed_by_name' => 'Ahmad Fauzi, S.Kom., M.T.',
                    'changed_at' => now()->subDays(13),
                    'created_at' => now()->subDays(13),
                ]);
            }

            if ($secondStudent && $firstClass && $secondClass) {
                $mut2 = StudentMutation::query()->create([
                    'mutation_uuid' => (string) Str::uuid(),
                    'person_id' => $secondStudent->id,
                    'academic_year_id' => $activeYearId,
                    'from_class_id' => $firstClass->id,
                    'target_class_id' => $secondClass->id,
                    'mutation_type' => 'INTERNAL_TRANSFER',
                    'effective_date' => now()->subDays(4)->toDateString(),
                    'external_school_name' => null,
                    'certificate_number' => 'SK-PINDAH/2026/004',
                    'reason' => 'Penyesuaian minat konsentrasi pembelajaran antar rombel.',
                    'verification_status' => 'COMPLETED',
                    'recorded_by_name' => 'Siti Aminah, M.Kom.',
                    'approved_at' => now()->subDays(4),
                ]);

                StudentMutationStatus::query()->create([
                    'mutation_id' => $mut2->id,
                    'status' => 'PENDING',
                    'notes' => 'Pengajuan pindah rombel diajukan wali kelas.',
                    'changed_by_name' => 'Siti Aminah, M.Kom.',
                    'changed_at' => now()->subDays(5),
                    'created_at' => now()->subDays(5),
                ]);

                StudentMutationStatus::query()->create([
                    'mutation_id' => $mut2->id,
                    'status' => 'COMPLETED',
                    'notes' => 'Disetujui Wakasek Kurikulum dan rombel diperbarui.',
                    'changed_by_name' => 'Ahmad Fauzi, S.Kom., M.T.',
                    'changed_at' => now()->subDays(4),
                    'created_at' => now()->subDays(4),
                ]);
            }
        }
    }
}
