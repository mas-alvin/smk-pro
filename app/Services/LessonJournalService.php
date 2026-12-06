<?php

namespace App\Services;

use App\Models\AcademicSchedule;
use App\Models\Attendance;
use App\Models\ClassStudent;
use App\Models\JournalAttendance;
use App\Models\LessonMeeting;
use App\Models\Person;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LessonJournalService
{
    public function __construct(private readonly AttendanceCalendarGuardService $calendarGuard) {}

    /**
     * @return array<string, mixed>
     */
    public function getSchedules(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $campus = (string) ($filters['campus'] ?? 'all');
        $major = trim((string) ($filters['major'] ?? 'all'));

        $query = AcademicSchedule::query()
            ->select([
                'id',
                'class_id',
                'subject_id',
                'teacher_name',
                'campus_unit',
                'day_name',
                'time_range',
                'jp_count',
                'room_name',
            ])
            ->with([
                'schoolClass:id,class_name,students_count,major_id',
                'schoolClass.major:id,code,name',
                'subject:id,subject_code,subject_name,subject_type,weekly_hours',
            ])
            ->withCount('lessonMeetings')
            ->when($campus !== 'all', fn ($q) => $q->where('campus_unit', $campus))
            ->when($major !== '' && $major !== 'all', fn ($q) => $q->whereHas('schoolClass.major', fn ($mq) => $mq->where('code', $major)))
            ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search): void {
                $sub->whereHas('subject', fn ($sq) => $sq->where('subject_name', 'like', "%{$search}%")->orWhere('subject_code', 'like', "%{$search}%"))
                    ->orWhere('teacher_name', 'like', "%{$search}%");
            }))
            ->orderBy('id');

        $paginator = $query->paginate($perPage);

        return [
            'paginator' => $paginator,
            'summary' => [
                'total_schedules' => AcademicSchedule::query()->count(),
                'total_meetings' => LessonMeeting::query()->count(),
                'finalized_meetings' => LessonMeeting::query()->where('status', 'FINALIZED')->count(),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getSubjectMeetings(string $subjectCode, array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));

        $schedules = AcademicSchedule::query()
            ->select(['id', 'class_id', 'subject_id', 'teacher_name', 'campus_unit', 'day_name', 'time_range', 'room_name'])
            ->with(['schoolClass:id,class_name', 'subject:id,subject_code,subject_name'])
            ->whereHas('subject', fn ($q) => $q->where('subject_code', $subjectCode))
            ->get();

        $scheduleIds = $schedules->pluck('id')->all();

        $paginator = LessonMeeting::query()
            ->select([
                'id',
                'meeting_uuid',
                'schedule_id',
                'class_id',
                'subject_id',
                'meeting_number',
                'meeting_date',
                'journal_topic',
                'status',
            ])
            ->with(['schoolClass:id,class_name', 'subject:id,subject_code,subject_name'])
            ->withCount('attendances')
            ->whereIn('schedule_id', $scheduleIds)
            ->orderByDesc('meeting_number')
            ->paginate($perPage);

        return [
            'paginator' => $paginator,
            'schedules' => $schedules,
            'summary' => [
                'total_meetings' => LessonMeeting::query()->whereIn('schedule_id', $scheduleIds)->count(),
                'finalized_count' => LessonMeeting::query()->whereIn('schedule_id', $scheduleIds)->where('status', 'FINALIZED')->count(),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getSubjectMatrix(string $subjectCode, ?int $scheduleId = null): array
    {
        $schedule = AcademicSchedule::query()
            ->select(['id', 'academic_year_id', 'class_id', 'subject_id', 'teacher_name', 'campus_unit', 'day_name', 'time_range', 'jp_count', 'room_name'])
            ->with([
                'academicYear:id,name',
                'schoolClass:id,class_name,major_id',
                'schoolClass.major:id,code,name',
                'subject:id,subject_code,subject_name,weekly_hours',
            ])
            ->when(
                $scheduleId !== null,
                fn ($q) => $q->where('id', $scheduleId),
                fn ($q) => $q->whereHas('subject', fn ($sq) => $sq->where('subject_code', $subjectCode)),
            )
            ->first();

        if (! $schedule) {
            return [
                'subject_info' => [
                    'code' => $subjectCode,
                    'name' => $subjectCode,
                    'major' => '-',
                    'cohort' => '-',
                    'academicYear' => '2026/2027 • Ganjil',
                    'className' => '-',
                    'room' => '-',
                    'teacher' => '-',
                    'dayTime' => '-',
                    'jp' => 2,
                    'scheduleId' => null,
                ],
                'meetings' => [],
                'roster' => [],
            ];
        }

        $meetings = LessonMeeting::query()
            ->select(['id', 'meeting_number', 'meeting_date', 'journal_topic', 'status'])
            ->where('schedule_id', $schedule->id)
            ->orderBy('meeting_number')
            ->get();

        $meetingMap = $meetings->keyBy('meeting_number');

        $students = ClassStudent::query()
            ->select(['id', 'class_id', 'person_id'])
            ->with(['person:id,full_name,identity_number'])
            ->where('class_id', $schedule->class_id)
            ->orderBy('id')
            ->get();

        $attendanceEntries = JournalAttendance::query()
            ->select(['id', 'lesson_meeting_id', 'person_id', 'final_status'])
            ->whereIn('lesson_meeting_id', $meetings->pluck('id')->all())
            ->get();

        $entryLookup = [];
        foreach ($attendanceEntries as $entry) {
            $entryLookup[$entry->person_id][$entry->lesson_meeting_id] = match ($entry->final_status) {
                'HADIR' => '✓',
                'IZIN' => 'I',
                'SAKIT' => 'S',
                'ALPA' => 'A',
                default => '-',
            };
        }

        $roster = $students->map(function (ClassStudent $cs) use ($meetingMap, $entryLookup): array {
            $marks = [];
            for ($num = 1; $num <= 16; $num++) {
                $m = $meetingMap->get($num);
                $marks[] = $m ? ($entryLookup[$cs->person_id][$m->id] ?? '-') : '-';
            }

            return [
                'person_id' => $cs->person_id,
                'nisn' => $cs->person?->identity_number ?? '-',
                'name' => mb_strtoupper((string) ($cs->person?->full_name ?? '-')),
                'marks' => $marks,
            ];
        })->values()->all();

        $meetingList = $meetings->map(fn (LessonMeeting $m): array => [
            'id' => $m->id,
            'num' => $m->meeting_number,
            'shortDate' => $m->meeting_date?->format('d-m') ?? '-',
            'fullDate' => $m->meeting_date?->translatedFormat('d M Y') ?? '-',
            'topic' => $m->journal_topic,
            'status' => $m->status,
        ])->values()->all();

        return [
            'subject_info' => [
                'code' => $schedule->subject?->subject_code ?? $subjectCode,
                'name' => mb_strtoupper((string) ($schedule->subject?->subject_name ?? $subjectCode)),
                'major' => $schedule->schoolClass?->major ? "{$schedule->schoolClass->major->name} ({$schedule->schoolClass->major->code})" : 'Umum',
                'cohort' => $schedule->academicYear?->name ?? '2026/2027',
                'academicYear' => ($schedule->academicYear?->name ?? '2026/2027').' • Semester Ganjil',
                'className' => $schedule->schoolClass?->class_name ?? '-',
                'room' => $schedule->room_name ?? '-',
                'teacher' => mb_strtoupper((string) ($schedule->teacher_name ?? '-')),
                'dayTime' => "{$schedule->day_name} / {$schedule->time_range} WIB",
                'jp' => $schedule->subject?->weekly_hours ?? $schedule->jp_count ?? 2,
                'scheduleId' => $schedule->id,
            ],
            'meetings' => $meetingList,
            'roster' => $roster,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function createMeeting(array $data): array
    {
        $meeting = DB::transaction(function () use ($data): LessonMeeting {
            $schedule = AcademicSchedule::query()->findOrFail((int) $data['schedule_id']);
            $teacher = Person::query()
                ->where('person_type', 'TEACHER')
                ->where('status', 'ACTIVE')
                ->firstOrFail();

            $created = LessonMeeting::query()->create([
                'meeting_uuid' => (string) Str::uuid(),
                'schedule_id' => $schedule->id,
                'class_id' => $schedule->class_id,
                'subject_id' => $schedule->subject_id,
                'teacher_person_id' => $teacher->id,
                'meeting_number' => (int) $data['meeting_number'],
                'meeting_date' => $data['meeting_date'],
                'journal_topic' => $data['journal_topic'],
                'learning_objective' => $data['learning_objective'] ?? null,
                'status' => 'DRAFT',
            ]);

            $students = ClassStudent::query()
                ->where('class_id', $schedule->class_id)
                ->get();

            $dailyByPerson = Attendance::query()
                ->whereDate('attendance_date', $data['meeting_date'])
                ->whereIn('person_id', $students->pluck('person_id')->all())
                ->get()
                ->keyBy('person_id');

            foreach ($students as $cs) {
                $daily = $dailyByPerson->get($cs->person_id);
                $recommended = $daily?->attendance_status ?? 'ABSENT';
                $final = match ($recommended) {
                    'PRESENT', 'LATE', 'AUTO', 'OFFICIAL_DUTY' => 'HADIR',
                    'SICK' => 'SAKIT',
                    'LEAVE', 'EXCUSED' => 'IZIN',
                    default => 'ALPA',
                };

                JournalAttendance::query()->create([
                    'lesson_meeting_id' => $created->id,
                    'person_id' => $cs->person_id,
                    'attendance_id' => $daily?->id,
                    'recommended_status' => $recommended,
                    'final_status' => $final,
                    'is_overridden' => false,
                ]);
            }

            return $created->load(['schoolClass:id,class_name', 'subject:id,subject_code,subject_name']);
        });

        return ['record' => $meeting];
    }

    /**
     * @return array<string, mixed>
     */
    public function getMeetingDetail(string $subjectCode, int $meetingNumber, ?int $scheduleId = null): array
    {
        $meeting = LessonMeeting::query()
            ->with(['schoolClass:id,class_name', 'subject:id,subject_code,subject_name', 'teacher:id,full_name'])
            ->when(
                $scheduleId !== null,
                fn ($q) => $q->where('schedule_id', $scheduleId),
                fn ($q) => $q->whereHas('subject', fn ($sq) => $sq->where('subject_code', $subjectCode)),
            )
            ->where('meeting_number', $meetingNumber)
            ->first();

        if (! $meeting) {
            $schedule = AcademicSchedule::query()
                ->with(['schoolClass:id,class_name', 'subject:id,subject_code,subject_name'])
                ->when(
                    $scheduleId !== null,
                    fn ($q) => $q->where('id', $scheduleId),
                    fn ($q) => $q->whereHas('subject', fn ($sq) => $sq->where('subject_code', $subjectCode)),
                )
                ->first();

            if (! $schedule) {
                return [
                    'meeting' => null,
                    'entries' => [],
                ];
            }

            $today = now()->toDateString();
            $students = ClassStudent::query()
                ->select(['id', 'class_id', 'person_id'])
                ->with(['person:id,full_name,identity_number'])
                ->where('class_id', $schedule->class_id)
                ->orderBy('id')
                ->get();

            $dailyByPerson = Attendance::query()
                ->whereDate('attendance_date', $today)
                ->whereIn('person_id', $students->pluck('person_id')->all())
                ->get()
                ->keyBy('person_id');

            $entries = $students->map(function (ClassStudent $cs) use ($dailyByPerson): array {
                $daily = $dailyByPerson->get($cs->person_id);
                $recommended = $daily?->attendance_status ?? 'ABSENT';
                $final = match ($recommended) {
                    'PRESENT', 'LATE', 'AUTO', 'OFFICIAL_DUTY' => 'HADIR',
                    'SICK' => 'SAKIT',
                    'LEAVE', 'EXCUSED' => 'IZIN',
                    default => 'ALPA',
                };

                return [
                    'id' => null,
                    'person_id' => $cs->person_id,
                    'student_name' => $cs->person?->full_name,
                    'identity_number' => $cs->person?->identity_number,
                    'recommended_status' => $recommended,
                    'final_status' => $final,
                    'is_overridden' => false,
                    'override_reason' => '',
                ];
            })->values()->all();

            return [
                'meeting' => [
                    'id' => null,
                    'schedule_id' => $schedule->id,
                    'meeting_number' => $meetingNumber,
                    'meeting_date' => $today,
                    'journal_topic' => '',
                    'learning_objective' => '',
                    'status' => 'DRAFT',
                    'class_name' => $schedule->schoolClass?->class_name,
                    'subject_name' => $schedule->subject?->subject_name,
                    'subject_code' => $schedule->subject?->subject_code,
                    'teacher_name' => $schedule->teacher_name,
                ],
                'entries' => $entries,
            ];
        }

        $entries = JournalAttendance::query()
            ->select([
                'id',
                'lesson_meeting_id',
                'person_id',
                'recommended_status',
                'final_status',
                'is_overridden',
                'override_reason',
            ])
            ->with(['student:id,full_name,identity_number'])
            ->where('lesson_meeting_id', $meeting->id)
            ->orderBy('id')
            ->get()
            ->map(fn (JournalAttendance $ja): array => [
                'id' => $ja->id,
                'person_id' => $ja->person_id,
                'student_name' => $ja->student?->full_name,
                'identity_number' => $ja->student?->identity_number,
                'recommended_status' => $ja->recommended_status,
                'final_status' => $ja->final_status,
                'is_overridden' => (bool) $ja->is_overridden,
                'override_reason' => $ja->override_reason,
            ])
            ->values()
            ->all();

        return [
            'meeting' => [
                'id' => $meeting->id,
                'meeting_number' => $meeting->meeting_number,
                'meeting_date' => $meeting->meeting_date?->toDateString(),
                'journal_topic' => $meeting->journal_topic,
                'learning_objective' => $meeting->learning_objective,
                'status' => $meeting->status,
                'class_name' => $meeting->schoolClass?->class_name,
                'subject_name' => $meeting->subject?->subject_name,
                'subject_code' => $meeting->subject?->subject_code,
                'teacher_name' => $meeting->teacher?->full_name,
            ],
            'entries' => $entries,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function saveMeetingAttendance(LessonMeeting $meeting, array $data): array
    {
        if ($meeting->meeting_date) {
            $meeting->loadMissing('schoolClass:id,major_id,grade_level,class_name');
            $blockingEvent = $this->calendarGuard->findBlockingCalendarEvent(
                Carbon::parse($meeting->meeting_date),
                null,
                $meeting->schoolClass,
                $meeting->schoolClass?->academic_year_id,
            );

            if ($blockingEvent !== null) {
                throw ValidationException::withMessages([
                    'meeting_date' => "Jurnal pertemuan ditolak karena hari libur / pengecualian kalender akademik: {$blockingEvent->title}.",
                ]);
            }
        }

        DB::transaction(function () use ($meeting, $data): void {
            foreach ($data['entries'] as $entry) {
                $existing = JournalAttendance::query()
                    ->where('lesson_meeting_id', $meeting->id)
                    ->where('person_id', (int) $entry['person_id'])
                    ->first();

                if ($existing) {
                    $recommendedFinal = match ($existing->recommended_status) {
                        'PRESENT', 'LATE', 'AUTO', 'OFFICIAL_DUTY' => 'HADIR',
                        'SICK' => 'SAKIT',
                        'LEAVE', 'EXCUSED' => 'IZIN',
                        default => 'ALPA',
                    };

                    $existing->update([
                        'final_status' => $entry['final_status'],
                        'is_overridden' => $entry['final_status'] !== $recommendedFinal,
                        'override_reason' => $entry['override_reason'] ?? $existing->override_reason,
                        'verified_by_person_id' => $meeting->teacher_person_id,
                        'verified_at' => now(),
                    ]);
                }
            }

            if (! empty($data['finalize'])) {
                $meeting->update(['status' => 'FINALIZED']);
            }
        });

        return [
            'status' => $meeting->fresh()->status,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function saveOrCreateMeetingAttendance(string $subjectCode, int $meetingNumber, array $data): array
    {
        $meeting = DB::transaction(function () use ($subjectCode, $meetingNumber, $data): LessonMeeting {
            $schedule = ! empty($data['schedule_id'])
                ? AcademicSchedule::query()->with('schoolClass:id,major_id,grade_level,class_name,academic_year_id')->findOrFail((int) $data['schedule_id'])
                : AcademicSchedule::query()
                    ->with('schoolClass:id,major_id,grade_level,class_name,academic_year_id')
                    ->whereHas('subject', fn ($q) => $q->where('subject_code', $subjectCode))
                    ->firstOrFail();

            $targetDate = Carbon::parse($data['meeting_date'] ?? now()->toDateString());
            $blockingEvent = $this->calendarGuard->findBlockingCalendarEvent(
                $targetDate,
                null,
                $schedule->schoolClass,
                $schedule->academic_year_id,
            );
            if ($blockingEvent !== null) {
                throw ValidationException::withMessages([
                    'meeting_date' => "Jurnal pertemuan ditolak karena hari libur / pengecualian kalender akademik: {$blockingEvent->title}.",
                ]);
            }

            $teacher = Person::query()
                ->where('person_type', 'TEACHER')
                ->where('status', 'ACTIVE')
                ->firstOrFail();

            $meeting = LessonMeeting::query()->firstOrCreate(
                [
                    'schedule_id' => $schedule->id,
                    'meeting_number' => $meetingNumber,
                ],
                [
                    'meeting_uuid' => (string) Str::uuid(),
                    'class_id' => $schedule->class_id,
                    'subject_id' => $schedule->subject_id,
                    'teacher_person_id' => $teacher->id,
                    'meeting_date' => $data['meeting_date'] ?? now()->toDateString(),
                    'journal_topic' => $data['journal_topic'] ?: "Pertemuan ke-{$meetingNumber}",
                    'learning_objective' => $data['learning_objective'] ?? null,
                    'status' => ! empty($data['finalize']) ? 'FINALIZED' : 'DRAFT',
                ],
            );

            $meeting->update([
                'journal_topic' => $data['journal_topic'] ?: $meeting->journal_topic,
                'learning_objective' => $data['learning_objective'] ?? $meeting->learning_objective,
                'status' => ! empty($data['finalize']) ? 'FINALIZED' : $meeting->status,
            ]);

            $dailyByPerson = Attendance::query()
                ->whereDate('attendance_date', $meeting->meeting_date)
                ->whereIn('person_id', collect($data['entries'])->pluck('person_id')->all())
                ->get()
                ->keyBy('person_id');

            foreach ($data['entries'] as $entry) {
                $personId = (int) $entry['person_id'];
                $daily = $dailyByPerson->get($personId);
                $recommended = $daily?->attendance_status ?? 'ABSENT';
                $recommendedFinal = match ($recommended) {
                    'PRESENT', 'LATE', 'AUTO', 'OFFICIAL_DUTY' => 'HADIR',
                    'SICK' => 'SAKIT',
                    'LEAVE', 'EXCUSED' => 'IZIN',
                    default => 'ALPA',
                };

                JournalAttendance::query()->updateOrCreate(
                    [
                        'lesson_meeting_id' => $meeting->id,
                        'person_id' => $personId,
                    ],
                    [
                        'attendance_id' => $daily?->id,
                        'recommended_status' => $recommended,
                        'final_status' => $entry['final_status'],
                        'is_overridden' => $entry['final_status'] !== $recommendedFinal,
                        'override_reason' => $entry['override_reason'] ?? null,
                        'verified_by_person_id' => $meeting->teacher_person_id,
                        'verified_at' => now(),
                    ],
                );
            }

            return $meeting->fresh();
        });

        return [
            'meeting_id' => $meeting->id,
            'status' => $meeting->status,
        ];
    }
}
