<?php

namespace Database\Seeders;

use App\Models\AcademicCalendarEvent;
use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\SchoolClass;
use Illuminate\Database\Seeder;

class AcademicCalendarEventSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $activeYearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->first()?->id;
        $pplgId = Major::query()->where('code', 'PPLG')->value('id');
        $xiTbs1Id = SchoolClass::query()->where('class_code', 'XI-TBS-1')->value('id');
        $xiiPplg1Id = SchoolClass::query()->where('class_code', 'XII-PPLG-1')->value('id');

        if (! $activeYearId) {
            return;
        }

        $events = [
            [
                'title' => 'Praktik Kerja Lapangan (PKL / Magang) Industri PPLG',
                'event_type' => 'PKL',
                'scope_type' => 'JURUSAN',
                'major_id' => $pplgId,
                'grade_level' => null,
                'start_date' => '2026-12-01',
                'end_date' => '2027-02-28',
                'affects_attendance' => true,
                'attendance_impact_label' => 'Bebas Tap Gerbang (Otomatis PKL/Magang)',
                'description' => 'Pelaksanaan PKL siswa PPLG Putra & Putri di mitra industri software house dan startup.',
                'class_ids' => [],
            ],
            [
                'title' => 'Magang Konveksi & Garmen Gelombang 1',
                'event_type' => 'PKL',
                'scope_type' => 'ROMBEL',
                'major_id' => null,
                'grade_level' => null,
                'start_date' => '2026-12-07',
                'end_date' => '2027-01-31',
                'affects_attendance' => true,
                'attendance_impact_label' => 'Bebas Tap Gerbang (Khusus Rombel Terpilih)',
                'description' => 'Penempatan magang industri konveksi bagi peserta didik XI TBS 1 Unit SMK Putri.',
                'class_ids' => $xiTbs1Id ? [$xiTbs1Id] : [],
            ],
            [
                'title' => 'Penilaian Sumatif Akhir Semester (UAS) Ganjil',
                'event_type' => 'EXAM',
                'scope_type' => 'ALL',
                'major_id' => null,
                'grade_level' => null,
                'start_date' => '2026-12-08',
                'end_date' => '2026-12-16',
                'affects_attendance' => false,
                'attendance_impact_label' => 'Hari Efektif Ujian (Wajib Tap Pagi)',
                'description' => 'Evaluasi sumatif akhir semester ganjil seluruh kelas X, XI, dan XII Unit Putra & Putri.',
                'class_ids' => [],
            ],
            [
                'title' => 'Classmeeting & Lomba Inovasi Santri SMK',
                'event_type' => 'EVENT',
                'scope_type' => 'TINGKAT',
                'major_id' => null,
                'grade_level' => 'X',
                'start_date' => '2026-12-17',
                'end_date' => '2026-12-19',
                'affects_attendance' => false,
                'attendance_impact_label' => 'Hari Efektif Kegiatan Sekolah',
                'description' => 'Kegiatan lomba antar kelas X pasca UAS sebelum pembagian rapor semester ganjil.',
                'class_ids' => [],
            ],
            [
                'title' => 'Pembagian Rapor & Libur Akhir Semester Ganjil',
                'event_type' => 'HOLIDAY',
                'scope_type' => 'ALL',
                'major_id' => null,
                'grade_level' => null,
                'start_date' => '2026-12-21',
                'end_date' => '2027-01-03',
                'affects_attendance' => true,
                'attendance_impact_label' => 'Libur Sekolah (Bebas Alpa Otomatis)',
                'description' => 'Libur semester ganjil T.A. 2026/2027; masuk kembali semester genap 4 Januari 2027.',
                'class_ids' => [],
            ],
            [
                'title' => 'Bootcamp Persiapan LKS Web Technology',
                'event_type' => 'EVENT',
                'scope_type' => 'ROMBEL',
                'major_id' => null,
                'grade_level' => null,
                'start_date' => '2026-12-03',
                'end_date' => '2026-12-05',
                'affects_attendance' => true,
                'attendance_impact_label' => 'Bebas Tap Gerbang (Pembinaan Lomba)',
                'description' => 'Pemusatan latihan peserta LKS perwakilan XII PPLG 1 Putra di Lab PPLG 1.',
                'class_ids' => $xiiPplg1Id ? [$xiiPplg1Id] : [],
            ],
        ];

        foreach ($events as $item) {
            $classIds = $item['class_ids'];
            unset($item['class_ids']);

            $event = AcademicCalendarEvent::query()->updateOrCreate(
                [
                    'academic_year_id' => $activeYearId,
                    'title' => $item['title'],
                ],
                $item,
            );

            if (! empty($classIds)) {
                $event->targetClasses()->sync($classIds);
            }
        }
    }
}
