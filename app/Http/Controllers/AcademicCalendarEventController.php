<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAcademicCalendarEventRequest;
use App\Http\Requests\UpdateAcademicCalendarEventRequest;
use App\Http\Resources\AcademicCalendarEventResource;
use App\Models\AcademicCalendarEvent;
use App\Services\AcademicCalendarEventService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AcademicCalendarEventController extends Controller
{
    public function __construct(
        private readonly AcademicCalendarEventService $calendarService,
    ) {}

    /**
     * Tampilkan halaman Kalender Akademik (shell Inertia).
     */
    public function index(): Response
    {
        return Inertia::render('Akademik/Kalender', [
            'serverToday' => now()->toDateString(),
        ]);
    }

    /**
     * Kembalikan agenda kalender terpaginasi untuk Preview Tabel.
     */
    public function records(Request $request): JsonResponse
    {
        $result = $this->calendarService->getPaginatedRecords(
            perPage: (int) $request->integer('per_page', 10),
            eventType: (string) $request->query('event_type', 'ALL'),
            scopeType: (string) $request->query('scope_type', 'ALL'),
            search: (string) $request->query('search', ''),
        );

        $paginator = $result['paginator'];

        return response()->json([
            'data' => AcademicCalendarEventResource::collection($paginator->items())->resolve($request),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
                'selected_columns' => $result['selected_columns'],
            ],
            'major_options' => $result['major_options'],
            'class_options' => $result['class_options'],
            'summary' => $result['summary'],
        ]);
    }

    /**
     * Kembalikan daftar agenda beririsan dengan bulan tampilan kalender.
     */
    public function month(Request $request): JsonResponse
    {
        $result = $this->calendarService->getMonthEvents(
            year: (int) $request->integer('year', now()->year),
            month: (int) $request->integer('month', now()->month),
            eventType: (string) $request->query('event_type', 'ALL'),
            scopeType: (string) $request->query('scope_type', 'ALL'),
        );

        return response()->json([
            'data' => AcademicCalendarEventResource::collection($result['events'])->resolve($request),
            'selected_columns' => $result['selected_columns'],
            'major_options' => $result['major_options'],
            'class_options' => $result['class_options'],
            'summary' => $result['summary'],
        ]);
    }

    /**
     * Kembalikan HANYA kolom deskripsi agenda yang belum ada di state klien.
     */
    public function show(AcademicCalendarEvent $calendarEvent): JsonResponse
    {
        $delta = $this->calendarService->getLazyDetail($calendarEvent);

        return response()->json([
            'data' => (new AcademicCalendarEventResource($delta))->resolve(),
            'selected_columns' => AcademicCalendarEvent::LAZY_DETAIL_COLUMNS,
        ]);
    }

    /**
     * Simpan agenda kalender baru melalui service layer.
     */
    public function store(StoreAcademicCalendarEventRequest $request): JsonResponse
    {
        $result = $this->calendarService->create($request->validated());

        return response()->json([
            'message' => "Agenda {$result['record']->title} berhasil ditambahkan.",
            'data' => (new AcademicCalendarEventResource($result['record']))->resolve(),
            'summary' => $result['summary'],
        ], 201);
    }

    /**
     * Perbarui agenda kalender melalui service layer.
     */
    public function update(UpdateAcademicCalendarEventRequest $request, AcademicCalendarEvent $calendarEvent): JsonResponse
    {
        $result = $this->calendarService->update($calendarEvent, $request->validated());

        return response()->json([
            'message' => "Agenda {$result['record']->title} berhasil diperbarui.",
            'data' => (new AcademicCalendarEventResource($result['record']))->resolve(),
            'summary' => $result['summary'],
        ]);
    }

    /**
     * Hapus agenda kalender melalui service layer.
     */
    public function destroy(AcademicCalendarEvent $calendarEvent): JsonResponse
    {
        $result = $this->calendarService->delete($calendarEvent);

        return response()->json([
            'message' => "Agenda {$result['deleted_title']} berhasil dihapus.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
