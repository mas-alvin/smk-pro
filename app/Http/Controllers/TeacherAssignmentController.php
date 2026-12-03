<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreTeacherUnitAssignmentRequest;
use App\Http\Resources\TeacherUnitAssignmentResource;
use App\Models\TeacherUnitAssignment;
use App\Services\TeacherAssignmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TeacherAssignmentController extends Controller
{
    public function __construct(private readonly TeacherAssignmentService $service) {}

    public function index(): Response
    {
        return Inertia::render('Civitas/Guru/Penugasan');
    }

    public function records(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedRecords($perPage, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => TeacherUnitAssignmentResource::collection($paginator->items())->resolve(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'selected_columns' => $result['selected_columns'],
            ],
            'summary' => $result['summary'],
            'teacher_options' => $result['teacher_options'],
        ]);
    }

    public function show(TeacherUnitAssignment $assignment): JsonResponse
    {
        $detail = $this->service->getLazyDetail($assignment);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function prefill(Request $request): JsonResponse
    {
        $personId = $request->integer('person_id');

        return response()->json([
            'data' => $this->service->getSchedulePrefill($personId),
        ]);
    }

    public function store(StoreTeacherUnitAssignmentRequest $request): JsonResponse
    {
        $result = $this->service->save($request->validated());

        return response()->json([
            'message' => 'Penugasan unit & lokasi guru berhasil disimpan.',
            'data' => TeacherUnitAssignmentResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ], 201);
    }
}
