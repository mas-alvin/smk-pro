<?php

namespace Database\Seeders;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\SchoolClass;
use App\Models\Subject;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AcademicScheduleSeeder extends Seeder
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

        $classes = SchoolClass::query()->pluck('id', 'class_code');
        $subjects = Subject::query()->pluck('id', 'subject_code');

        if ($classes->isEmpty() || $subjects->isEmpty()) {
            return;
        }

        $jpTimes = [
            'JP1' => '07:30 - 08:40',
            'JP2' => '08:40 - 09:50',
            'JP3' => '10:10 - 11:15',
        ];

        $xPplg1 = $classes['X-PPLG-1'] ?? $classes->first();
        $xiPplg1 = $classes['XI-PPLG-1'] ?? $xPplg1;
        $xiiPplg1 = $classes['XII-PPLG-1'] ?? $xPplg1;
        $xTbs1 = $classes['X-TBS-1'] ?? $xPplg1;

        $pplgWeb = $subjects['PPLG-301'] ?? $subjects->first();
        $pplgDb = $subjects['PPLG-202'] ?? $pplgWeb;
        $pplgBase = $subjects['PPLG-104'] ?? $pplgWeb;
        $tbsDes = $subjects['TBS-103'] ?? $pplgWeb;
        $mtk = $subjects['UMUM-02'] ?? $pplgWeb;
        $pai = $subjects['PAI-SMK'] ?? $pplgWeb;
        $eng = $subjects['ENG-SMK'] ?? $pplgWeb;
        $pkk = $subjects['PKK-301'] ?? $pplgWeb;

        $slots = [
            // X PPLG 1 (Putra)
            [$xPplg1, 'Putra', 'SABTU', 'JP1', $pplgBase, 'Budi Santoso, S.T.', 'PRODUKTIF', 'Lab PPLG Putra 1'],
            [$xPplg1, 'Putra', 'SABTU', 'JP2', $pplgDb, 'Siti Aminah, M.Kom.', 'PRODUKTIF', 'Ruang Teori X PPLG 1'],
            [$xPplg1, 'Putra', 'SABTU', 'JP3', $mtk, 'Agus Priyono, M.Si.', 'ADAPTIF', 'Ruang Teori X PPLG 1'],
            [$xPplg1, 'Putra', 'AHAD', 'JP1', $pai, 'Drs. H. Moh. Hasan Basri, M.Pd.I.', 'NORMATIF', 'Ruang Teori X PPLG 1'],
            [$xPplg1, 'Putra', 'AHAD', 'JP2', $pplgBase, 'Budi Santoso, S.T.', 'PRODUKTIF', 'Lab PPLG Putra 1'],
            [$xPplg1, 'Putra', 'AHAD', 'JP3', $eng, 'Siti Nurhaliza, S.Pd.', 'ADAPTIF', 'Ruang Teori X PPLG 1'],
            [$xPplg1, 'Putra', 'SENIN', 'JP1', $pplgDb, 'Siti Aminah, M.Kom.', 'PRODUKTIF', 'Lab PPLG Putra 1'],
            [$xPplg1, 'Putra', 'SENIN', 'JP2', $mtk, 'Agus Priyono, M.Si.', 'ADAPTIF', 'Ruang Teori X PPLG 1'],
            [$xPplg1, 'Putra', 'SENIN', 'JP3', $pkk, 'Hendra Wijaya, S.Pd.', 'PRODUKTIF', 'Ruang Teori X PPLG 1'],
            [$xPplg1, 'Putra', 'SELASA', 'JP1', $pplgBase, 'Budi Santoso, S.T.', 'PRODUKTIF', 'Lab PPLG Putra 1'],
            [$xPplg1, 'Putra', 'SELASA', 'JP2', $pai, 'Drs. H. Moh. Hasan Basri, M.Pd.I.', 'NORMATIF', 'Ruang Teori X PPLG 1'],
            [$xPplg1, 'Putra', 'RABU', 'JP1', $eng, 'Siti Nurhaliza, S.Pd.', 'ADAPTIF', 'Ruang Teori X PPLG 1'],
            [$xPplg1, 'Putra', 'KAMIS', 'JP1', $pplgDb, 'Siti Aminah, M.Kom.', 'PRODUKTIF', 'Lab PPLG Putra 1'],
            // XI PPLG 1 & XII PPLG 1
            [$xiPplg1, 'Putra', 'SENIN', 'JP1', $pplgWeb, 'Ahmad Fauzi, S.Kom., M.T.', 'PRODUKTIF', 'Lab PPLG Putra 2'],
            [$xiPplg1, 'Putra', 'SELASA', 'JP2', $pplgDb, 'Siti Aminah, M.Kom.', 'PRODUKTIF', 'Lab PPLG Putra 2'],
            [$xiiPplg1, 'Putra', 'SENIN', 'JP2', $pplgWeb, 'Ahmad Fauzi, S.Kom., M.T.', 'PRODUKTIF', 'Lab Software Dev'],
            [$xiiPplg1, 'Putra', 'KAMIS', 'JP2', $pkk, 'Hendra Wijaya, S.Pd.', 'PRODUKTIF', 'Ruang Proyek XII'],
            // X TBS 1 (Putri)
            [$xTbs1, 'Putri', 'SENIN', 'JP1', $tbsDes, 'Dewi Sartika, S.Sn.', 'PRODUKTIF', 'Studio TBS Putri'],
            [$xTbs1, 'Putri', 'SELASA', 'JP1', $pai, 'Drs. H. Moh. Hasan Basri, M.Pd.I.', 'NORMATIF', 'Ruang Teori X TBS 1'],
        ];

        foreach ($slots as [$classId, $unit, $day, $jpSlot, $subjectId, $teacher, $cat, $room]) {
            AcademicSchedule::query()->updateOrCreate(
                [
                    'academic_year_id' => $activeYearId,
                    'class_id' => $classId,
                    'day_name' => $day,
                    'jp_slot' => $jpSlot,
                ],
                [
                    'schedule_uuid' => (string) Str::uuid(),
                    'subject_id' => $subjectId,
                    'teacher_name' => $teacher,
                    'campus_unit' => $unit,
                    'time_range' => $jpTimes[$jpSlot] ?? '07:30 - 08:40',
                    'jp_count' => 2,
                    'category' => $cat,
                    'room_name' => $room,
                    'notes' => "Jadwal resmi {$day} sesi {$jpSlot} di {$room}.",
                    'status' => 'ACTIVE',
                ],
            );
        }
    }
}
