<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreClassPromotionRequest;
use App\Http\Requests\StoreGraduationBatchRequest;
use App\Http\Resources\ClassPromotionResource;
use App\Http\Resources\GraduationBatchResource;
use App\Http\Resources\PromotionCandidateResource;
use App\Services\PromotionGraduationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PromotionGraduationController extends Controller
{
    public function __construct(private readonly PromotionGraduationService $service) {}

    public function index(): Response
    {
        return Inertia::render('Akademik/KenaikanKelulusan');
    }

    public function candidates(Request $request): JsonResponse
    {
        $tab = $request->string('tab', 'promotion')->toString();
        $perPage = $request->integer('per_page', 10);
        $fromClassId = $request->integer('from_class_id') ?: null;
        $majorId = $request->integer('major_id') ?: null;
        $grade12ClassId = $request->integer('grade12_class_id') ?: null;
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedCandidates(
            $tab,
            $perPage,
            $fromClassId,
            $majorId,
            $grade12ClassId,
            $search,
        );

        $paginator = $result['paginator'];

        return response()->json([
            'data' => PromotionCandidateResource::collection($paginator->items())->resolve(),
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
            'major_options' => $result['major_options'],
            'grade12_ids' => $result['grade12_ids'],
        ]);
    }

    public function history(Request $request): JsonResponse
    {
        $historyType = $request->string('type', 'promotion')->toString();
        $perPage = $request->integer('per_page', 10);
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedHistory($historyType, $perPage, $search);
        $paginator = $result['paginator'];

        $resourceData = $result['history_type'] === 'graduation'
            ? GraduationBatchResource::collection($paginator->items())->resolve()
            : ClassPromotionResource::collection($paginator->items())->resolve();

        return response()->json([
            'data' => $resourceData,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'history_type' => $result['history_type'],
                'selected_columns' => $result['selected_columns'],
            ],
        ]);
    }

    public function showHistoryDetail(Request $request, int $id): JsonResponse
    {
        $type = $request->string('type', 'promotion')->toString();
        $detail = $this->service->getHistoryLazyDetail($type, $id);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function promote(StoreClassPromotionRequest $request): JsonResponse
    {
        $result = $this->service->promoteStudents(
            $request->validated(),
            $request->user()?->name,
        );

        return response()->json([
            'message' => "{$result['promoted_total']} siswa berhasil dipromosikan ke rombel {$result['to_class_name']}.",
            'promoted_total' => $result['promoted_total'],
            'to_class_name' => $result['to_class_name'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function graduate(StoreGraduationBatchRequest $request): JsonResponse
    {
        $result = $this->service->graduateStudents(
            $request->validated(),
            $request->user()?->name,
        );

        return response()->json([
            'message' => "{$result['total_graduated']} siswa ditetapkan Lulus & tercatat pada arsip Alumni.",
            'data' => GraduationBatchResource::make($result['batch'])->resolve(),
            'total_graduated' => $result['total_graduated'],
            'summary' => $result['summary'],
        ], 201);
    }
}
