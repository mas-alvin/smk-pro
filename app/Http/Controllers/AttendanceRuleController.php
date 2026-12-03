<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAttendanceRuleRequest;
use App\Models\AttendanceRule;
use App\Services\AttendanceRuleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceRuleController extends Controller
{
    public function __construct(private readonly AttendanceRuleService $service) {}

    public function index(): Response
    {
        return Inertia::render('Presensi/Jadwal');
    }

    public function records(Request $request): JsonResponse
    {
        $result = $this->service->getPaginated($request->only(['per_page', 'search', 'person_type']));
        $paginator = $result['paginator'];

        return response()->json([
            'data' => $paginator->items(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'summary' => $result['summary'],
        ]);
    }

    public function store(StoreAttendanceRuleRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated());

        return response()->json([
            'message' => "Aturan {$result['record']->rule_code} berhasil ditambahkan.",
            'data' => $result['record'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function update(StoreAttendanceRuleRequest $request, AttendanceRule $rule): JsonResponse
    {
        $result = $this->service->update($rule, $request->validated());

        return response()->json([
            'message' => "Aturan {$result['record']->rule_code} berhasil diperbarui.",
            'data' => $result['record'],
            'summary' => $result['summary'],
        ]);
    }

    public function destroy(AttendanceRule $rule): JsonResponse
    {
        $result = $this->service->delete($rule);

        return response()->json([
            'message' => 'Aturan jam presensi dihapus.',
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }

    public function runCron(Request $request, ?AttendanceRule $rule = null): JsonResponse
    {
        $force = $request->boolean('force', true);
        $result = $this->service->runCronJobs($rule, $force);

        return response()->json([
            'message' => sprintf(
                'Cronjob dijalankan (%d aturan): %d piket AUTO, %d cutoff ALPA, %d notifikasi wali.',
                $result['processed_rules'],
                $result['auto_marked'],
                $result['alpha_marked'],
                $result['notifications_queued'],
            ),
            'result' => $result,
            'summary' => $result['summary'],
        ]);
    }
}
