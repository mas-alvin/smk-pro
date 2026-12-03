<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePermissionTypeRequest;
use App\Http\Resources\PermissionTypeResource;
use App\Models\PermissionType;
use App\Services\PermissionTypeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PermissionTypeController extends Controller
{
    public function __construct(private readonly PermissionTypeService $service) {}

    public function index(): Response
    {
        return Inertia::render('Kesiswaan/PerizinanJenis');
    }

    public function records(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $status = $request->string('status', 'all')->toString();
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedRecords($perPage, $status, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => PermissionTypeResource::collection($paginator->items())->resolve(),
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

    public function show(PermissionType $permissionType): JsonResponse
    {
        $detail = $this->service->getLazyDetail($permissionType);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function store(StorePermissionTypeRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated());

        return response()->json([
            'message' => "Jenis perizinan {$result['record']->name} berhasil ditambahkan.",
            'data' => PermissionTypeResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function toggleActive(PermissionType $permissionType): JsonResponse
    {
        $result = $this->service->toggleActive($permissionType);

        return response()->json([
            'message' => "Status jenis izin {$result['record']->name} diperbarui.",
            'data' => PermissionTypeResource::make($result['record'])->resolve(),
            'summary' => $result['summary'],
        ]);
    }

    public function destroy(PermissionType $permissionType): JsonResponse
    {
        $result = $this->service->delete($permissionType);

        return response()->json([
            'message' => "Jenis perizinan {$result['deleted_name']} berhasil dihapus.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
