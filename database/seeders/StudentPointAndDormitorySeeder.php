<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\AchievementCategory;
use App\Models\Dormitory;
use App\Models\Person;
use App\Models\Semester;
use App\Models\StudentPoint;
use App\Models\StudentPointTransaction;
use App\Models\ViolationCategory;
use Illuminate\Database\Seeder;

class StudentPointAndDormitorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $activeYear = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::query()->first();

        if (! $activeYear) {
            return;
        }

        $activeSemester = Semester::query()->updateOrCreate(
            [
                'academic_year_id' => $activeYear->id,
                'name' => 'GANJIL',
            ],
            [
                'start_date' => $activeYear->start_date ?? '2026-07-13',
                'end_date' => '2026-12-19',
                'is_active' => true,
            ],
        );

        $achievementCats = [
            ['name' => 'Juara Lomba Kompetensi (LKS / Olimpiade)', 'level' => 'Provinsi / Nasional', 'default_points' => 50, 'description' => 'Peringkat 1-3 kompetisi resmi kejuruan maupun akademik tingkat provinsi atau nasional.'],
            ['name' => "Tahfidz & Sertifikasi Al-Qur'an", 'level' => 'Lembaga', 'default_points' => 40, 'description' => "Capaian tasmi' hafalan minimal 3-5 juz atau sertifikat kelulusan kitab."],
            ['name' => 'Kehadiran Sempurna (100% Semester)', 'level' => 'Sekolah', 'default_points' => 30, 'description' => 'Siswa tanpa catatan terlambat maupun alpa sepanjang satu semester aktif.'],
            ['name' => 'Pengurus Inti OSIS / Proyek Inovasi', 'level' => 'Sekolah', 'default_points' => 25, 'description' => 'Kontribusi aktif sebagai pengurus inti organisasi atau karya produk kreatif.'],
        ];

        $achModels = [];
        foreach ($achievementCats as $cat) {
            $achModels[] = AchievementCategory::query()->updateOrCreate(['name' => $cat['name']], $cat);
        }

        $violationCats = [
            ['name' => 'Terlambat Tap Gerbang (> 15 Menit)', 'severity' => 'Ringan', 'default_points' => 10, 'default_sanction' => 'Teguran lisan & piket kebersihan teras kelas'],
            ['name' => 'Alpa Mata Pelajaran / Meninggalkan KBM', 'severity' => 'Sedang', 'default_points' => 15, 'default_sanction' => 'Pembinaan guru piket & tugas rangkuman materi'],
            ['name' => 'Terlambat Kembali / Pelanggaran Tata Tertib', 'severity' => 'Sedang', 'default_points' => 25, 'default_sanction' => 'Pembinaan BK & surat pernyataan kedisiplinan'],
            ['name' => 'Membawa Barang Terlarang / Gawai Tanpa Izin', 'severity' => 'Berat', 'default_points' => 35, 'default_sanction' => 'Penyitaan sementara & pemanggilan orang tua / wali'],
        ];

        $vioModels = [];
        foreach ($violationCats as $cat) {
            $vioModels[] = ViolationCategory::query()->updateOrCreate(['name' => $cat['name']], $cat);
        }

        // Seed initial point transactions if none exist
        if (! StudentPointTransaction::query()->exists()) {
            $students = Person::query()
                ->where('person_type', 'STUDENT')
                ->where('status', 'ACTIVE')
                ->with(['activeClassEnrollment:id,person_id,class_id'])
                ->orderBy('id')
                ->limit(6)
                ->get();

            $samples = [
                ['idx' => 0, 'kind' => 'PRESTASI', 'cat_idx' => 0, 'title' => 'Juara 1 LKS SMK Provinsi Jatim (Web & Game Tech)', 'points' => 50, 'handler' => 'Ahmad Fauzi, S.Kom., M.T.', 'sanction' => '-', 'status' => 'Terverifikasi', 'days_ago' => 5],
                ['idx' => 1, 'kind' => 'PRESTASI', 'cat_idx' => 1, 'title' => "Tasmi' Hafalan Al-Qur'an 5 Juz", 'points' => 40, 'handler' => 'Siti Aminah, M.Kom.', 'sanction' => '-', 'status' => 'Terverifikasi', 'days_ago' => 3],
                ['idx' => 3, 'kind' => 'PRESTASI', 'cat_idx' => 3, 'title' => 'Finalis Desain Busana Ramah Lingkungan SMK', 'points' => 25, 'handler' => 'Dewi Sartika, S.Sn.', 'sanction' => '-', 'status' => 'Terverifikasi', 'days_ago' => 2],
                ['idx' => 2, 'kind' => 'PELANGGARAN', 'cat_idx' => 2, 'title' => 'Terlambat masuk halaqah pagi & melanggar tata tertib seragam', 'points' => 25, 'handler' => 'Ilham Wahyudi, S.Psi.', 'sanction' => 'Pembinaan BK & surat pernyataan kedisiplinan', 'status' => 'Dalam Pembinaan', 'days_ago' => 4],
                ['idx' => 4, 'kind' => 'PELANGGARAN', 'cat_idx' => 1, 'title' => 'Tidak mengikuti KBM sesi kejuruan tanpa keterangan', 'points' => 15, 'handler' => 'Budi Santoso, S.T.', 'sanction' => 'Surat Peringatan 1 (SP1) & pembinaan wali kelas', 'status' => 'Dalam Pembinaan', 'days_ago' => 2],
                ['idx' => 5, 'kind' => 'PELANGGARAN', 'cat_idx' => 0, 'title' => 'Terlambat masuk ruang praktik setelah jam istirahat', 'points' => 10, 'handler' => 'Fatimah Azzahra, S.Psi.', 'sanction' => 'Pembinaan disiplin & piket kebersihan bengkel 2 hari', 'status' => 'Selesai Dibina', 'days_ago' => 6],
            ];

            foreach ($samples as $sample) {
                $student = $students->get($sample['idx']) ?? $students->first();
                if (! $student) {
                    continue;
                }

                $isPositive = $sample['kind'] === 'PRESTASI';
                $pointHeader = StudentPoint::query()->firstOrCreate(
                    [
                        'person_id' => $student->id,
                        'academic_year_id' => $activeYear->id,
                        'semester_id' => $activeSemester->id,
                    ],
                    [
                        'achievement_points' => 0,
                        'violation_points' => 0,
                        'net_points' => 0,
                    ],
                );

                StudentPointTransaction::query()->create([
                    'student_point_id' => $pointHeader->id,
                    'person_id' => $student->id,
                    'class_id' => $student->activeClassEnrollment?->class_id,
                    'academic_year_id' => $activeYear->id,
                    'semester_id' => $activeSemester->id,
                    'is_positive' => $isPositive,
                    'kind' => $sample['kind'],
                    'achievement_category_id' => $isPositive ? ($achModels[$sample['cat_idx']]->id ?? null) : null,
                    'violation_category_id' => ! $isPositive ? ($vioModels[$sample['cat_idx']]->id ?? null) : null,
                    'title' => $sample['title'],
                    'points' => $sample['points'],
                    'handler_name' => $sample['handler'],
                    'sanction' => $sample['sanction'],
                    'status' => $sample['status'],
                    'recorded_at' => now()->subDays($sample['days_ago'])->toDateString(),
                ]);

                if ($isPositive) {
                    $pointHeader->achievement_points += $sample['points'];
                } else {
                    $pointHeader->violation_points += $sample['points'];
                }
                $pointHeader->net_points = $pointHeader->achievement_points - $pointHeader->violation_points;
                $pointHeader->save();
            }
        }

        // Seed Dormitories
        $dorms = [
            ['code' => 'KMR-GZ-01', 'building' => 'Gedung Al-Ghazali (Putra)', 'room_name' => 'Kamar 01 - Abu Bakar Ash-Shiddiq', 'campus' => 'Putra', 'capacity' => 16, 'occupied' => 15, 'supervisor' => 'Drs. Ridwan Al-Mansyur', 'status' => 'Tersedia 1 Bed', 'notes' => 'Gedung utama asrama putra lantai 1.'],
            ['code' => 'KMR-GZ-02', 'building' => 'Gedung Al-Ghazali (Putra)', 'room_name' => 'Kamar 02 - Umar Bin Khattab', 'campus' => 'Putra', 'capacity' => 16, 'occupied' => 16, 'supervisor' => 'Drs. Ridwan Al-Mansyur', 'status' => 'Kapasitas Penuh', 'notes' => 'Terisi penuh peserta program tahfidz.'],
            ['code' => 'KMR-IS-01', 'building' => 'Gedung Ibnu Sina (Putra)', 'room_name' => 'Kamar 01 - Utsman Bin Affan', 'campus' => 'Putra', 'capacity' => 14, 'occupied' => 13, 'supervisor' => 'Ust. Farid Wajdi', 'status' => 'Tersedia 1 Bed', 'notes' => 'Dekat lab PPLG Putra.'],
            ['code' => 'KMR-KJ-01', 'building' => 'Gedung Khadijah (Putri)', 'room_name' => 'Kamar 01 - Siti Khadijah Al-Kubra', 'campus' => 'Putri', 'capacity' => 18, 'occupied' => 16, 'supervisor' => "Halimah As-Sa'diyah, S.T.", 'status' => 'Tersedia 2 Bed', 'notes' => 'Gedung asrama putri sayap timur.'],
        ];

        foreach ($dorms as $dorm) {
            Dormitory::query()->updateOrCreate(['code' => $dorm['code']], $dorm);
        }
    }
}
