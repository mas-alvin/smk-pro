<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreTeacherRequest;
use App\Http\Requests\UpdateTeacherRequest;
use App\Http\Resources\TeacherResource;
use App\Models\Person;
use App\Services\TeacherService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TeacherController extends Controller
{
    public function __construct(private readonly TeacherService $service) {}

    public function index(): Response
    {
        return Inertia::render('Civitas/Guru/Index');
    }

    public function showPage(string $id): Response
    {
        return Inertia::render('Civitas/Guru/Show', [
            'teacherId' => $id,
        ]);
    }

    public function records(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $unit = $request->string('unit', 'all')->toString();
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedRecords($perPage, $unit, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => TeacherResource::collection($paginator->items())->resolve(),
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

    public function showDetail(Request $request, string $teacher): JsonResponse
    {
        $includeBase = $request->boolean('include_base', false);
        $detail = $this->service->getLazyDetail($teacher, $includeBase);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function store(StoreTeacherRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated());

        return response()->json([
            'message' => "Data guru {$result['record']->full_name} berhasil ditambahkan.",
            'data' => TeacherResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function update(UpdateTeacherRequest $request, Person $teacher): JsonResponse
    {
        $result = $this->service->update($teacher, $request->validated());

        return response()->json([
            'message' => "Data guru {$result['record']->full_name} berhasil diperbarui.",
            'data' => TeacherResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ]);
    }

    public function destroy(Person $teacher): JsonResponse
    {
        $result = $this->service->delete($teacher);

        return response()->json([
            'message' => "Data guru {$result['deleted_name']} dihapus dari direktori guru.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
