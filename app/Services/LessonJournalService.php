<?php

namespace App\Services;

use App\Models\AcademicSchedule;
use App\Models\Attendance;
use App\Models\ClassStudent;
use App\Models\JournalAttendance;
use App\Models\LessonMeeting;
use App\Models\Person;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class LessonJournalService
{
    /**
     * @return array<string, mixed>
     */
    public function getSchedules(array $filters): array
    {
        $perPage = min(50, max(5, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $campus = (string) ($filters['campus'] ?? 'all');

        $query = AcademicSchedule::query()
            ->select([
                'id',
                'class_id',
                'subject_id',
                'teacher_name',
                'campus_unit',
                'day_name',
                'time_range',
                'room_name',
            ])
            ->with([
                'schoolClass:id,class_name',
                'subject:id,subject_code,subject_name',
            ])
            ->withCount('lessonMeetings')
            ->when($campus !== 'all', fn ($q) => $q->where('campus_unit', $campus))
            ->when($search !== '', fn ($q) => $q->whereHas('subject', fn ($sq) => $sq->where('subject_name', 'like', "%{$search}%")->orWhere('subject_code', 'like', "%{$search}%"))->orWhere('teacher_name', 'like', "%{$search}%"))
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
        $perPage = min(50, max(5, (int) ($filters['per_page'] ?? 10)));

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
    public function getMeetingDetail(string $subjectCode, int $meetingNumber): array
    {
        $meeting = LessonMeeting::query()
            ->with(['schoolClass:id,class_name', 'subject:id,subject_code,subject_name', 'teacher:id,full_name'])
            ->whereHas('subject', fn ($q) => $q->where('subject_code', $subjectCode))
            ->where('meeting_number', $meetingNumber)
            ->first();

        if (! $meeting) {
            return [
                'meeting' => null,
                'entries' => [],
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
}
