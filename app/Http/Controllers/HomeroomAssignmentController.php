<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreHomeroomAssignmentRequest;
use App\Http\Resources\HomeroomAssignmentResource;
use App\Models\HomeroomAssignment;
use App\Services\HomeroomAssignmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeroomAssignmentController extends Controller
{
    public function __construct(private readonly HomeroomAssignmentService $service) {}

    public function index(): Response
    {
        return Inertia::render('Civitas/Guru/WaliBk');
    }

    public function records(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedRecords($perPage, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => HomeroomAssignmentResource::collection($paginator->items())->resolve(),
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
            'class_options' => $result['class_options'],
            'academic_year_options' => $result['academic_year_options'],
            'teacher_options' => $result['teacher_options'],
        ]);
    }

    public function show(HomeroomAssignment $homeroomAssignment): JsonResponse
    {
        $detail = $this->service->getLazyDetail($homeroomAssignment);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function store(StoreHomeroomAssignmentRequest $request): JsonResponse
    {
        $result = $this->service->save($request->validated());

        return response()->json([
            'message' => 'Plotting Wali Kelas & Konselor BK berhasil disimpan.',
            'data' => HomeroomAssignmentResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function destroy(HomeroomAssignment $homeroomAssignment): JsonResponse
    {
        $result = $this->service->delete($homeroomAssignment);

        return response()->json([
            'message' => 'Plotting Wali Kelas berhasil dihapus.',
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
