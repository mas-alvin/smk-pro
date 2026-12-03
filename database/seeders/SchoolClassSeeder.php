<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\SchoolClass;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class SchoolClassSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $activeYearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->first()?->id;
        $pplgId = Major::query()->where('code', 'PPLG')->value('id');
        $tbsId = Major::query()->where('code', 'TBS')->value('id');

        if (! $activeYearId || ! $pplgId || ! $tbsId) {
            return;
        }

        $records = [
            ['class_code' => 'X-PPLG-1', 'class_name' => 'X PPLG 1', 'grade_level' => 'X', 'campus_unit' => 'Putra', 'major_id' => $pplgId, 'homeroom_teacher_name' => 'Danang Prasetyo, M.Pd.', 'capacity' => 36, 'students_count' => 32, 'notes' => 'Rombel kelas X PPLG khusus Unit SMK Putra.'],
            ['class_code' => 'XI-PPLG-1', 'class_name' => 'XI PPLG 1', 'grade_level' => 'XI', 'campus_unit' => 'Putra', 'major_id' => $pplgId, 'homeroom_teacher_name' => 'Budi Santoso, S.T.', 'capacity' => 36, 'students_count' => 30, 'notes' => 'Fokus proyek backend Laravel & API.'],
            ['class_code' => 'XII-PPLG-1', 'class_name' => 'XII PPLG 1', 'grade_level' => 'XII', 'campus_unit' => 'Putra', 'major_id' => $pplgId, 'homeroom_teacher_name' => 'Ahmad Fauzi, S.Kom., M.T.', 'capacity' => 36, 'students_count' => 32, 'notes' => 'Persiapan PKL Industri & Uji Kompetensi Keahlian.'],
            ['class_code' => 'X-PPLG-2', 'class_name' => 'X PPLG 2', 'grade_level' => 'X', 'campus_unit' => 'Putri', 'major_id' => $pplgId, 'homeroom_teacher_name' => 'Siti Aminah, M.Kom.', 'capacity' => 34, 'students_count' => 28, 'notes' => 'Rombel kelas X PPLG khusus Unit SMK Putri.'],
            ['class_code' => 'XI-PPLG-2', 'class_name' => 'XI PPLG 2', 'grade_level' => 'XI', 'campus_unit' => 'Putri', 'major_id' => $pplgId, 'homeroom_teacher_name' => 'Siti Nurhaliza, S.Pd.', 'capacity' => 34, 'students_count' => 29, 'notes' => 'Fokus UI/UX & Pengembangan Mobile.'],
            ['class_code' => 'XII-PPLG-2', 'class_name' => 'XII PPLG 2', 'grade_level' => 'XII', 'campus_unit' => 'Putri', 'major_id' => $pplgId, 'homeroom_teacher_name' => 'Rina Kurniawati, S.Pd.', 'capacity' => 34, 'students_count' => 27, 'notes' => 'Persiapan PKL & sertifikasi BNSP Putri.'],
            ['class_code' => 'X-TBS-1', 'class_name' => 'X TBS 1', 'grade_level' => 'X', 'campus_unit' => 'Putri', 'major_id' => $tbsId, 'homeroom_teacher_name' => 'Nur Lailatul, S.Pd.', 'capacity' => 32, 'students_count' => 26, 'notes' => 'Rombel Tata Busana tingkat X Putri.'],
            ['class_code' => 'XI-TBS-1', 'class_name' => 'XI TBS 1', 'grade_level' => 'XI', 'campus_unit' => 'Putri', 'major_id' => $tbsId, 'homeroom_teacher_name' => 'Fatimah Zahra, M.Pd.', 'capacity' => 32, 'students_count' => 25, 'notes' => 'Jadwal Magang Konveksi & Garmen Gelombang 1.'],
            ['class_code' => 'XII-TBS-1', 'class_name' => 'XII TBS 1', 'grade_level' => 'XII', 'campus_unit' => 'Putri', 'major_id' => $tbsId, 'homeroom_teacher_name' => 'Dewi Sartika, S.Sn.', 'capacity' => 32, 'students_count' => 28, 'notes' => 'Persiapan pagelaran busana & UKK garmen.'],
        ];

        foreach ($records as $item) {
            SchoolClass::query()->updateOrCreate(
                [
                    'academic_year_id' => $activeYearId,
                    'campus_unit' => $item['campus_unit'],
                    'class_code' => $item['class_code'],
                ],
                [
                    'class_uuid' => (string) Str::uuid(),
                    'major_id' => $item['major_id'],
                    'class_name' => $item['class_name'],
                    'grade_level' => $item['grade_level'],
                    'homeroom_teacher_name' => $item['homeroom_teacher_name'],
                    'capacity' => $item['capacity'],
                    'students_count' => $item['students_count'],
                    'status' => 'ACTIVE',
                    'notes' => $item['notes'],
                ],
            );
        }
    }
}
