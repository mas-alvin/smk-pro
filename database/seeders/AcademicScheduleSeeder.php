<?php

namespace Database\Seeders;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\Subject;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AcademicScheduleSeeder extends Seeder
{
    /**
     * Isi jadwal KBM untuk seluruh rombel aktif menggunakan guru & mapel yang tersedia (hasil sinkronisasi Backoffice).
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

        $subjects = Subject::query()->get()->keyBy('subject_code');

        if ($activeClasses->isEmpty() || $subjects->isEmpty()) {
            return;
        }

        $teachers = Person::query()
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->pluck('full_name')
            ->values();

        if ($teachers->isNotEmpty()) {
            // Bersihkan jadwal lama yang masih memakai nama guru dummy
            AcademicSchedule::query()
                ->where('academic_year_id', $activeYearId)
                ->whereNotIn('teacher_name', $teachers->all())
                ->delete();
        } else {
            $teachers = collect(['Guru Pengampu SMK']);
        }

        $days = ['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS'];
        $slots = [
            ['JP1', '07:30 - 08:40'],
            ['JP2', '08:40 - 09:50'],
            ['JP3', '10:10 - 11:15'],
        ];

        $fallbackSubject = $subjects->first();
        $pplgPool = collect(['PPLG-WEB', 'PPLG-PBO', 'PPLG-DB', 'PPLG-GIM', 'PPLG-UIUX', 'PPLG-CLD', 'UMM-PAI', 'UMM-BIND', 'UMM-BING', 'UMM-MTK', 'UMM-PJOK', 'UMM-PKK'])
            ->map(fn ($code) => $subjects->get($code))
            ->filter()
            ->values();

        $tbsPool = collect(['TBS-POLA', 'TBS-JAHIT', 'TBS-TEKSTIL', 'TBS-BUTIK', 'UMM-PAI', 'UMM-BIND', 'UMM-BING', 'UMM-MTK', 'UMM-PKK'])
            ->map(fn ($code) => $subjects->get($code))
            ->filter()
            ->values();

        if ($pplgPool->isEmpty()) {
            $pplgPool = $subjects->values();
        }
        if ($tbsPool->isEmpty()) {
            $tbsPool = $subjects->values();
        }

        foreach ($days as $dIdx => $day) {
            foreach ($slots as $sIdx => [$jpSlot, $timeRange]) {
                foreach ($activeClasses as $rIdx => $schoolClass) {
                    $isTbs = str_contains(strtoupper((string) $schoolClass->class_code), 'TBS');
                    $pool = $isTbs ? $tbsPool : $pplgPool;
                    $subject = $pool->get(($dIdx * 3 + $sIdx + $rIdx) % $pool->count()) ?? $fallbackSubject;
                    $teacherName = $teachers->get(($rIdx + $dIdx * 3 + $sIdx) % $teachers->count());

                    AcademicSchedule::query()->updateOrCreate(
                        [
                            'academic_year_id' => $activeYearId,
                            'class_id' => $schoolClass->id,
                            'day_name' => $day,
                            'jp_slot' => $jpSlot,
                        ],
                        [
                            'schedule_uuid' => (string) Str::uuid(),
                            'subject_id' => $subject->id,
                            'teacher_name' => $teacherName,
                            'campus_unit' => $schoolClass->campus_unit,
                            'time_range' => $timeRange,
                            'jp_count' => 2,
                            'category' => $subject->subject_type ?: 'KEJURUAN',
                            'room_name' => "R. {$schoolClass->class_name}",
                            'status' => 'ACTIVE',
                        ],
                    );
                }
            }
        }
    }
}
