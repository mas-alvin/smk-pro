<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDormitoryRequest;
use App\Http\Resources\DormitoryResource;
use App\Models\Dormitory;
use App\Services\DormitoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DormitoryController extends Controller
{
    public function __construct(private readonly DormitoryService $service) {}

    public function index(): Response
    {
        return Inertia::render('Kesiswaan/Asrama');
    }

    public function records(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $campus = $request->string('campus', 'all')->toString();
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedRecords($perPage, $campus, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => DormitoryResource::collection($paginator->items())->resolve(),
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
        ]);
    }

    public function show(Dormitory $dormitory): JsonResponse
    {
        $detail = $this->service->getLazyDetail($dormitory);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function store(StoreDormitoryRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated());

        return response()->json([
            'message' => "Kamar {$result['record']->room_name} berhasil ditambahkan.",
            'data' => DormitoryResource::make($result['record'])->resolve(),
            'summary' => $result['summary'],
        ], 201);
    }

    public function destroy(Dormitory $dormitory): JsonResponse
    {
        $result = $this->service->delete($dormitory);

        return response()->json([
            'message' => "Kamar {$result['deleted_name']} berhasil dihapus.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
