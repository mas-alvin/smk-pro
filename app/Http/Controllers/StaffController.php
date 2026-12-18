<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreStaffRequest;
use App\Http\Requests\UpdateStaffRequest;
use App\Http\Resources\StaffResource;
use App\Models\Person;
use App\Services\StaffService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function __construct(private readonly StaffService $service) {}

    public function index(): Response
    {
        return Inertia::render('Civitas/Staf/Index');
    }

    public function records(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedRecords($perPage, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => StaffResource::collection($paginator->items())->resolve(),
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

    public function show(Request $request, Person $staff): JsonResponse|Response
    {
        if (! $request->expectsJson()) {
            return Inertia::render('Civitas/Staf/Show', [
                'staffId' => (string) $staff->id,
            ]);
        }

        $detail = $this->service->getLazyDetail($staff, $request->boolean('include_base', false));

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function showDetail(Request $request, string $staff): JsonResponse
    {
        $detail = $this->service->getLazyDetail($staff, $request->boolean('include_base', false));

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function showPage(string $id): Response
    {
        return Inertia::render('Civitas/Staf/Show', [
            'staffId' => $id,
        ]);
    }

    public function store(StoreStaffRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated());

        return response()->json([
            'message' => "Staf baru {$result['record']->full_name} berhasil ditambahkan.",
            'data' => StaffResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function update(UpdateStaffRequest $request, Person $staff): JsonResponse
    {
        $result = $this->service->update($staff, $request->validated());

        return response()->json([
            'message' => "Data staf {$result['record']->full_name} berhasil diperbarui.",
            'data' => StaffResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ]);
    }

    public function destroy(Person $staff): JsonResponse
    {
        $result = $this->service->delete($staff);

        return response()->json([
            'message' => "Data staf {$result['deleted_name']} dihapus dari direktori.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
