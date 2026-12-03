<?php

namespace Database\Seeders;

use App\Models\AttendancePermission;
use App\Models\AttendancePermissionPerson;
use App\Models\AttendancePermissionStatus;
use App\Models\PermissionType;
use App\Models\Person;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class PermissionModuleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $typesData = [
            [
                'code' => 'SAKIT',
                'name' => 'Izin Sakit (Surat Dokter / UKS)',
                'attendance_impact' => 'Tidak Alpa (SICK)',
                'requires_attachment' => true,
                'free_gate' => true,
                'approver_role' => 'Wali Kelas & Petugas UKS',
                'description' => 'Diperuntukkan bagi siswa yang sedang dirawat di rumah atau ruang UKS dengan surat keterangan dokter/orang tua.',
                'is_active' => true,
            ],
            [
                'code' => 'IZIN_KELUARGA',
                'name' => 'Izin Kepentingan Keluarga',
                'attendance_impact' => 'Izin Resmi (EXCUSED)',
                'requires_attachment' => true,
                'free_gate' => true,
                'approver_role' => 'Wali Kelas & Guru BK',
                'description' => 'Keperluan keluarga mendadak atau resmi yang diajukan orang tua/wali murid.',
                'is_active' => true,
            ],
            [
                'code' => 'TUGAS_LUAR',
                'name' => 'Tugas Luar / Lomba & Piket',
                'attendance_impact' => 'Dikecualikan (OFFICIAL_DUTY)',
                'requires_attachment' => true,
                'free_gate' => true,
                'approver_role' => 'Kaprog PPLG/TBS & Waka Kesiswaan',
                'description' => 'Delegasi LKS, kunjungan industri, atau tugas pemeliharaan lab & sarpras.',
                'is_active' => true,
            ],
            [
                'code' => 'DISPENSASI',
                'name' => 'Dispensasi Jam KBM / Praktik',
                'attendance_impact' => 'Dispensasi Kelas (EXCUSED)',
                'requires_attachment' => false,
                'free_gate' => true,
                'approver_role' => 'Guru Pengampu & Guru BK',
                'description' => 'Izin sementara meninggalkan jam pelajaran tertentu untuk kegiatan resmi sekolah.',
                'is_active' => true,
            ],
        ];

        $typesByCode = [];
        foreach ($typesData as $item) {
            $typesByCode[$item['code']] = PermissionType::query()->updateOrCreate(
                ['code' => $item['code']],
                $item,
            );
        }

        if (AttendancePermission::query()->exists()) {
            return;
        }

        $students = Person::query()
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->limit(6)
            ->get();

        if ($students->isEmpty()) {
            return;
        }

        $samples = [
            [
                'code' => 'PRZ-2026-001',
                'type_code' => 'TUGAS_LUAR',
                'title' => 'Piket Instalasi Jaringan & Server Lab PPLG',
                'reason' => 'Piket instalasi jaringan & pemeliharaan server Lab PPLG unit baru bersama tim teknisi.',
                'start_at' => now()->subDays(2)->setTime(7, 30),
                'end_at' => now()->subDays(2)->setTime(13, 0),
                'scope_type' => 'PARTIAL_HOURS',
                'free_gate' => true,
                'status' => 'APPROVED',
                'approver_name' => 'Ahmad Fauzi, S.Kom., M.T.',
                'students' => $students->slice(0, 2),
            ],
            [
                'code' => 'PRZ-2026-002',
                'type_code' => 'SAKIT',
                'title' => 'Istirahat Sakit Ruang UKS Unit Putri',
                'reason' => 'Demam tinggi dan istirahat terpantau di ruang UKS Unit SMK Putri dengan surat pengantar UKS.',
                'start_at' => now()->subDay()->setTime(7, 0),
                'end_at' => now()->setTime(16, 0),
                'scope_type' => 'FULL_DAY',
                'free_gate' => true,
                'status' => 'APPROVED',
                'approver_name' => 'Fatimah Azzahra, S.Psi.',
                'students' => $students->slice(1, 1),
            ],
            [
                'code' => 'PRZ-2026-003',
                'type_code' => 'IZIN_KELUARGA',
                'title' => 'Izin Kepentingan Keluarga Kandung',
                'reason' => 'Menghadiri acara keluarga resmi di Bangkalan sesuai permohonan WhatsApp wali murid.',
                'start_at' => now()->setTime(7, 0),
                'end_at' => now()->setTime(17, 0),
                'scope_type' => 'FULL_DAY',
                'free_gate' => true,
                'status' => 'SUBMITTED',
                'approver_name' => null,
                'students' => $students->slice(2, 1),
            ],
            [
                'code' => 'PRZ-2026-004',
                'type_code' => 'DISPENSASI',
                'title' => 'Persiapan Pameran Kriya & Mesin Bordir Digital',
                'reason' => 'Persiapan pameran kompetensi Tata Busana dan kalibrasi mesin jahit digital.',
                'start_at' => now()->setTime(9, 30),
                'end_at' => now()->setTime(12, 0),
                'scope_type' => 'PARTIAL_HOURS',
                'free_gate' => true,
                'status' => 'APPROVED',
                'approver_name' => 'Dewi Sartika, S.Sn.',
                'students' => $students->slice(3, 1),
            ],
            [
                'code' => 'PRZ-2026-005',
                'type_code' => 'IZIN_KELUARGA',
                'title' => 'Permohonan Pulang Awal Tanpa Lampiran',
                'reason' => 'Permohonan pulang awal yang belum dilengkapi konfirmasi wali murid resmi.',
                'start_at' => now()->subDays(3)->setTime(10, 0),
                'end_at' => now()->subDays(3)->setTime(14, 0),
                'scope_type' => 'PARTIAL_HOURS',
                'free_gate' => false,
                'status' => 'REJECTED',
                'approver_name' => 'Ilham Wahyudi, S.Psi.',
                'students' => $students->slice(4, 1),
            ],
        ];

        foreach ($samples as $sample) {
            $type = $typesByCode[$sample['type_code']];
            $firstStudent = $sample['students']->first();
            if (! $firstStudent) {
                continue;
            }

            $permission = AttendancePermission::query()->create([
                'permission_uuid' => (string) Str::uuid(),
                'permission_code' => $sample['code'],
                'permission_type_id' => $type->id,
                'title' => $sample['title'],
                'reason' => $sample['reason'],
                'start_at' => $sample['start_at'],
                'end_at' => $sample['end_at'],
                'scope_type' => $sample['scope_type'],
                'free_gate' => $sample['free_gate'],
                'status' => $sample['status'],
                'requested_by_person_id' => $firstStudent->id,
                'approver_name' => $sample['approver_name'],
                'approved_at' => in_array($sample['status'], ['APPROVED', 'REJECTED'], true) ? now()->subHour() : null,
            ]);

            foreach ($sample['students'] as $student) {
                AttendancePermissionPerson::query()->create([
                    'permission_id' => $permission->id,
                    'person_id' => $student->id,
                    'created_at' => now(),
                ]);
            }

            AttendancePermissionStatus::query()->create([
                'permission_id' => $permission->id,
                'status' => 'SUBMITTED',
                'notes' => 'Pengajuan izin diterima sistem.',
                'changed_by_name' => $firstStudent->full_name,
                'changed_at' => now()->subHours(3),
                'created_at' => now()->subHours(3),
            ]);

            if ($sample['status'] !== 'SUBMITTED') {
                AttendancePermissionStatus::query()->create([
                    'permission_id' => $permission->id,
                    'status' => $sample['status'],
                    'notes' => $sample['status'] === 'APPROVED'
                        ? 'Disetujui dan disinkronkan ke presensi gerbang & mapel.'
                        : 'Ditolak karena tidak memenuhi syarat verifikasi wali.',
                    'changed_by_name' => $sample['approver_name'],
                    'changed_at' => now()->subHour(),
                    'created_at' => now()->subHour(),
                ]);
            }
        }
    }
}
