<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreJournalAttendanceRequest;
use App\Http\Requests\StoreLessonMeetingRequest;
use App\Models\AcademicSchedule;
use App\Models\LessonMeeting;
use App\Services\LessonJournalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LessonJournalController extends Controller
{
    public function __construct(private readonly LessonJournalService $service) {}

    public function index(): Response
    {
        return Inertia::render('Presensi/Mapel');
    }

    public function showSubject(Request $request, string $code): Response
    {
        $scheduleId = $request->filled('schedule_id') ? (int) $request->integer('schedule_id') : null;

        return Inertia::render('Presensi/MapelShow', [
            'code' => $code,
            'scheduleId' => $scheduleId,
        ]);
    }

    public function showMeeting(Request $request, string $code, int $meeting = 1): Response
    {
        $scheduleId = $request->filled('schedule_id') ? (int) $request->integer('schedule_id') : null;

        return Inertia::render('Presensi/MapelMeeting', [
            'code' => $code,
            'meetingNumber' => max(1, min(16, $meeting)),
            'scheduleId' => $scheduleId,
        ]);
    }

    public function schedules(Request $request): JsonResponse
    {
        $result = $this->service->getSchedules($request->only(['per_page', 'search', 'campus', 'major']));
        $paginator = $result['paginator'];

        $items = collect($paginator->items())->map(fn (AcademicSchedule $s): array => [
            'id' => $s->id,
            'subject_code' => $s->subject?->subject_code,
            'subject_name' => $s->subject?->subject_name,
            'major_code' => $s->schoolClass?->major?->code ?? 'Umum',
            'category' => ($s->subject?->subject_type ?? 'MAPEL').' • '.($s->subject?->weekly_hours ?? $s->jp_count ?? 2).' JP',
            'class_name' => $s->schoolClass?->class_name,
            'students_count' => (int) ($s->schoolClass?->students_count ?? 0),
            'teacher_name' => $s->teacher_name,
            'campus_unit' => $s->campus_unit,
            'day_name' => $s->day_name,
            'time_range' => $s->time_range,
            'room_name' => $s->room_name,
            'meetings_count' => (int) ($s->lesson_meetings_count ?? 0),
        ])->all();

        return response()->json([
            'data' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'summary' => $result['summary'],
        ]);
    }

    public function subjectMeetings(Request $request, string $code): JsonResponse
    {
        $result = $this->service->getSubjectMeetings($code, $request->only(['per_page']));
        $paginator = $result['paginator'];

        $items = collect($paginator->items())->map(fn (LessonMeeting $m): array => [
            'id' => $m->id,
            'meeting_uuid' => $m->meeting_uuid,
            'meeting_number' => $m->meeting_number,
            'meeting_date' => $m->meeting_date?->toDateString(),
            'journal_topic' => $m->journal_topic,
            'status' => $m->status,
            'class_name' => $m->schoolClass?->class_name,
            'subject_name' => $m->subject?->subject_name,
            'subject_code' => $m->subject?->subject_code,
            'attendances_count' => (int) ($m->attendances_count ?? 0),
        ])->all();

        $schedules = $result['schedules']->map(fn (AcademicSchedule $s): array => [
            'id' => $s->id,
            'label' => ($s->subject?->subject_name ?? '-').' — '.($s->schoolClass?->class_name ?? '-')." ({$s->day_name} {$s->time_range})",
        ])->values()->all();

        return response()->json([
            'data' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'schedules' => $schedules,
            'summary' => $result['summary'],
        ]);
    }

    public function storeMeeting(StoreLessonMeetingRequest $request): JsonResponse
    {
        $result = $this->service->createMeeting($request->validated());
        $m = $result['record'];

        return response()->json([
            'message' => "Pertemuan ke-{$m->meeting_number} berhasil dibuat.",
            'data' => [
                'id' => $m->id,
                'meeting_number' => $m->meeting_number,
                'meeting_date' => $m->meeting_date?->toDateString(),
                'journal_topic' => $m->journal_topic,
                'status' => $m->status,
                'class_name' => $m->schoolClass?->class_name,
                'subject_name' => $m->subject?->subject_name,
                'subject_code' => $m->subject?->subject_code,
            ],
        ], 201);
    }

    public function meetingDetail(Request $request, string $code, int $meeting): JsonResponse
    {
        $scheduleId = $request->filled('schedule_id') ? (int) $request->integer('schedule_id') : null;
        $detail = $this->service->getMeetingDetail($code, $meeting, $scheduleId);

        return response()->json($detail);
    }

    public function subjectMatrix(Request $request, string $code): JsonResponse
    {
        $scheduleId = $request->filled('schedule_id') ? (int) $request->integer('schedule_id') : null;

        return response()->json($this->service->getSubjectMatrix($code, $scheduleId));
    }

    public function saveMeetingAttendance(StoreJournalAttendanceRequest $request, LessonMeeting $meeting): JsonResponse
    {
        $result = $this->service->saveMeetingAttendance($meeting, $request->validated());

        return response()->json([
            'message' => 'Presensi jurnal pertemuan berhasil disimpan.',
            'status' => $result['status'],
        ]);
    }

    public function saveOrCreateByCode(StoreJournalAttendanceRequest $request, string $code, int $meeting): JsonResponse
    {
        $result = $this->service->saveOrCreateMeetingAttendance($code, $meeting, $request->validated());

        return response()->json([
            'message' => 'Presensi jurnal pertemuan berhasil disimpan.',
            'meeting_id' => $result['meeting_id'],
            'status' => $result['status'],
        ]);
    }
}
