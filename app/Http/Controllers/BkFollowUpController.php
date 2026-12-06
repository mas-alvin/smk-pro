<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBkFollowUpRequest;
use App\Models\BkFollowUp;
use App\Services\BkFollowUpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BkFollowUpController extends Controller
{
    public function __construct(private readonly BkFollowUpService $service) {}

    public function index(): Response
    {
        return Inertia::render('Presensi/RekapBk');
    }

    public function studentRecap(): Response
    {
        return Inertia::render('Presensi/RekapSiswa');
    }

    public function teacherRecap(): Response
    {
        return Inertia::render('Presensi/RekapGuru');
    }

    public function records(Request $request): JsonResponse
    {
        $result = $this->service->getPaginated($request->only([
            'per_page',
            'page',
            'search',
            'risk_level',
            'follow_up_status',
            'class_id',
            'campus',
            'date_from',
            'date_to',
        ]));

        return response()->json([
            'data' => $result['items'],
            'meta' => $result['meta'],
            'summary' => $result['summary'],
            'student_options' => $result['student_options'],
            'class_options' => $result['class_options'],
        ]);
    }

    public function studentRecapRecords(Request $request): JsonResponse
    {
        $result = $this->service->getStudentAttendanceRecap($request->only([
            'per_page',
            'search',
            'class_id',
            'campus',
            'date_from',
            'date_to',
        ]));

        return response()->json([
            'data' => $result['items'],
            'meta' => $result['meta'],
            'summary' => $result['summary'],
            'class_options' => $result['class_options'],
        ]);
    }

    public function teacherRecapRecords(Request $request): JsonResponse
    {
        $result = $this->service->getTeacherAttendanceRecap($request->only([
            'per_page',
            'search',
            'class_id',
            'campus',
            'date_from',
            'date_to',
        ]));

        return response()->json([
            'data' => $result['items'],
            'meta' => $result['meta'],
            'summary' => $result['summary'],
            'class_options' => $result['class_options'],
        ]);
    }

    public function show(BkFollowUp $followUp): JsonResponse
    {
        return response()->json([
            'data' => $this->service->getLazyDetail($followUp),
        ]);
    }

    public function store(StoreBkFollowUpRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated());
        $row = $result['record'];

        return response()->json([
            'message' => 'Tindak lanjut Guru BK berhasil dicatat.',
            'data' => [
                'id' => $row->id,
                'follow_up_uuid' => $row->follow_up_uuid,
                'student_person_id' => $row->student_person_id,
                'student_name' => $row->student?->full_name,
                'unit_placement' => $row->student?->unit_placement,
                'class_name' => $row->schoolClass?->class_name,
                'counselor_name' => $row->counselor?->full_name,
                'risk_level' => $row->risk_level,
                'action_type' => $row->action_type,
                'alpha_count' => (int) $row->alpha_count,
                'consecutive_alpha' => (int) $row->consecutive_alpha,
                'late_count' => (int) $row->late_count,
                'followed_up_at' => $row->followed_up_at?->format('Y-m-d H:i'),
            ],
            'summary' => $result['summary'],
        ], 201);
    }

    public function destroy(BkFollowUp $followUp): JsonResponse
    {
        $result = $this->service->delete($followUp);

        return response()->json([
            'message' => 'Catatan tindak lanjut BK dihapus.',
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
