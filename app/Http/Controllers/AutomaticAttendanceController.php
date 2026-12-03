<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAutomaticAttendanceRuleRequest;
use App\Models\AutomaticAttendanceRule;
use App\Services\AutomaticAttendanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AutomaticAttendanceController extends Controller
{
    public function __construct(private readonly AutomaticAttendanceService $service) {}

    public function index(): Response
    {
        return Inertia::render('Presensi/Otomatis');
    }

    public function records(Request $request): JsonResponse
    {
        $result = $this->service->getPaginated($request->only(['per_page', 'search', 'status']));
        $paginator = $result['paginator'];

        $items = collect($paginator->items())->map(fn (AutomaticAttendanceRule $rule): array => [
            'id' => $rule->id,
            'activity' => $rule->activity,
            'days_json' => $rule->days_json ?? [],
            'start_date' => $rule->start_date?->toDateString(),
            'end_date' => $rule->end_date?->toDateString(),
            'is_forever' => (bool) $rule->is_forever,
            'status_effect' => $rule->status_effect,
            'active' => (bool) $rule->active,
            'participants' => $rule->participants->map(fn ($p): array => [
                'id' => $p->person_id,
                'full_name' => $p->person?->full_name,
                'person_type' => $p->person?->person_type,
            ])->values()->all(),
        ])->all();

        return response()->json([
            'data' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'summary' => $result['summary'],
            'person_options' => $result['person_options'],
        ]);
    }

    public function show(AutomaticAttendanceRule $rule): JsonResponse
    {
        return response()->json([
            'data' => $this->service->getLazyDetail($rule),
        ]);
    }

    public function store(StoreAutomaticAttendanceRuleRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated());
        $rule = $result['record'];

        return response()->json([
            'message' => "Aturan presensi otomatis \"{$rule->activity}\" berhasil dibuat.",
            'data' => [
                'id' => $rule->id,
                'activity' => $rule->activity,
                'days_json' => $rule->days_json ?? [],
                'start_date' => $rule->start_date?->toDateString(),
                'end_date' => $rule->end_date?->toDateString(),
                'is_forever' => (bool) $rule->is_forever,
                'status_effect' => $rule->status_effect,
                'active' => (bool) $rule->active,
                'participants' => $rule->participants->map(fn ($p): array => [
                    'id' => $p->person_id,
                    'full_name' => $p->person?->full_name,
                    'person_type' => $p->person?->person_type,
                ])->values()->all(),
            ],
            'summary' => $result['summary'],
        ], 201);
    }

    public function toggleActive(AutomaticAttendanceRule $rule): JsonResponse
    {
        $result = $this->service->toggleActive($rule);

        return response()->json([
            'message' => 'Status aturan presensi otomatis diperbarui.',
            'data' => ['id' => $result['record']->id, 'active' => (bool) $result['record']->active],
            'summary' => $result['summary'],
        ]);
    }

    public function destroy(AutomaticAttendanceRule $rule): JsonResponse
    {
        $result = $this->service->delete($rule);

        return response()->json([
            'message' => 'Aturan presensi otomatis dihapus.',
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
