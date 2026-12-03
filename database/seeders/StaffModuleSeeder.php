<?php

namespace Database\Seeders;

use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\StaffProfile;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class StaffModuleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $staffRows = [
            [
                'identity_number' => 'STF-201901',
                'full_name' => 'Agus Priyono, S.Kom.',
                'gender' => 'L',
                'unit_placement' => 'Lintas Unit Pa/Pi',
                'position' => 'Administrator Sistem & Data Center',
                'work_unit' => 'Pusat Data & Server Sekolah',
                'sso_role' => 'Super Admin Portal Akademik',
                'campus_location' => 'Server Room Pusat',
                'phone' => '0812-5566-7788',
                'rfid_uid' => 'ST-001-A1',
                'duty_status' => 'Aktif',
            ],
            [
                'identity_number' => 'STF-202002',
                'full_name' => 'Umar Faruq',
                'gender' => 'L',
                'unit_placement' => 'Putra',
                'position' => 'Kepala Urusan Tata Usaha',
                'work_unit' => 'Tata Usaha & Administrasi',
                'sso_role' => 'Admin Surat & Kearsipan',
                'campus_location' => 'Kantor Pusat SMK',
                'phone' => '0813-8899-0011',
                'rfid_uid' => 'ST-002-B2',
                'duty_status' => 'Aktif',
            ],
            [
                'identity_number' => 'STF-202103',
                'full_name' => 'Nur Hasanah, S.Pd.',
                'gender' => 'P',
                'unit_placement' => 'Lintas Unit Pa/Pi',
                'position' => 'Operator Dapodik & Presensi',
                'work_unit' => 'Bidang Akademik',
                'sso_role' => 'Operator Data Siswa & RFID',
                'campus_location' => 'Unit SMK Putra & Putri',
                'phone' => '0822-3344-5566',
                'rfid_uid' => 'ST-003-C3',
                'duty_status' => 'Aktif',
            ],
            [
                'identity_number' => 'STF-201804',
                'full_name' => 'Komandan Subhan',
                'gender' => 'L',
                'unit_placement' => 'Putra',
                'position' => 'Koordinator Keamanan & Gerbang',
                'work_unit' => 'Satpam & Keamanan Gerbang',
                'sso_role' => 'Operator Terminal Gate RFID',
                'campus_location' => 'Pos Gerbang Utama Putra',
                'phone' => '0877-6655-4433',
                'rfid_uid' => 'ST-004-D4',
                'duty_status' => 'Bertugas',
            ],
            [
                'identity_number' => 'STF-201705',
                'full_name' => 'Drs. Ridwan Al-Mansyur',
                'gender' => 'L',
                'unit_placement' => 'Putra',
                'position' => 'Kepala Perpustakaan & Arsip Kurikulum',
                'work_unit' => 'Perpustakaan & Sumber Belajar',
                'sso_role' => 'Pengelola Katalog & Mutasi Siswa',
                'campus_location' => 'Unit SMK Putra',
                'phone' => '0852-1122-3344',
                'rfid_uid' => 'ST-005-E5',
                'duty_status' => 'Aktif',
            ],
            [
                'identity_number' => 'STF-202206',
                'full_name' => "Halimah As-Sa'diyah, S.T.",
                'gender' => 'P',
                'unit_placement' => 'Putri',
                'position' => 'Teknisi Laboratorium & Sarpras',
                'work_unit' => 'Bengkel Kejuruan & Sarpras',
                'sso_role' => 'Pengelola Lab Kejuruan & Inventaris',
                'campus_location' => 'Unit SMK Putri',
                'phone' => '0898-7788-9900',
                'rfid_uid' => 'ST-006-F6',
                'duty_status' => 'Aktif',
            ],
        ];

        foreach ($staffRows as $row) {
            $isPutri = $row['unit_placement'] === 'Putri';
            $person = Person::query()->updateOrCreate(
                ['identity_number' => $row['identity_number']],
                [
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => $isPutri
                        ? '22222222-2222-4222-8222-222222222202'
                        : '11111111-1111-4111-8111-111111111101',
                    'unit_code' => $isPutri ? 'UNIT-SMK-PI' : 'UNIT-SMK-PA',
                    'unit_placement' => $row['unit_placement'],
                    'person_type' => 'STAFF',
                    'full_name' => $row['full_name'],
                    'gender' => $row['gender'],
                    'guardian_phone' => $row['phone'],
                    'status' => $row['duty_status'] === 'Nonaktif' ? 'INACTIVE' : 'ACTIVE',
                    'notes' => 'Staf kependidikan terdata aktif pada sistem operasional SMK.',
                    'synced_at' => now(),
                ],
            );

            StaffProfile::query()->updateOrCreate(
                ['person_id' => $person->id],
                [
                    'position_title' => $row['position'],
                    'work_unit' => $row['work_unit'],
                    'sso_role' => $row['sso_role'],
                    'campus_location' => $row['campus_location'],
                    'duty_status' => $row['duty_status'],
                    'phone' => $row['phone'],
                ],
            );

            PersonCredential::query()->updateOrCreate(
                ['credential_type' => 'RFID', 'credential_value' => $row['rfid_uid']],
                [
                    'person_id' => $person->id,
                    'status' => 'ACTIVE',
                    'is_active' => true,
                    'issued_at' => now()->subMonths(8),
                ],
            );
        }
    }
}
