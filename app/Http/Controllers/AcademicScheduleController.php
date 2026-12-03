<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAcademicScheduleRequest;
use App\Http\Requests\UpdateAcademicScheduleRequest;
use App\Http\Resources\AcademicScheduleResource;
use App\Models\AcademicSchedule;
use App\Services\AcademicScheduleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AcademicScheduleController extends Controller
{
    public function __construct(
        private readonly AcademicScheduleService $scheduleService,
    ) {}

    /**
     * Tampilkan halaman Matriks Jadwal KBM (shell Inertia).
     */
    public function index(Request $request): Response
    {
        return Inertia::render('Akademik/Jadwal', [
            'selectedClassFilter' => (string) $request->query('kelas', 'all'),
        ]);
    }

    /**
     * Kembalikan seluruh slot jadwal 1 rombel untuk Matriks & Fokus 1 Hari.
     */
    public function matrix(Request $request): JsonResponse
    {
        $classId = $request->filled('class_id') ? (int) $request->integer('class_id') : null;
        $yearId = $request->filled('academic_year_id') ? (int) $request->integer('academic_year_id') : null;

        $result = $this->scheduleService->getMatrixData($classId, $yearId);

        return response()->json([
            'data' => AcademicScheduleResource::collection($result['slots'])->resolve($request),
            'options' => $result['options'],
            'selected_columns' => $result['selected_columns'],
        ]);
    }

    /**
     * Kembalikan daftar jadwal terpaginasi untuk Tab Tabel Rinci.
     */
    public function records(Request $request): JsonResponse
    {
        $classId = $request->filled('class_id') ? (int) $request->integer('class_id') : null;
        $yearId = $request->filled('academic_year_id') ? (int) $request->integer('academic_year_id') : null;

        $result = $this->scheduleService->getPaginatedRecords(
            perPage: (int) $request->integer('per_page', 10),
            classId: $classId,
            academicYearId: $yearId,
            search: (string) $request->query('search', ''),
        );

        $paginator = $result['paginator'];

        return response()->json([
            'data' => AcademicScheduleResource::collection($paginator->items())->resolve($request),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
                'selected_columns' => $result['selected_columns'],
            ],
        ]);
    }

    /**
     * Kembalikan HANYA kolom catatan slot jadwal yang belum ada di state klien.
     */
    public function show(AcademicSchedule $schedule): JsonResponse
    {
        $delta = $this->scheduleService->getLazyDetail($schedule);

        return response()->json([
            'data' => (new AcademicScheduleResource($delta))->resolve(),
            'selected_columns' => AcademicSchedule::LAZY_DETAIL_COLUMNS,
        ]);
    }

    /**
     * Alokasikan slot jadwal baru melalui service layer.
     */
    public function store(StoreAcademicScheduleRequest $request): JsonResponse
    {
        $created = $this->scheduleService->create($request->validated());

        return response()->json([
            'message' => "Slot jadwal {$created->day_name} {$created->jp_slot} berhasil dialokasikan.",
            'data' => (new AcademicScheduleResource($created))->resolve(),
        ], 201);
    }

    /**
     * Perbarui slot jadwal melalui service layer.
     */
    public function update(UpdateAcademicScheduleRequest $request, AcademicSchedule $schedule): JsonResponse
    {
        $updated = $this->scheduleService->update($schedule, $request->validated());

        return response()->json([
            'message' => "Slot jadwal {$updated->day_name} {$updated->jp_slot} berhasil diperbarui.",
            'data' => (new AcademicScheduleResource($updated))->resolve(),
        ]);
    }

    /**
     * Hapus slot jadwal melalui service layer.
     */
    public function destroy(AcademicSchedule $schedule): JsonResponse
    {
        $result = $this->scheduleService->delete($schedule);

        return response()->json([
            'message' => 'Slot jadwal berhasil dihapus.',
            'deleted_id' => $result['deleted_id'],
        ]);
    }
}
