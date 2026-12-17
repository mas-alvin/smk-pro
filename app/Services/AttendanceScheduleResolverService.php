<?php

namespace App\Services;

use App\Models\AcademicCalendarEvent;
use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\AttendanceDevice;
use App\Models\AttendanceRule;
use App\Models\Person;
use Illuminate\Support\Carbon;

class AttendanceScheduleResolverService
{
    public function __construct(private readonly AttendanceCalendarGuardService $calendarGuard) {}

    /**
     * Hitung jendela check-in dan check-out efektif untuk seorang civitas pada waktu tertentu.
     *
     * @return array{
     *     mode: string,
     *     has_schedule: bool,
     *     day_name: string,
     *     first_start: ?string,
     *     last_end: ?string,
     *     schedule_count: int,
     *     min_check_in: ?string,
     *     on_time_end: string,
     *     tolerance_end: ?string,
     *     max_check_in: ?string,
     *     min_check_out: ?string,
     *     max_check_out: ?string
     * }
     */
    public function resolveEffectiveWindow(
        Person $person,
        ?AttendanceRule $rule,
        Carbon $now,
        ?AcademicCalendarEvent $overrideEvent = null,
        ?AttendanceDevice $device = null,
    ): array {
        $dayName = $this->calendarGuard->resolveDayName($now);

        if ($overrideEvent !== null) {
            return [
                'mode' => 'FIXED_OVERRIDE',
                'has_schedule' => true,
                'day_name' => $dayName,
                'first_start' => null,
                'last_end' => null,
                'schedule_count' => 0,
                'min_check_in' => $overrideEvent->custom_min_check_in ?: $rule?->min_check_in,
                'on_time_end' => $overrideEvent->custom_on_time_end ?: ($rule?->on_time_end ?? '07:00:00'),
                'tolerance_end' => $overrideEvent->custom_on_time_end
                    ?: ($rule?->tolerance_end ?: ($rule?->on_time_end ?? '07:00:00')),
                'max_check_in' => $overrideEvent->custom_max_check_in ?: $rule?->max_check_in,
                'min_check_out' => $overrideEvent->custom_min_check_out ?: $rule?->min_check_out,
                'max_check_out' => $overrideEvent->custom_max_check_out ?: $rule?->max_check_out,
            ];
        }

        $scheduleMode = (string) ($rule?->schedule_mode ?? 'FIXED');
        if ($person->person_type !== 'TEACHER' || $scheduleMode !== 'SCHEDULE_BASED' || $this->calendarGuard->isBkCounselor($person)) {
            return [
                'mode' => 'FIXED',
                'has_schedule' => true,
                'day_name' => $dayName,
                'first_start' => null,
                'last_end' => null,
                'schedule_count' => 0,
                'min_check_in' => $rule?->min_check_in,
                'on_time_end' => $rule?->on_time_end ?? '07:00:00',
                'tolerance_end' => $rule?->tolerance_end ?: ($rule?->on_time_end ?? '07:00:00'),
                'max_check_in' => $rule?->max_check_in,
                'min_check_out' => $rule?->min_check_out,
                'max_check_out' => $rule?->max_check_out,
            ];
        }

        $activeYearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->orderByDesc('id')->value('id');

        $teacherName = mb_strtolower(trim((string) $person->full_name));

        $query = AcademicSchedule::query()
            ->select(['id', 'time_range'])
            ->where(function ($q): void {
                $q->whereNull('status')->orWhere('status', 'ACTIVE');
            })
            ->when($activeYearId !== null, fn ($q) => $q->where('academic_year_id', $activeYearId))
            ->whereRaw('UPPER(day_name) = ?', [$dayName])
            ->whereRaw('LOWER(TRIM(teacher_name)) = ?', [$teacherName]);

        if ($device !== null) {
            $desc = strtolower((string) ($device->location_description ?? ''));
            if (str_contains($desc, 'putra')) {
                $query->where('campus_unit', 'Putra');
            } elseif (str_contains($desc, 'putri')) {
                $query->where('campus_unit', 'Putri');
            }
        }

        $schedules = $query->get();

        $dayDate = $now->toDateString();
        $dayStart = Carbon::parse("{$dayDate} 00:00:00", $now->getTimezone());
        $dayEnd = Carbon::parse("{$dayDate} 23:59:59", $now->getTimezone());

        $firstStart = null;
        $lastEnd = null;
        $validCount = 0;

        foreach ($schedules as $sch) {
            $parsed = $this->parseTimeRange((string) $sch->time_range, $dayDate, $now->getTimezone()->getName());
            if ($parsed === null) {
                continue;
            }
            $validCount++;
            if ($firstStart === null || $parsed['start']->lt($firstStart)) {
                $firstStart = $parsed['start'];
            }
            if ($lastEnd === null || $parsed['end']->gt($lastEnd)) {
                $lastEnd = $parsed['end'];
            }
        }

        if ($validCount === 0 || $firstStart === null || $lastEnd === null) {
            return [
                'mode' => 'SCHEDULE_BASED',
                'has_schedule' => false,
                'day_name' => $dayName,
                'first_start' => null,
                'last_end' => null,
                'schedule_count' => 0,
                'min_check_in' => null,
                'on_time_end' => '07:00:00',
                'tolerance_end' => '07:00:00',
                'max_check_in' => null,
                'min_check_out' => null,
                'max_check_out' => null,
            ];
        }

        $earlyMinutes = max(0, (int) ($rule?->early_check_in_minutes ?? 30));
        $lateTolerance = max(0, (int) ($rule?->late_tolerance_minutes ?? 15));
        $maxLate = max($lateTolerance, (int) ($rule?->max_late_minutes ?? 60));

        $minCheckInDt = $firstStart->copy()->subMinutes($earlyMinutes);
        if ($minCheckInDt->lt($dayStart)) {
            $minCheckInDt = $dayStart->copy();
        }

        $onTimeEndDt = $firstStart->copy()->addMinutes($lateTolerance);
        if ($onTimeEndDt->gt($dayEnd)) {
            $onTimeEndDt = $dayEnd->copy();
        }

        $maxCheckInDt = $firstStart->copy()->addMinutes($maxLate);
        if ($maxCheckInDt->gt($dayEnd)) {
            $maxCheckInDt = $dayEnd->copy();
        }

        $ruleMaxOut = $rule?->max_check_out ?: '18:00:00';
        $extendedEndStr = $lastEnd->copy()->addMinutes(60)->lte($dayEnd)
            ? $lastEnd->copy()->addMinutes(60)->format('H:i:s')
            : '23:59:59';
        $effectiveMaxOut = $extendedEndStr > $ruleMaxOut ? $extendedEndStr : $ruleMaxOut;

        return [
            'mode' => 'SCHEDULE_BASED',
            'has_schedule' => true,
            'day_name' => $dayName,
            'first_start' => $firstStart->format('H:i:s'),
            'last_end' => $lastEnd->format('H:i:s'),
            'schedule_count' => $validCount,
            'min_check_in' => $minCheckInDt->format('H:i:s'),
            'on_time_end' => $firstStart->format('H:i:s'),
            'tolerance_end' => $onTimeEndDt->format('H:i:s'),
            'max_check_in' => $maxCheckInDt->format('H:i:s'),
            'min_check_out' => $lastEnd->format('H:i:s'),
            'max_check_out' => $effectiveMaxOut,
        ];
    }

    /**
     * @return array{start: Carbon, end: Carbon}|null
     */
    private function parseTimeRange(string $timeRange, string $date, string $timezone): ?array
    {
        if (! preg_match('/(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–]\s*(\d{1,2}:\d{2}(?::\d{2})?)/', $timeRange, $matches)) {
            return null;
        }

        $normalize = static function (string $t): string {
            $parts = explode(':', $t);
            $h = str_pad($parts[0] ?? '00', 2, '0', STR_PAD_LEFT);
            $m = str_pad($parts[1] ?? '00', 2, '0', STR_PAD_LEFT);
            $s = str_pad($parts[2] ?? '00', 2, '0', STR_PAD_LEFT);

            return "{$h}:{$m}:{$s}";
        };

        $startStr = $normalize($matches[1]);
        $endStr = $normalize($matches[2]);

        $start = Carbon::parse("{$date} {$startStr}", $timezone);
        $end = Carbon::parse("{$date} {$endStr}", $timezone);

        if ($end->lt($start)) {
            return null;
        }

        return [
            'start' => $start,
            'end' => $end,
        ];
    }
}
