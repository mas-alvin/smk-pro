<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAcademicScheduleRequest;
use App\Http\Requests\UpdateAcademicScheduleRequest;
use App\Http\Resources\AcademicScheduleResource;
use App\Models\AcademicSchedule;
use App\Services\AcademicScheduleService;
use App\Services\SystemSettingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AcademicScheduleController extends Controller
{
    public function __construct(
        private readonly AcademicScheduleService $scheduleService,
        private readonly SystemSettingService $settingService,
    ) {}

    /**
     * Tampilkan halaman Matriks Jadwal KBM (shell Inertia).
     */
    public function index(Request $request): Response
    {
        return Inertia::render('Akademik/Jadwal', [
            'selectedClassFilter' => (string) $request->query('kelas', 'all'),
            'weeklyHolidays' => $this->settingService->getWeeklyHolidays(),
            'jpSlotsByCampus' => $this->settingService->getJpSlotsConfig(),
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
            'options' => [
                ...$result['options'],
                'weekly_holidays' => $this->settingService->getWeeklyHolidays(),
                'jp_slots_by_campus' => $this->settingService->getJpSlotsConfig(),
            ],
            'selected_columns' => $result['selected_columns'],
        ]);
    }

    /**
     * Perbarui hari libur mingguan sekolah (misal Jumat -> Ahad).
     */
    public function updateWeeklyHoliday(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'weekly_holidays' => ['present', 'array'],
            'weekly_holidays.*' => ['string', Rule::in(['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'])],
        ]);

        $saved = $this->settingService->setWeeklyHolidays($validated['weekly_holidays']);

        return response()->json([
            'message' => empty($saved)
                ? 'Hari libur mingguan dinonaktifkan (aktif 7 hari).'
                : 'Hari libur mingguan diperbarui menjadi: '.implode(', ', $saved).'.',
            'weekly_holidays' => $saved,
        ]);
    }

    /**
     * Perbarui konfigurasi slot jam pelajaran (JP) & istirahat per kampus (Putra / Putri).
     */
    public function updateJpSlots(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'campus' => ['required', Rule::in(['Putra', 'Putri'])],
            'slots' => ['required', 'array', 'min:1', 'max:15'],
            'slots.*.key' => ['required', 'string', 'max:20'],
            'slots.*.label' => ['required', 'string', 'max:50'],
            'slots.*.start_time' => ['required', 'regex:/^\d{2}:\d{2}$/'],
            'slots.*.end_time' => ['required', 'regex:/^\d{2}:\d{2}$/'],
            'slots.*.type' => ['required', Rule::in(['lesson', 'break'])],
            'slots.*.note' => ['nullable', 'string', 'max:200'],
        ]);

        $config = $this->settingService->setJpSlotsConfig($validated['campus'], $validated['slots']);

        return response()->json([
            'message' => "Pengaturan slot JP & istirahat Kampus {$validated['campus']} berhasil disimpan.",
            'jp_slots_by_campus' => $config,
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
