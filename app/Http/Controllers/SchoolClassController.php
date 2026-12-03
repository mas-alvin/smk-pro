<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreSchoolClassRequest;
use App\Http\Requests\UpdateSchoolClassRequest;
use App\Http\Resources\SchoolClassResource;
use App\Models\SchoolClass;
use App\Services\SchoolClassService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SchoolClassController extends Controller
{
    public function __construct(
        private readonly SchoolClassService $schoolClassService,
    ) {}

    /**
     * Tampilkan halaman Manajemen Rombel (shell Inertia).
     */
    public function index(): Response
    {
        return Inertia::render('Akademik/Rombel');
    }

    /**
     * Kembalikan daftar Rombel terpaginasi dengan proyeksi kolom minimal.
     */
    public function records(Request $request): JsonResponse
    {
        $result = $this->schoolClassService->getPaginatedRecords(
            perPage: (int) $request->integer('per_page', 10),
            campusUnit: (string) $request->query('campus_unit', 'ALL'),
            gradeLevel: (string) $request->query('grade_level', 'ALL'),
            search: (string) $request->query('search', ''),
        );

        $paginator = $result['paginator'];

        return response()->json([
            'data' => SchoolClassResource::collection($paginator->items())->resolve($request),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
                'selected_columns' => $result['selected_columns'],
            ],
            'academic_year_options' => $result['academic_year_options'],
            'major_options' => $result['major_options'],
            'summary' => $result['summary'],
        ]);
    }

    /**
     * Kembalikan HANYA kolom catatan rombel yang belum ada di state klien.
     */
    public function show(SchoolClass $schoolClass): JsonResponse
    {
        $delta = $this->schoolClassService->getLazyDetail($schoolClass);

        return response()->json([
            'data' => (new SchoolClassResource($delta))->resolve(),
            'selected_columns' => SchoolClass::LAZY_DETAIL_COLUMNS,
        ]);
    }

    /**
     * Simpan Rombel baru melalui service layer.
     */
    public function store(StoreSchoolClassRequest $request): JsonResponse
    {
        $result = $this->schoolClassService->create($request->validated());

        return response()->json([
            'message' => "Rombel {$result['record']->class_name} berhasil ditambahkan.",
            'data' => (new SchoolClassResource($result['record']))->resolve(),
            'summary' => $result['summary'],
        ], 201);
    }

    /**
     * Perbarui data Rombel melalui service layer.
     */
    public function update(UpdateSchoolClassRequest $request, SchoolClass $schoolClass): JsonResponse
    {
        $result = $this->schoolClassService->update($schoolClass, $request->validated());

        return response()->json([
            'message' => "Rombel {$result['record']->class_name} berhasil diperbarui.",
            'data' => (new SchoolClassResource($result['record']))->resolve(),
            'summary' => $result['summary'],
        ]);
    }

    /**
     * Hapus Rombel melalui service layer.
     */
    public function destroy(SchoolClass $schoolClass): JsonResponse
    {
        $result = $this->schoolClassService->delete($schoolClass);

        return response()->json([
            'message' => "Rombel {$result['deleted_name']} berhasil dihapus.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
