<?php

namespace Database\Seeders;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\Subject;
use App\Services\SystemSettingService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AcademicScheduleSeeder extends Seeder
{
    /**
     * Isi jadwal KBM untuk seluruh rombel aktif menggunakan aturan 1 Mata Pelajaran = 1 Guru Berbeda,
     * serta memastikan tidak ada bentrok pengampu pada hari & slot JP yang sama lintas rombel.
     */
    public function run(): void
    {
        $activeYearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->first()?->id;

        if (! $activeYearId) {
            return;
        }

        $activeClasses = SchoolClass::query()
            ->where('academic_year_id', $activeYearId)
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get();

        if ($activeClasses->isEmpty()) {
            return;
        }

        $plotter = new TeacherStaffAndPlottingSeeder;
        $plotter->ensureTeachersAndStaff();
        $subjectTeacherMap = $plotter->plotSubjectsToUniqueTeachers();

        $subjects = Subject::query()
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get()
            ->keyBy('subject_code');

        if ($subjects->isEmpty()) {
            return;
        }

        $activeTeacherNames = Person::query()
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->pluck('full_name')
            ->values();

        if ($activeTeacherNames->isNotEmpty()) {
            AcademicSchedule::query()
                ->where('academic_year_id', $activeYearId)
                ->whereNotIn('teacher_name', $activeTeacherNames->all())
                ->delete();
        }

        $pplgPool = collect([
            'PPLG-WEB', 'PPLG-PBO', 'PPLG-DB', 'PPLG-GIM', 'PPLG-UIUX', 'PPLG-CLD',
            'UMM-PAI', 'UMM-BIND', 'UMM-BING', 'UMM-MTK', 'UMM-PJOK', 'UMM-PKK',
        ])->map(fn (string $code) => $subjects->get($code))->filter()->values();

        $tbsPool = collect([
            'TBS-POLA', 'TBS-JAHIT', 'TBS-TEKSTIL', 'TBS-BUTIK',
            'UMM-PAI', 'UMM-BIND', 'UMM-BING', 'UMM-MTK', 'UMM-PKK', 'UMM-PJOK',
        ])->map(fn (string $code) => $subjects->get($code))->filter()->values();

        if ($pplgPool->isEmpty()) {
            $pplgPool = $subjects->values();
        }
        if ($tbsPool->isEmpty()) {
            $tbsPool = $subjects->values();
        }

        $settingService = app(SystemSettingService::class);
        $days = ['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS'];
        $slots = ['JP1', 'JP2', 'JP3'];

        foreach ($days as $dIdx => $day) {
            foreach ($slots as $sIdx => $jpSlot) {
                $usedTeachersInSlot = [];

                foreach ($activeClasses as $rIdx => $schoolClass) {
                    $isTbs = str_contains(strtoupper((string) $schoolClass->class_code), 'TBS')
                        || str_contains(strtoupper((string) $schoolClass->class_name), 'TBS');
                    $pool = $isTbs ? $tbsPool : $pplgPool;

                    $chosenSubject = null;
                    $chosenTeacherName = 'Guru Pengampu SMK';
                    $poolCount = $pool->count();
                    $startOffset = ($dIdx * 3 + $sIdx + $rIdx) % $poolCount;

                    for ($attempt = 0; $attempt < $poolCount; $attempt++) {
                        /** @var Subject $candidateSubject */
                        $candidateSubject = $pool->get(($startOffset + $attempt) % $poolCount);
                        $teacherName = $subjectTeacherMap[$candidateSubject->id]->full_name
                            ?? $candidateSubject->lead_teacher_name
                            ?? $activeTeacherNames->get(($startOffset + $attempt) % max(1, $activeTeacherNames->count()), 'Guru Pengampu SMK');

                        if (! in_array($teacherName, $usedTeachersInSlot, true)) {
                            $chosenSubject = $candidateSubject;
                            $chosenTeacherName = $teacherName;
                            break;
                        }
                    }

                    if ($chosenSubject === null) {
                        $chosenSubject = $pool->get($startOffset);
                        $chosenTeacherName = $subjectTeacherMap[$chosenSubject->id]->full_name
                            ?? $chosenSubject->lead_teacher_name
                            ?? 'Guru Pengampu SMK';
                    }

                    $usedTeachersInSlot[] = $chosenTeacherName;
                    $campusUnit = $schoolClass->campus_unit === 'Putri' ? 'Putri' : 'Putra';
                    $timeRange = $settingService->resolveJpTimeRange($campusUnit, $jpSlot);

                    AcademicSchedule::query()->updateOrCreate(
                        [
                            'academic_year_id' => $activeYearId,
                            'class_id' => $schoolClass->id,
                            'day_name' => $day,
                            'jp_slot' => $jpSlot,
                        ],
                        [
                            'schedule_uuid' => (string) Str::uuid(),
                            'subject_id' => $chosenSubject->id,
                            'teacher_name' => $chosenTeacherName,
                            'campus_unit' => $campusUnit,
                            'time_range' => $timeRange,
                            'jp_count' => 2,
                            'category' => $chosenSubject->subject_type ?: 'KEJURUAN',
                            'room_name' => "R. {$schoolClass->class_name}",
                            'status' => 'ACTIVE',
                        ],
                    );
                }
            }
        }
    }
}
