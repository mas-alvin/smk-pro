<?php

namespace App\Services;

use App\Models\AcademicSchedule;
use App\Models\Attendance;
use App\Models\ClassStudent;
use App\Models\JournalAttendance;
use App\Models\JournalAttendanceLabel;
use App\Models\JournalLabel;
use App\Models\LessonMeeting;
use App\Models\Person;
use App\Models\RbacUserRole;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LessonJournalService
{
    public function __construct(private readonly AttendanceCalendarGuardService $calendarGuard) {}

    /**
     * @param  array<int, mixed>  $ssoRoles
     * @return array<string, mixed>
     */
    public function resolveScheduleScope(?User $user, array $ssoRoles = []): array
    {
        if (! $user) {
            return [
                'mode' => 'ALL',
                'is_admin' => true,
                'teacher_name' => null,
                'teacher_names' => [],
                'base_names' => [],
                'day_aliases' => [],
                'today_label' => null,
                'today_date' => null,
            ];
        }

        $activeRoles = RbacUserRole::query()
            ->with('role:id,role_code,role_name')
            ->where('user_id', $user->id)
            ->where('status', 'ACTIVE')
            ->get();

        if ($activeRoles->isEmpty() && empty($ssoRoles)) {
            return [
                'mode' => 'ALL',
                'is_admin' => true,
                'teacher_name' => null,
                'teacher_names' => [],
                'base_names' => [],
                'day_aliases' => [],
                'today_label' => null,
                'today_date' => null,
            ];
        }

        $adminCodes = ['SUPER_ADMIN', 'SYS_ADMIN', 'ADMIN_PUSAT', 'WAKA_KESISWAAN'];
        $adminKeywords = ['admin', 'operator', 'sys_admin', 'waka', 'kepala', 'kurikulum', 'kesiswaan'];

        $isAdmin = $activeRoles->contains(function (RbacUserRole $assignment) use ($adminCodes, $adminKeywords): bool {
            $code = strtoupper(trim((string) ($assignment->role?->role_code ?? '')));
            if (in_array($code, $adminCodes, true)) {
                return true;
            }

            $name = strtolower(trim((string) ($assignment->role?->role_name ?? '')));

            return collect($adminKeywords)->contains(fn (string $kw) => str_contains($name, $kw));
        });

        if (! $isAdmin && ! empty($ssoRoles)) {
            $isAdmin = collect($ssoRoles)->contains(function (mixed $role) use ($adminKeywords): bool {
                $raw = is_array($role)
                    ? strtolower(trim((string) ($role['name'] ?? $role['code'] ?? '')))
                    : strtolower(trim((string) $role));

                return $raw !== '' && collect($adminKeywords)->contains(fn (string $kw) => str_contains($raw, $kw));
            });
        }

        if ($isAdmin) {
            return [
                'mode' => 'ALL',
                'is_admin' => true,
                'teacher_name' => null,
                'teacher_names' => [],
                'base_names' => [],
                'day_aliases' => [],
                'today_label' => null,
                'today_date' => null,
            ];
        }

        $email = strtolower(trim((string) $user->email));
        $userName = trim((string) $user->name);

        $teacherPerson = Person::query()
            ->select(['id', 'full_name'])
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->when(
                $email !== '',
                fn (Builder $q) => $q->whereHas('teacherProfile', fn (Builder $tp) => $tp->whereRaw('LOWER(sso_account) = ?', [$email])),
                fn (Builder $q) => $q->whereRaw('1 = 0'),
            )
            ->first();

        if (! $teacherPerson && $userName !== '') {
            $teacherPerson = Person::query()
                ->select(['id', 'full_name'])
                ->where('person_type', 'TEACHER')
                ->where('status', 'ACTIVE')
                ->whereRaw('LOWER(TRIM(full_name)) = ?', [strtolower($userName)])
                ->first();
        }

        $exactNames = [];
        $baseNames = [];

        foreach ([$userName, trim((string) ($teacherPerson?->full_name ?? ''))] as $candidate) {
            $lower = strtolower($candidate);
            if ($lower === '') {
                continue;
            }
            $exactNames[] = $lower;
            $base = trim(explode(',', $lower)[0]);
            if (mb_strlen($base) >= 3) {
                $baseNames[] = $base;
            }
        }

        $now = Carbon::now('Asia/Jakarta');
        [$todayLabel, $dayAliases] = match ($now->dayOfWeek) {
            0 => ['Ahad / Minggu', ['ahad', 'minggu']],
            1 => ['Senin', ['senin']],
            2 => ['Selasa', ['selasa']],
            3 => ['Rabu', ['rabu']],
            4 => ['Kamis', ['kamis']],
            5 => ['Jumat', ['jumat', "jum'at"]],
            6 => ['Sabtu', ['sabtu']],
        };

        return [
            'mode' => 'TEACHER_OWN',
            'is_admin' => false,
            'teacher_name' => $teacherPerson?->full_name ?? $user->name,
            'teacher_names' => array_values(array_unique($exactNames)),
            'base_names' => array_values(array_unique($baseNames)),
            'day_aliases' => $dayAliases,
            'today_label' => $todayLabel,
            'today_date' => $now->toDateString(),
        ];
    }

    /**
     * @param  array<string, mixed>  $scope
     */
    private function applyScheduleScope(Builder $query, array $scope): Builder
    {
        if (($scope['mode'] ?? 'ALL') !== 'TEACHER_OWN') {
            return $query;
        }

        $teacherNames = $scope['teacher_names'] ?? [];
        $baseNames = $scope['base_names'] ?? [];

        if (empty($teacherNames) && empty($baseNames)) {
            return $query->whereRaw('1 = 0');
        }

        return $query
            ->where(function (Builder $tq) use ($teacherNames, $baseNames): void {
                if (! empty($teacherNames)) {
                    $tq->whereIn(DB::raw('LOWER(TRIM(teacher_name))'), $teacherNames);
                }

                foreach ($baseNames as $baseName) {
                    $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $baseName);
                    $tq->orWhereRaw('LOWER(TRIM(teacher_name)) = ?', [$baseName])
                        ->orWhereRaw('LOWER(TRIM(teacher_name)) LIKE ?', [$escaped.',%']);
                }
            });
    }

    /**
     * @param  array<int, mixed>  $ssoRoles
     * @return array<string, mixed>
     */
    public function getSchedules(array $filters, ?User $user = null, array $ssoRoles = []): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $campus = (string) ($filters['campus'] ?? 'all');
        $major = trim((string) ($filters['major'] ?? 'all'));
        $scope = $this->resolveScheduleScope($user, $ssoRoles);

        $meetingCountSubquery = DB::table('lesson_meetings')
            ->selectRaw('schedule_id, COUNT(*) as meetings_count')
            ->groupBy('schedule_id');

        $query = DB::table('academic_schedules as s')
            ->join('subjects as sub', 'sub.id', '=', 's.subject_id')
            ->join('classes as sc', 'sc.id', '=', 's.class_id')
            ->leftJoin('majors as m', 'm.id', '=', 'sc.major_id')
            ->leftJoinSub($meetingCountSubquery, 'lmc', fn ($join) => $join->on('lmc.schedule_id', '=', 's.id'))
            ->select([
                's.id',
                'sub.subject_code',
                'sub.subject_name',
                'sub.subject_type',
                'sub.weekly_hours',
                'm.code as major_code',
                'sc.class_name',
                'sc.students_count',
                's.teacher_name',
                's.campus_unit',
                's.day_name',
                's.time_range',
                's.jp_count',
                's.room_name',
                DB::raw('COALESCE(lmc.meetings_count, 0) as lesson_meetings_count'),
            ]);

        if (($scope['mode'] ?? 'ALL') === 'TEACHER_OWN') {
            $teacherNames = $scope['teacher_names'] ?? [];
            $baseNames = $scope['base_names'] ?? [];
            if (empty($teacherNames) && empty($baseNames)) {
                $query->whereRaw('1 = 0');
            } else {
                $query->where(function ($tq) use ($teacherNames, $baseNames): void {
                    if (! empty($teacherNames)) {
                        $tq->whereIn(DB::raw('LOWER(TRIM(s.teacher_name))'), $teacherNames);
                    }
                    foreach ($baseNames as $baseName) {
                        $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $baseName);
                        $tq->orWhereRaw('LOWER(TRIM(s.teacher_name)) = ?', [$baseName])
                            ->orWhereRaw('LOWER(TRIM(s.teacher_name)) LIKE ?', [$escaped.',%']);
                    }
                });
            }
        }

        $query
            ->when($campus !== 'all', fn ($q) => $q->where('s.campus_unit', $campus))
            ->when($major !== '' && $major !== 'all', fn ($q) => $q->where('m.code', $major))
            ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search): void {
                $sub->where('sub.subject_name', 'like', "%{$search}%")
                    ->orWhere('sub.subject_code', 'like', "%{$search}%")
                    ->orWhere('s.teacher_name', 'like', "%{$search}%");
            }))
            ->orderBy('s.id');

        $paginator = $query->paginate($perPage);

        if ($scope['mode'] === 'TEACHER_OWN') {
            $scopedScheduleIds = $this->applyScheduleScope(AcademicSchedule::query(), $scope)->pluck('id');
            $summary = [
                'total_schedules' => $scopedScheduleIds->count(),
                'total_meetings' => $scopedScheduleIds->isEmpty()
                    ? 0
                    : LessonMeeting::query()->whereIn('schedule_id', $scopedScheduleIds)->count(),
                'finalized_meetings' => $scopedScheduleIds->isEmpty()
                    ? 0
                    : LessonMeeting::query()->whereIn('schedule_id', $scopedScheduleIds)->where('status', 'FINALIZED')->count(),
            ];
        } else {
            $summary = [
                'total_schedules' => AcademicSchedule::query()->count(),
                'total_meetings' => LessonMeeting::query()->count(),
                'finalized_meetings' => LessonMeeting::query()->where('status', 'FINALIZED')->count(),
            ];
        }

        return [
            'paginator' => $paginator,
            'summary' => $summary,
            'scope' => [
                'mode' => $scope['mode'],
                'is_admin' => $scope['is_admin'],
                'teacher_name' => $scope['teacher_name'],
                'today_label' => $scope['today_label'],
                'today_date' => $scope['today_date'],
            ],
        ];
    }

    /**
     * @param  array<int, mixed>  $ssoRoles
     * @return array<string, mixed>
     */
    public function getSubjectMeetings(string $subjectCode, array $filters, ?User $user = null, array $ssoRoles = []): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $scope = $this->resolveScheduleScope($user, $ssoRoles);

        $schedulesQuery = AcademicSchedule::query()
            ->select(['id', 'class_id', 'subject_id', 'teacher_name', 'campus_unit', 'day_name', 'time_range', 'room_name'])
            ->with(['schoolClass:id,class_name', 'subject:id,subject_code,subject_name'])
            ->whereHas('subject', fn ($q) => $q->where('subject_code', $subjectCode));

        $this->applyScheduleScope($schedulesQuery, $scope);

        $schedules = $schedulesQuery->get();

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
     * @param  array<int, mixed>  $ssoRoles
     * @return array<string, mixed>
     */
    public function getSubjectMatrix(string $subjectCode, ?int $scheduleId = null, ?int $userId = null, ?User $user = null, array $ssoRoles = []): array
    {
        $scope = $this->resolveScheduleScope($user, $ssoRoles);

        $scheduleQuery = AcademicSchedule::query()
            ->select([
                'id',
                'academic_year_id',
                'class_id',
                'subject_id',
                'teacher_name',
                'campus_unit',
                'day_name',
                'time_range',
                'jp_count',
                'total_meetings',
                'uts_meeting_number',
                'uas_meeting_number',
                'room_name',
            ])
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
            );

        $this->applyScheduleScope($scheduleQuery, $scope);

        $schedule = $scheduleQuery->first();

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
                    'dayName' => '-',
                    'jp' => 2,
                    'totalMeetings' => 16,
                    'utsMeetingNumber' => 8,
                    'uasMeetingNumber' => 16,
                    'scheduleId' => null,
                ],
                'meetings' => [],
                'scheduled_meetings' => [],
                'roster' => [],
                'available_labels' => [],
                'label_monitoring' => [
                    'summary_by_label' => [],
                    'students' => [],
                ],
            ];
        }

        $totalMeetings = max(1, min(40, (int) ($schedule->total_meetings ?? 16)));
        $utsMeetingNumber = $schedule->uts_meeting_number ? (int) $schedule->uts_meeting_number : null;
        $uasMeetingNumber = $schedule->uas_meeting_number ? (int) $schedule->uas_meeting_number : null;

        $meetings = LessonMeeting::query()
            ->select(['id', 'meeting_number', 'meeting_date', 'journal_topic', 'status', 'teacher_status', 'substitute_teacher_name', 'teacher_notes'])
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

        [$availableLabels, $labelByStudentMeeting, $labelMonitoring] = $this->buildMatrixLabelData(
            $schedule->id,
            $userId,
            $students,
        );

        $roster = $students->map(function (ClassStudent $cs) use ($meetingMap, $entryLookup, $labelByStudentMeeting, $totalMeetings): array {
            $marks = [];
            $meetingLabels = [];
            for ($num = 1; $num <= $totalMeetings; $num++) {
                $m = $meetingMap->get($num);
                $marks[] = $m ? ($entryLookup[$cs->person_id][$m->id] ?? '-') : '-';
                $meetingLabels[] = $labelByStudentMeeting[$cs->person_id][$num] ?? [];
            }

            return [
                'person_id' => $cs->person_id,
                'nisn' => $cs->person?->identity_number ?? '-',
                'name' => mb_strtoupper((string) ($cs->person?->full_name ?? '-')),
                'marks' => $marks,
                'meeting_labels' => $meetingLabels,
            ];
        })->values()->all();

        $meetingList = $meetings->map(fn (LessonMeeting $m): array => [
            'id' => $m->id,
            'num' => $m->meeting_number,
            'shortDate' => $m->meeting_date?->format('d-m') ?? '-',
            'fullDate' => $m->meeting_date?->translatedFormat('d M Y') ?? '-',
            'topic' => $m->journal_topic,
            'status' => $m->status,
            'teacher_status' => $m->teacher_status ?? 'HADIR',
            'substitute_teacher_name' => $m->substitute_teacher_name,
            'teacher_notes' => $m->teacher_notes,
        ])->values()->all();

        $todayStr = now()->toDateString();
        $scheduledMeetings = [];
        for ($num = 1; $num <= $totalMeetings; $num++) {
            $saved = $meetingMap->get($num);
            $dateCarbon = $saved?->meeting_date
                ? Carbon::parse($saved->meeting_date)->startOfDay()
                : $this->resolveScheduledMeetingDate($schedule, $num, $meetingMap);
            $isoDate = $dateCarbon->toDateString();
            $scheduledMeetings[] = [
                'num' => $num,
                'isoDate' => $isoDate,
                'shortDate' => $dateCarbon->format('d-m'),
                'fullDate' => $dateCarbon->translatedFormat('d M Y'),
                'dayName' => $schedule->day_name,
                'isFuture' => $isoDate > $todayStr,
                'isRealized' => $saved !== null,
            ];
        }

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
                'dayName' => $schedule->day_name,
                'jp' => $schedule->subject?->weekly_hours ?? $schedule->jp_count ?? 2,
                'totalMeetings' => $totalMeetings,
                'utsMeetingNumber' => $utsMeetingNumber,
                'uasMeetingNumber' => $uasMeetingNumber,
                'scheduleId' => $schedule->id,
            ],
            'meetings' => $meetingList,
            'scheduled_meetings' => $scheduledMeetings,
            'roster' => $roster,
            'available_labels' => $availableLabels,
            'label_monitoring' => $labelMonitoring,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function createMeeting(array $data): array
    {
        $meeting = DB::transaction(function () use ($data): LessonMeeting {
            $schedule = AcademicSchedule::query()->findOrFail((int) $data['schedule_id']);
            $maxMeetings = max(1, min(40, (int) ($schedule->total_meetings ?? 16)));
            $meetingNumber = (int) $data['meeting_number'];

            if ($meetingNumber > $maxMeetings) {
                throw ValidationException::withMessages([
                    'meeting_number' => ["Pertemuan ke-{$meetingNumber} melebihi batas {$maxMeetings} pertemuan yang diatur Admin untuk jadwal ini."],
                ]);
            }

            $teacherStatus = strtoupper((string) ($data['teacher_status'] ?? 'HADIR'));
            if (! in_array($teacherStatus, ['HADIR', 'DIGANTIKAN', 'TIDAK_HADIR'], true)) {
                $teacherStatus = 'HADIR';
            }

            $substituteName = $teacherStatus === 'DIGANTIKAN'
                ? trim((string) ($data['substitute_teacher_name'] ?? ''))
                : null;
            if ($teacherStatus === 'DIGANTIKAN' && $substituteName === '') {
                throw ValidationException::withMessages([
                    'substitute_teacher_name' => ['Nama guru pengganti wajib diisi jika status guru adalah Digantikan.'],
                ]);
            }

            $teacher = Person::query()
                ->where('person_type', 'TEACHER')
                ->where('status', 'ACTIVE')
                ->firstOrFail();

            $topic = trim((string) ($data['journal_topic'] ?? ''));
            if ($topic === '' && $teacherStatus === 'TIDAK_HADIR') {
                $topic = 'Guru berhalangan hadir (jam kosong / tidak terlaksana)';
            } elseif ($topic === '') {
                throw ValidationException::withMessages([
                    'journal_topic' => ['Topik / materi pertemuan wajib diisi.'],
                ]);
            }

            $created = LessonMeeting::query()->create([
                'meeting_uuid' => (string) Str::uuid(),
                'schedule_id' => $schedule->id,
                'class_id' => $schedule->class_id,
                'subject_id' => $schedule->subject_id,
                'teacher_person_id' => $teacher->id,
                'meeting_number' => $meetingNumber,
                'meeting_date' => $data['meeting_date'],
                'journal_topic' => $topic,
                'learning_objective' => $data['learning_objective'] ?? null,
                'status' => $teacherStatus === 'TIDAK_HADIR' ? 'TIDAK_TERLAKSANA' : 'DRAFT',
                'teacher_status' => $teacherStatus,
                'substitute_teacher_name' => $substituteName,
                'teacher_notes' => $data['teacher_notes'] ?? null,
            ]);

            if ($teacherStatus === 'TIDAK_HADIR') {
                return $created->load(['schoolClass:id,class_name', 'subject:id,subject_code,subject_name']);
            }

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
    public function getMeetingDetail(string $subjectCode, int $meetingNumber, ?int $scheduleId = null, ?int $userId = null): array
    {
        $meeting = LessonMeeting::query()
            ->with(['schoolClass:id,class_name', 'subject:id,subject_code,subject_name', 'teacher:id,full_name', 'schedule:id,day_name'])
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
                    'available_labels' => [],
                ];
            }

            $scheduledDate = now()->toDateString();
            $isFuture = false;

            $students = ClassStudent::query()
                ->select(['id', 'class_id', 'person_id'])
                ->with(['person:id,full_name,identity_number'])
                ->where('class_id', $schedule->class_id)
                ->orderBy('id')
                ->get();

            $dailyByPerson = Attendance::query()
                ->whereDate('attendance_date', $scheduledDate)
                ->whereIn('person_id', $students->pluck('person_id')->all())
                ->get()
                ->keyBy('person_id');

            $availableLabels = $this->getAvailableLabels($schedule->id, $userId);
            $historyByStudent = $this->getStudentLabelHistory($schedule->id, $userId, $meetingNumber);

            $entries = $students->map(function (ClassStudent $cs) use ($dailyByPerson, $historyByStudent): array {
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
                    'label_ids' => [],
                    'labels' => [],
                    'history_labels' => $historyByStudent[$cs->person_id] ?? [],
                ];
            })->values()->all();

            return [
                'meeting' => [
                    'id' => null,
                    'schedule_id' => $schedule->id,
                    'meeting_number' => $meetingNumber,
                    'meeting_date' => $scheduledDate,
                    'is_future' => $isFuture,
                    'schedule_day' => $schedule->day_name,
                    'journal_topic' => '',
                    'learning_objective' => '',
                    'status' => 'DRAFT',
                    'class_name' => $schedule->schoolClass?->class_name,
                    'subject_name' => $schedule->subject?->subject_name,
                    'subject_code' => $schedule->subject?->subject_code,
                    'teacher_name' => $schedule->teacher_name,
                ],
                'entries' => $entries,
                'available_labels' => $availableLabels,
            ];
        }

        $availableLabels = $this->getAvailableLabels($meeting->schedule_id, $userId);
        $currentMeetingLabels = $this->getMeetingLabelsByPerson($meeting->id, $meeting->schedule_id, $userId);
        $historyByStudent = $this->getStudentLabelHistory($meeting->schedule_id, $userId, $meeting->meeting_number);

        $rawEntries = JournalAttendance::query()
            ->select([
                'id',
                'lesson_meeting_id',
                'person_id',
                'recommended_status',
                'final_status',
                'is_overridden',
            ])
            ->with(['student:id,full_name,identity_number'])
            ->where('lesson_meeting_id', $meeting->id)
            ->orderBy('id')
            ->get();

        $liveDailyByPerson = $meeting->meeting_date && $rawEntries->isNotEmpty()
            ? Attendance::query()
                ->whereDate('attendance_date', $meeting->meeting_date->toDateString())
                ->whereIn('person_id', $rawEntries->pluck('person_id')->all())
                ->get()
                ->keyBy('person_id')
            : collect();

        $entries = $rawEntries
            ->map(function (JournalAttendance $ja) use ($currentMeetingLabels, $historyByStudent, $liveDailyByPerson): array {
                $labels = $currentMeetingLabels[$ja->person_id] ?? [];
                $liveDaily = $liveDailyByPerson->get($ja->person_id);
                $recommended = $liveDaily?->attendance_status ?? $ja->recommended_status;

                return [
                    'id' => $ja->id,
                    'person_id' => $ja->person_id,
                    'student_name' => $ja->student?->full_name,
                    'identity_number' => $ja->student?->identity_number,
                    'recommended_status' => $recommended,
                    'final_status' => $ja->final_status,
                    'is_overridden' => (bool) $ja->is_overridden,
                    'label_ids' => array_column($labels, 'id'),
                    'labels' => $labels,
                    'history_labels' => $historyByStudent[$ja->person_id] ?? [],
                ];
            })
            ->values()
            ->all();

        $meetingDateStr = $meeting->meeting_date?->toDateString() ?? now()->toDateString();
        $isFuture = false;

        if ($entries === [] && $meeting->class_id) {
            $targetDate = $meetingDateStr ?? now()->toDateString();
            $students = ClassStudent::query()
                ->select(['id', 'class_id', 'person_id'])
                ->with(['person:id,full_name,identity_number'])
                ->where('class_id', $meeting->class_id)
                ->orderBy('id')
                ->get();

            $dailyByPerson = ! $isFuture
                ? Attendance::query()
                    ->whereDate('attendance_date', $targetDate)
                    ->whereIn('person_id', $students->pluck('person_id')->all())
                    ->get()
                    ->keyBy('person_id')
                : collect();

            $entries = $students->map(function (ClassStudent $cs) use ($dailyByPerson, $currentMeetingLabels, $historyByStudent, $isFuture): array {
                $labels = $currentMeetingLabels[$cs->person_id] ?? [];
                if ($isFuture) {
                    return [
                        'id' => null,
                        'person_id' => $cs->person_id,
                        'student_name' => $cs->person?->full_name,
                        'identity_number' => $cs->person?->identity_number,
                        'recommended_status' => 'BELUM',
                        'final_status' => null,
                        'is_overridden' => false,
                        'label_ids' => array_column($labels, 'id'),
                        'labels' => $labels,
                        'history_labels' => $historyByStudent[$cs->person_id] ?? [],
                    ];
                }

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
                    'label_ids' => array_column($labels, 'id'),
                    'labels' => $labels,
                    'history_labels' => $historyByStudent[$cs->person_id] ?? [],
                ];
            })->values()->all();
        }

        return [
            'meeting' => [
                'id' => $meeting->id,
                'schedule_id' => $meeting->schedule_id,
                'meeting_number' => $meeting->meeting_number,
                'meeting_date' => $meetingDateStr,
                'is_future' => $isFuture,
                'schedule_day' => $meeting->schedule?->day_name,
                'journal_topic' => $meeting->journal_topic,
                'learning_objective' => $meeting->learning_objective,
                'status' => $meeting->status,
                'class_name' => $meeting->schoolClass?->class_name,
                'subject_name' => $meeting->subject?->subject_name,
                'subject_code' => $meeting->subject?->subject_code,
                'teacher_name' => $meeting->teacher?->full_name,
            ],
            'entries' => $entries,
            'available_labels' => $availableLabels,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function saveMeetingAttendance(LessonMeeting $meeting, array $data, ?int $userId = null): array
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

        DB::transaction(function () use ($meeting, $data, $userId): void {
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
                        'verified_by_person_id' => $meeting->teacher_person_id,
                        'verified_at' => now(),
                    ]);
                }

                if (array_key_exists('label_ids', $entry)) {
                    $this->syncMeetingStudentLabels($meeting, (int) $entry['person_id'], $entry['label_ids'] ?? [], $userId);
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
    public function saveOrCreateMeetingAttendance(string $subjectCode, int $meetingNumber, array $data, ?int $userId = null): array
    {
        $meeting = DB::transaction(function () use ($subjectCode, $meetingNumber, $data, $userId): LessonMeeting {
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
                    'meeting_date' => $data['meeting_date'] ?? $this->resolveScheduledMeetingDate($schedule, $meetingNumber)->toDateString(),
                    'journal_topic' => $data['journal_topic'] ?: "Pertemuan ke-{$meetingNumber}",
                    'learning_objective' => $data['learning_objective'] ?? null,
                    'status' => ! empty($data['finalize']) ? 'FINALIZED' : 'DRAFT',
                ],
            );

            $meeting->update([
                'meeting_date' => $data['meeting_date'] ?? $meeting->meeting_date,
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
                        'verified_by_person_id' => $meeting->teacher_person_id,
                        'verified_at' => now(),
                    ],
                );

                if (array_key_exists('label_ids', $entry)) {
                    $this->syncMeetingStudentLabels($meeting, $personId, $entry['label_ids'] ?? [], $userId);
                }
            }

            return $meeting->fresh();
        });

        return [
            'meeting_id' => $meeting->id,
            'status' => $meeting->status,
        ];
    }

    /**
     * Buat atau ambil label khusus milik guru & jadwal/mapel ini.
     *
     * @return array{id: int, name: string, severity: string}
     */
    public function createLabel(?int $userId, int $scheduleId, string $name, string $severity): array
    {
        if (! Schema::hasTable('journal_labels')) {
            abort(503, 'Tabel journal_labels belum tersedia di database. Jalankan `php artisan migrate` pada container smk-pro.');
        }

        $cleanName = trim($name);
        $cleanSeverity = in_array($severity, JournalLabel::SEVERITIES, true) ? $severity : 'warning';

        $label = $this->scopedLabelQuery($userId, $scheduleId)
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($cleanName)])
            ->first();

        if ($label) {
            if ($label->severity !== $cleanSeverity) {
                $label->update(['severity' => $cleanSeverity]);
            }
        } else {
            $label = JournalLabel::query()->create([
                'user_id' => $userId,
                'schedule_id' => $scheduleId,
                'name' => $cleanName,
                'severity' => $cleanSeverity,
            ]);
        }

        return [
            'id' => $label->id,
            'name' => $label->name,
            'severity' => $label->severity,
        ];
    }

    public function deleteLabel(?int $userId, JournalLabel $label): void
    {
        if ((int) ($label->user_id ?? 0) !== (int) ($userId ?? 0)) {
            abort(403, 'Label hanya dapat dihapus oleh guru pembuatnya.');
        }

        $label->delete();
    }

    /**
     * Simpan cepat daftar label siswa untuk 1 pertemuan (otomatis membuat draft pertemuan bila belum dibuka).
     *
     * @param  list<int>  $labelIds
     * @return list<array{id: int, name: string, severity: string}>
     */
    public function syncStudentLabelsForMeeting(
        string $subjectCode,
        int $meetingNumber,
        ?int $scheduleId,
        int $personId,
        array $labelIds,
        ?int $userId = null,
    ): array {
        if (! Schema::hasTable('journal_labels') || ! Schema::hasTable('journal_attendance_labels')) {
            abort(503, 'Tabel journal_labels belum tersedia di database. Jalankan `php artisan migrate` pada container smk-pro.');
        }

        return DB::transaction(function () use ($subjectCode, $meetingNumber, $scheduleId, $personId, $labelIds, $userId): array {
            $schedule = $scheduleId !== null
                ? AcademicSchedule::query()->findOrFail($scheduleId)
                : AcademicSchedule::query()
                    ->whereHas('subject', fn ($q) => $q->where('subject_code', $subjectCode))
                    ->firstOrFail();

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
                    'meeting_date' => $this->resolveScheduledMeetingDate($schedule, $meetingNumber)->toDateString(),
                    'journal_topic' => "Pertemuan ke-{$meetingNumber}",
                    'status' => 'DRAFT',
                ],
            );

            $this->syncMeetingStudentLabels($meeting, $personId, $labelIds, $userId);

            return $this->getMeetingLabelsByPerson($meeting->id, $schedule->id, $userId)[$personId] ?? [];
        });
    }

    /**
     * @param  list<int|string>  $labelIds
     */
    private function syncMeetingStudentLabels(LessonMeeting $meeting, int $personId, array $labelIds, ?int $userId): void
    {
        if (! Schema::hasTable('journal_labels') || ! Schema::hasTable('journal_attendance_labels')) {
            return;
        }

        $requestedIds = collect($labelIds)
            ->map(fn ($id) => (int) $id)
            ->filter(fn ($id) => $id > 0)
            ->unique()
            ->values()
            ->all();

        $allowedIds = $requestedIds === []
            ? []
            : $this->scopedLabelQuery($userId, $meeting->schedule_id)
                ->whereIn('id', $requestedIds)
                ->pluck('id')
                ->all();

        $baseDelete = JournalAttendanceLabel::query()
            ->where('lesson_meeting_id', $meeting->id)
            ->where('person_id', $personId);

        if ($userId !== null) {
            $baseDelete->where('user_id', $userId);
        } else {
            $baseDelete->whereNull('user_id');
        }

        if ($allowedIds === []) {
            $baseDelete->delete();

            return;
        }

        (clone $baseDelete)->whereNotIn('journal_label_id', $allowedIds)->delete();

        foreach ($allowedIds as $labelId) {
            JournalAttendanceLabel::query()->firstOrCreate([
                'lesson_meeting_id' => $meeting->id,
                'person_id' => $personId,
                'journal_label_id' => $labelId,
            ], [
                'schedule_id' => $meeting->schedule_id,
                'user_id' => $userId,
            ]);
        }
    }

    private function scopedLabelQuery(?int $userId, int $scheduleId): Builder
    {
        return JournalLabel::query()
            ->where('schedule_id', $scheduleId)
            ->when(
                $userId !== null,
                fn (Builder $q) => $q->where('user_id', $userId),
                fn (Builder $q) => $q->whereNull('user_id'),
            );
    }

    private function scopedAssignmentQuery(?int $userId, int $scheduleId): Builder
    {
        return JournalAttendanceLabel::query()
            ->where('schedule_id', $scheduleId)
            ->when(
                $userId !== null,
                fn (Builder $q) => $q->where('user_id', $userId),
                fn (Builder $q) => $q->whereNull('user_id'),
            );
    }

    /**
     * @return list<array{id: int, name: string, severity: string}>
     */
    private function getAvailableLabels(int $scheduleId, ?int $userId): array
    {
        if (! Schema::hasTable('journal_labels')) {
            return [];
        }

        return $this->scopedLabelQuery($userId, $scheduleId)
            ->orderBy('name')
            ->get(['id', 'name', 'severity'])
            ->map(fn (JournalLabel $l): array => [
                'id' => $l->id,
                'name' => $l->name,
                'severity' => $l->severity,
            ])
            ->values()
            ->all();
    }

    /**
     * @return array<int, list<array{id: int, name: string, severity: string}>>
     */
    private function getMeetingLabelsByPerson(int $meetingId, int $scheduleId, ?int $userId): array
    {
        if (! Schema::hasTable('journal_labels') || ! Schema::hasTable('journal_attendance_labels')) {
            return [];
        }

        $rows = $this->scopedAssignmentQuery($userId, $scheduleId)
            ->with('label:id,name,severity')
            ->where('lesson_meeting_id', $meetingId)
            ->orderBy('id')
            ->get();

        $out = [];
        foreach ($rows as $row) {
            if (! $row->label) {
                continue;
            }
            $out[$row->person_id][] = [
                'id' => $row->label->id,
                'name' => $row->label->name,
                'severity' => $row->label->severity,
            ];
        }

        return $out;
    }

    /**
     * @return array<int, list<array{meeting_number: int, label_name: string, severity: string}>>
     */
    private function getStudentLabelHistory(int $scheduleId, ?int $userId, int $excludeMeetingNumber): array
    {
        if (! Schema::hasTable('journal_labels') || ! Schema::hasTable('journal_attendance_labels')) {
            return [];
        }

        $rows = $this->scopedAssignmentQuery($userId, $scheduleId)
            ->with(['label:id,name,severity', 'meeting:id,meeting_number'])
            ->get()
            ->filter(fn (JournalAttendanceLabel $r): bool => $r->label !== null
                && $r->meeting !== null
                && $r->meeting->meeting_number !== $excludeMeetingNumber)
            ->sortBy(fn (JournalAttendanceLabel $r): int => $r->meeting->meeting_number);

        $out = [];
        foreach ($rows as $row) {
            $out[$row->person_id][] = [
                'meeting_number' => $row->meeting->meeting_number,
                'label_name' => $row->label->name,
                'severity' => $row->label->severity,
            ];
        }

        return $out;
    }

    /**
     * @param  Collection<int, ClassStudent>  $students
     * @return array{0: list<array<string, mixed>>, 1: array<int, array<int, list<array<string, mixed>>>>, 2: array<string, mixed>}
     */
    private function buildMatrixLabelData(int $scheduleId, ?int $userId, $students): array
    {
        $availableLabels = $this->getAvailableLabels($scheduleId, $userId);
        if (! Schema::hasTable('journal_attendance_labels')) {
            return [$availableLabels, [], ['summary_by_label' => [], 'students' => []]];
        }

        $assignments = $this->scopedAssignmentQuery($userId, $scheduleId)
            ->with(['label:id,name,severity', 'meeting:id,meeting_number,meeting_date'])
            ->get()
            ->filter(fn (JournalAttendanceLabel $a): bool => $a->label !== null && $a->meeting !== null);

        $studentLookup = $students->keyBy('person_id');
        $byStudentMeeting = [];
        $labelStats = [];
        $studentMonitoring = [];

        foreach ($assignments as $a) {
            $pid = (int) $a->person_id;
            $mNum = (int) $a->meeting->meeting_number;
            $lbl = [
                'id' => $a->label->id,
                'name' => $a->label->name,
                'severity' => $a->label->severity,
            ];

            $byStudentMeeting[$pid][$mNum][] = $lbl;

            if (! isset($labelStats[$lbl['id']])) {
                $labelStats[$lbl['id']] = [
                    'id' => $lbl['id'],
                    'name' => $lbl['name'],
                    'severity' => $lbl['severity'],
                    'total_count' => 0,
                    'student_ids' => [],
                    'meetings' => [],
                ];
            }
            $labelStats[$lbl['id']]['total_count']++;
            $labelStats[$lbl['id']]['student_ids'][$pid] = true;
            $labelStats[$lbl['id']]['meetings'][$mNum] = true;

            if (! isset($studentMonitoring[$pid])) {
                $cs = $studentLookup->get($pid);
                $studentMonitoring[$pid] = [
                    'person_id' => $pid,
                    'name' => mb_strtoupper((string) ($cs?->person?->full_name ?? 'Siswa #'.$pid)),
                    'nisn' => $cs?->person?->identity_number ?? '-',
                    'total_tags' => 0,
                    'labels_map' => [],
                    'meetings_map' => [],
                ];
            }
            $studentMonitoring[$pid]['total_tags']++;
            if (! isset($studentMonitoring[$pid]['labels_map'][$lbl['id']])) {
                $studentMonitoring[$pid]['labels_map'][$lbl['id']] = [
                    'id' => $lbl['id'],
                    'name' => $lbl['name'],
                    'severity' => $lbl['severity'],
                    'count' => 0,
                ];
            }
            $studentMonitoring[$pid]['labels_map'][$lbl['id']]['count']++;

            if (! isset($studentMonitoring[$pid]['meetings_map'][$mNum])) {
                $studentMonitoring[$pid]['meetings_map'][$mNum] = [
                    'meeting_number' => $mNum,
                    'meeting_date' => $a->meeting->meeting_date?->translatedFormat('d M Y') ?? '-',
                    'labels' => [],
                ];
            }
            $studentMonitoring[$pid]['meetings_map'][$mNum]['labels'][] = $lbl;
        }

        $summaryByLabel = collect($labelStats)->map(function (array $item): array {
            $meetings = array_keys($item['meetings']);
            sort($meetings);

            return [
                'id' => $item['id'],
                'name' => $item['name'],
                'severity' => $item['severity'],
                'total_count' => $item['total_count'],
                'student_count' => count($item['student_ids']),
                'meetings' => $meetings,
            ];
        })->sortByDesc('total_count')->values()->all();

        $studentsList = collect($studentMonitoring)->map(function (array $item): array {
            $byMeeting = array_values($item['meetings_map']);
            usort($byMeeting, fn (array $a, array $b): int => $a['meeting_number'] <=> $b['meeting_number']);

            return [
                'person_id' => $item['person_id'],
                'name' => $item['name'],
                'nisn' => $item['nisn'],
                'total_tags' => $item['total_tags'],
                'labels_summary' => array_values($item['labels_map']),
                'by_meeting' => $byMeeting,
            ];
        })->sortByDesc('total_tags')->values()->all();

        return [
            $availableLabels,
            $byStudentMeeting,
            [
                'summary_by_label' => $summaryByLabel,
                'students' => $studentsList,
            ],
        ];
    }

    /**
     * Perbarui konfigurasi jumlah pertemuan dan nomor pertemuan UTS/UAS per jadwal.
     *
     * @return array<string, mixed>
     */
    public function updateMeetingConfig(AcademicSchedule $schedule, array $data): array
    {
        $totalMeetings = max(1, min(40, (int) ($data['total_meetings'] ?? 16)));
        $utsNumber = isset($data['uts_meeting_number']) && $data['uts_meeting_number'] !== '' && $data['uts_meeting_number'] !== null
            ? (int) $data['uts_meeting_number']
            : null;
        $uasNumber = isset($data['uas_meeting_number']) && $data['uas_meeting_number'] !== '' && $data['uas_meeting_number'] !== null
            ? (int) $data['uas_meeting_number']
            : null;

        if ($utsNumber !== null && ($utsNumber < 1 || $utsNumber > $totalMeetings)) {
            throw ValidationException::withMessages([
                'uts_meeting_number' => ["Nomor pertemuan UTS harus berada di antara 1 sampai {$totalMeetings}."],
            ]);
        }

        if ($uasNumber !== null && ($uasNumber < 1 || $uasNumber > $totalMeetings)) {
            throw ValidationException::withMessages([
                'uas_meeting_number' => ["Nomor pertemuan UAS harus berada di antara 1 sampai {$totalMeetings}."],
            ]);
        }

        $schedule->update([
            'total_meetings' => $totalMeetings,
            'uts_meeting_number' => $utsNumber,
            'uas_meeting_number' => $uasNumber,
        ]);

        return [
            'id' => $schedule->id,
            'total_meetings' => $totalMeetings,
            'uts_meeting_number' => $utsNumber,
            'uas_meeting_number' => $uasNumber,
        ];
    }

    /**
     * Perbarui status kehadiran guru pada satu pertemuan (HADIR / DIGANTIKAN / TIDAK_HADIR).
     *
     * @return array<string, mixed>
     */
    public function updateTeacherStatus(LessonMeeting $meeting, array $data): array
    {
        $teacherStatus = strtoupper((string) ($data['teacher_status'] ?? 'HADIR'));
        if (! in_array($teacherStatus, ['HADIR', 'DIGANTIKAN', 'TIDAK_HADIR'], true)) {
            $teacherStatus = 'HADIR';
        }

        $substituteName = $teacherStatus === 'DIGANTIKAN'
            ? trim((string) ($data['substitute_teacher_name'] ?? ''))
            : null;

        if ($teacherStatus === 'DIGANTIKAN' && $substituteName === '') {
            throw ValidationException::withMessages([
                'substitute_teacher_name' => ['Nama guru pengganti wajib diisi jika status guru adalah Digantikan.'],
            ]);
        }

        $updates = [
            'teacher_status' => $teacherStatus,
            'substitute_teacher_name' => $substituteName,
            'teacher_notes' => $data['teacher_notes'] ?? $meeting->teacher_notes,
        ];

        if ($teacherStatus === 'TIDAK_HADIR') {
            $updates['status'] = 'TIDAK_TERLAKSANA';
        } elseif ($meeting->status === 'TIDAK_TERLAKSANA') {
            $updates['status'] = 'DRAFT';
        }

        $meeting->update($updates);

        return [
            'id' => $meeting->id,
            'status' => $meeting->status,
            'teacher_status' => $meeting->teacher_status,
            'substitute_teacher_name' => $meeting->substitute_teacher_name,
            'teacher_notes' => $meeting->teacher_notes,
        ];
    }

    /**
     * Reset seluruh absensi siswa pada satu pertemuan menjadi kosong agar guru bisa isi ulang / tarik tap gerbang.
     *
     * @return array<string, mixed>
     */
    public function resetMeetingAttendance(string $subjectCode, int $meetingNumber, ?int $scheduleId = null): array
    {
        return DB::transaction(function () use ($subjectCode, $meetingNumber, $scheduleId): array {
            $meeting = LessonMeeting::query()
                ->when(
                    $scheduleId !== null,
                    fn ($q) => $q->where('schedule_id', $scheduleId),
                    fn ($q) => $q->whereHas('subject', fn ($sq) => $sq->where('subject_code', $subjectCode)),
                )
                ->where('meeting_number', $meetingNumber)
                ->first();

            if (! $meeting) {
                return [
                    'meeting_id' => null,
                    'status' => 'DRAFT',
                    'reset_count' => 0,
                ];
            }

            $deleted = JournalAttendance::query()
                ->where('lesson_meeting_id', $meeting->id)
                ->delete();

            $meeting->update([
                'status' => 'DRAFT',
            ]);

            return [
                'meeting_id' => $meeting->id,
                'status' => 'DRAFT',
                'reset_count' => $deleted,
            ];
        });
    }

    /**
     * Rekap seluruh label siswa lintas jadwal/mapel sesuai hak akses (guru = miliknya, admin = semua).
     *
     * @param  array<int, mixed>  $ssoRoles
     * @return array<string, mixed>
     */
    public function getLabelRecap(?User $user, array $ssoRoles = [], array $filters = []): array
    {
        if (! Schema::hasTable('journal_labels') || ! Schema::hasTable('journal_attendance_labels')) {
            return [
                'data' => [],
                'summary' => [
                    'total_tags' => 0,
                    'labeled_students' => 0,
                    'urgent_tags' => 0,
                    'active_labels' => 0,
                ],
                'label_options' => [],
                'class_options' => [],
                'schedule_options' => [],
            ];
        }

        $scope = $this->resolveScheduleScope($user, $ssoRoles);
        $isTeacherOnly = ($scope['mode'] ?? 'ALL') === 'TEACHER_OWN';

        $search = trim((string) ($filters['search'] ?? ''));
        $severity = trim((string) ($filters['severity'] ?? 'all'));
        $classId = ! empty($filters['class_id']) && $filters['class_id'] !== 'all' ? (int) $filters['class_id'] : null;
        $scheduleId = ! empty($filters['schedule_id']) && $filters['schedule_id'] !== 'all' ? (int) $filters['schedule_id'] : null;
        $labelId = ! empty($filters['label_id']) && $filters['label_id'] !== 'all' ? (int) $filters['label_id'] : null;

        $query = DB::table('journal_attendance_labels as jal')
            ->join('journal_labels as jl', 'jl.id', '=', 'jal.journal_label_id')
            ->join('lesson_meetings as lm', 'lm.id', '=', 'jal.lesson_meeting_id')
            ->join('academic_schedules as s', 's.id', '=', 'jal.schedule_id')
            ->join('subjects as sub', 'sub.id', '=', 's.subject_id')
            ->join('classes as sc', 'sc.id', '=', 's.class_id')
            ->join('people as p', 'p.id', '=', 'jal.person_id')
            ->select([
                'jal.id',
                'jal.person_id',
                'p.full_name as student_name',
                'p.identity_number as nisn',
                'sc.id as class_id',
                'sc.class_name',
                's.id as schedule_id',
                'sub.subject_code',
                'sub.subject_name',
                's.teacher_name',
                'lm.meeting_number',
                'lm.meeting_date',
                'jl.id as label_id',
                'jl.name as label_name',
                'jl.severity',
            ]);

        if ($isTeacherOnly && $user?->id) {
            $query->where('jal.user_id', $user->id);
        }

        $query
            ->when($severity !== '' && $severity !== 'all', fn ($q) => $q->where('jl.severity', $severity))
            ->when($classId !== null, fn ($q) => $q->where('sc.id', $classId))
            ->when($scheduleId !== null, fn ($q) => $q->where('s.id', $scheduleId))
            ->when($labelId !== null, fn ($q) => $q->where('jl.id', $labelId))
            ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search): void {
                $sub->where('p.full_name', 'like', "%{$search}%")
                    ->orWhere('p.identity_number', 'like', "%{$search}%")
                    ->orWhere('jl.name', 'like', "%{$search}%")
                    ->orWhere('sub.subject_name', 'like', "%{$search}%");
            }))
            ->orderByDesc('lm.meeting_date')
            ->orderByDesc('jal.id');

        $rows = $query->limit(500)->get();

        $groupedByStudent = [];
        $urgentTags = 0;
        $uniqueLabelIds = [];

        foreach ($rows as $row) {
            $pid = (int) $row->person_id;
            $uniqueLabelIds[$row->label_id] = true;
            if (in_array($row->severity, ['warning', 'danger'], true)) {
                $urgentTags++;
            }

            if (! isset($groupedByStudent[$pid])) {
                $groupedByStudent[$pid] = [
                    'person_id' => $pid,
                    'student_name' => $row->student_name,
                    'nisn' => $row->nisn ?? '-',
                    'class_name' => $row->class_name ?? '-',
                    'total_tags' => 0,
                    'labels_map' => [],
                    'entries' => [],
                ];
            }

            $groupedByStudent[$pid]['total_tags']++;
            $lblKey = (int) $row->label_id;
            if (! isset($groupedByStudent[$pid]['labels_map'][$lblKey])) {
                $groupedByStudent[$pid]['labels_map'][$lblKey] = [
                    'id' => $lblKey,
                    'name' => $row->label_name,
                    'severity' => $row->severity,
                    'count' => 0,
                ];
            }
            $groupedByStudent[$pid]['labels_map'][$lblKey]['count']++;

            $groupedByStudent[$pid]['entries'][] = [
                'id' => $row->id,
                'schedule_id' => $row->schedule_id,
                'subject_code' => $row->subject_code,
                'subject_name' => $row->subject_name,
                'teacher_name' => $row->teacher_name,
                'meeting_number' => (int) $row->meeting_number,
                'meeting_date' => $row->meeting_date ? Carbon::parse($row->meeting_date)->toDateString() : '-',
                'label_id' => $lblKey,
                'label_name' => $row->label_name,
                'severity' => $row->severity,
            ];
        }

        $data = collect($groupedByStudent)->map(function (array $st): array {
            return [
                'person_id' => $st['person_id'],
                'student_name' => $st['student_name'],
                'nisn' => $st['nisn'],
                'class_name' => $st['class_name'],
                'total_tags' => $st['total_tags'],
                'labels_summary' => array_values($st['labels_map']),
                'entries' => $st['entries'],
            ];
        })->sortByDesc('total_tags')->values()->all();

        $labelOptions = DB::table('journal_labels')
            ->when($isTeacherOnly && $user?->id, fn ($q) => $q->where('user_id', $user->id))
            ->orderBy('name')
            ->get(['id', 'name', 'severity'])
            ->all();

        $classOptions = DB::table('classes')
            ->orderBy('class_name')
            ->get(['id', 'class_name'])
            ->all();

        $scheduleOptions = DB::table('academic_schedules as s')
            ->join('subjects as sub', 'sub.id', '=', 's.subject_id')
            ->join('classes as sc', 'sc.id', '=', 's.class_id')
            ->orderBy('sub.subject_name')
            ->get(['s.id', 'sub.subject_code', 'sub.subject_name', 'sc.class_name'])
            ->all();

        return [
            'data' => $data,
            'summary' => [
                'total_tags' => $rows->count(),
                'labeled_students' => count($data),
                'urgent_tags' => $urgentTags,
                'active_labels' => count($uniqueLabelIds),
            ],
            'label_options' => $labelOptions,
            'class_options' => $classOptions,
            'schedule_options' => $scheduleOptions,
        ];
    }

    /**
     * Hitung tanggal terjadwal tiap pertemuan (1..16) berdasarkan hari mapel di academic_schedules
     * dan anchor pertemuan yang sudah pernah dibuat, sehingga pertemuan ke-2 dst. tidak pernah
     * menimpa tanggal atau menyalin status absensi hari ini.
     *
     * @param  Collection<int, LessonMeeting>|null  $existingMeetings
     */
    private function resolveScheduledMeetingDate(
        AcademicSchedule $schedule,
        int $meetingNumber,
        ?Collection $existingMeetings = null,
    ): Carbon {
        $meetingsByNumber = $existingMeetings
            ?? LessonMeeting::query()
                ->select(['id', 'meeting_number', 'meeting_date'])
                ->where('schedule_id', $schedule->id)
                ->orderBy('meeting_number')
                ->get()
                ->keyBy('meeting_number');

        $exact = $meetingsByNumber->get($meetingNumber);
        if ($exact?->meeting_date !== null) {
            return Carbon::parse($exact->meeting_date)->startOfDay();
        }

        $targetDow = $this->dayNameToCarbonDay((string) $schedule->day_name) ?? now()->dayOfWeek;

        $prev = $meetingsByNumber
            ->filter(fn (LessonMeeting $m): bool => (int) $m->meeting_number < $meetingNumber && $m->meeting_date !== null)
            ->sortByDesc('meeting_number')
            ->first();

        if ($prev !== null) {
            $diff = max(1, $meetingNumber - (int) $prev->meeting_number);
            $anchor = Carbon::parse($prev->meeting_date)->startOfDay();

            return $anchor->next($targetDow)->addWeeks($diff - 1);
        }

        $next = $meetingsByNumber
            ->filter(fn (LessonMeeting $m): bool => (int) $m->meeting_number > $meetingNumber && $m->meeting_date !== null)
            ->sortBy('meeting_number')
            ->first();

        if ($next !== null) {
            $diff = max(1, (int) $next->meeting_number - $meetingNumber);
            $anchor = Carbon::parse($next->meeting_date)->startOfDay();

            return $anchor->previous($targetDow)->subWeeks($diff - 1);
        }

        $today = now()->startOfDay();
        $meetingOneDate = $today->dayOfWeek === $targetDow
            ? $today->copy()
            : $today->copy()->next($targetDow);

        return $meetingOneDate->addWeeks(max(0, $meetingNumber - 1));
    }

    private function dayNameToCarbonDay(string $dayName): ?int
    {
        return match (strtoupper(trim($dayName))) {
            'AHAD', 'MINGGU' => Carbon::SUNDAY,
            'SENIN' => Carbon::MONDAY,
            'SELASA' => Carbon::TUESDAY,
            'RABU' => Carbon::WEDNESDAY,
            'KAMIS' => Carbon::THURSDAY,
            'JUMAT' => Carbon::FRIDAY,
            'SABTU' => Carbon::SATURDAY,
            default => null,
        };
    }
}
