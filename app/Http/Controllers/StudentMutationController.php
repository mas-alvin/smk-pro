<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreStudentMutationRequest;
use App\Http\Resources\StudentMutationResource;
use App\Models\StudentMutation;
use App\Services\StudentMutationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StudentMutationController extends Controller
{
    public function __construct(private readonly StudentMutationService $service) {}

    public function index(): Response
    {
        return Inertia::render('Civitas/Siswa/Mutasi');
    }

    public function records(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $type = $request->string('type', 'all')->toString();
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedRecords($perPage, $type, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => StudentMutationResource::collection($paginator->items())->resolve(),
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
            'alumni_highlights' => $result['alumni_highlights'],
            'active_student_options' => $result['active_student_options'],
            'class_options' => $result['class_options'],
        ]);
    }

    public function show(StudentMutation $mutation): JsonResponse
    {
        $detail = $this->service->getLazyDetail($mutation);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function store(StoreStudentMutationRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated(), $request->user()?->name);

        return response()->json([
            'message' => 'Catatan mutasi siswa berhasil disimpan.',
            'data' => StudentMutationResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ], 201);
    }
}
