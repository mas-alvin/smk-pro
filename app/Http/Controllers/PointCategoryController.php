<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAchievementCategoryRequest;
use App\Http\Requests\StoreViolationCategoryRequest;
use App\Models\AchievementCategory;
use App\Models\ViolationCategory;
use App\Services\PointCategoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PointCategoryController extends Controller
{
    public function __construct(private readonly PointCategoryService $service) {}

    public function achievementIndex(): Response
    {
        return Inertia::render('Kesiswaan/PrestasiKategori');
    }

    public function achievementRecords(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $level = $request->string('level', 'all')->toString();
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedAchievements($perPage, $level, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => collect($paginator->items())->map(fn (AchievementCategory $c): array => [
                'id' => $c->id,
                'name' => $c->name,
                'level' => $c->level,
                'default_points' => $c->default_points,
            ])->all(),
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

    public function showAchievement(AchievementCategory $category): JsonResponse
    {
        $detail = $this->service->getAchievementLazyDetail($category);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function storeAchievement(StoreAchievementCategoryRequest $request): JsonResponse
    {
        $result = $this->service->createAchievement($request->validated());

        return response()->json([
            'message' => "Kategori prestasi {$result['record']->name} (+{$result['record']->default_points} Poin) ditambahkan.",
            'data' => [
                'id' => $result['record']->id,
                'name' => $result['record']->name,
                'level' => $result['record']->level,
                'default_points' => $result['record']->default_points,
            ],
            'summary' => $result['summary'],
        ], 201);
    }

    public function destroyAchievement(AchievementCategory $category): JsonResponse
    {
        $result = $this->service->deleteAchievement($category);

        return response()->json([
            'message' => "Kategori {$result['deleted_name']} berhasil dihapus.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }

    public function violationIndex(): Response
    {
        return Inertia::render('Kesiswaan/PelanggaranKategori');
    }

    public function violationRecords(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $severity = $request->string('severity', 'all')->toString();
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedViolations($perPage, $severity, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => collect($paginator->items())->map(fn (ViolationCategory $c): array => [
                'id' => $c->id,
                'name' => $c->name,
                'severity' => $c->severity,
                'default_points' => $c->default_points,
            ])->all(),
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

    public function showViolation(ViolationCategory $category): JsonResponse
    {
        $detail = $this->service->getViolationLazyDetail($category);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function storeViolation(StoreViolationCategoryRequest $request): JsonResponse
    {
        $result = $this->service->createViolation($request->validated());

        return response()->json([
            'message' => "Kategori pelanggaran {$result['record']->name} (-{$result['record']->default_points} Poin) ditambahkan.",
            'data' => [
                'id' => $result['record']->id,
                'name' => $result['record']->name,
                'severity' => $result['record']->severity,
                'default_points' => $result['record']->default_points,
            ],
            'summary' => $result['summary'],
        ], 201);
    }

    public function destroyViolation(ViolationCategory $category): JsonResponse
    {
        $result = $this->service->deleteViolation($category);

        return response()->json([
            'message' => "Kategori {$result['deleted_name']} berhasil dihapus.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
