<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreManualAttendanceRequest;
use App\Http\Requests\TapGateRequest;
use App\Models\Attendance;
use App\Models\AttendanceDevice;
use App\Models\AttendanceEvent;
use App\Services\GateAttendanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GateAttendanceController extends Controller
{
    public function __construct(private readonly GateAttendanceService $service) {}

    public function monitoring(): Response
    {
        return Inertia::render('Presensi/Monitoring');
    }

    public function siswa(): Response
    {
        return Inertia::render('Presensi/Siswa');
    }

    public function guru(): Response
    {
        return Inertia::render('Presensi/Guru');
    }

    public function rfid(): Response
    {
        return Inertia::render('Presensi/RfidGerbang');
    }

    public function gate(): Response
    {
        return Inertia::render('Presensi/TerminalGate');
    }

    public function timeline(): Response
    {
        return Inertia::render('Presensi/Timeline', [
            'initialData' => $this->service->getTimelineDashboardData(),
        ]);
    }

    public function timelineData(): JsonResponse
    {
        return response()->json($this->service->getTimelineDashboardData());
    }

    public function dailyRecords(Request $request): JsonResponse
    {
        $result = $this->service->getDailyAttendances($request->only([
            'per_page',
            'search',
            'person_type',
            'status',
            'campus',
            'date',
            'date_from',
            'date_to',
        ]));

        $paginator = $result['paginator'];
        $items = collect($paginator->items())->map(fn (Attendance $att): array => [
            'id' => $att->id,
            'attendance_uuid' => $att->attendance_uuid,
            'person_id' => $att->person_id,
            'full_name' => $att->person?->full_name,
            'person_type' => $att->person?->person_type,
            'identity_number' => $att->person?->identity_number,
            'unit_placement' => $att->person?->unit_placement,
            'class_name' => $att->person?->activeClassEnrollment?->schoolClass?->class_name,
            'attendance_date' => $att->attendance_date?->toDateString(),
            'first_check_in_at' => $att->first_check_in_at?->format('H:i:s'),
            'last_check_out_at' => $att->last_check_out_at?->format('H:i:s'),
            'attendance_status' => $att->attendance_status,
            'verification_status' => $att->verification_status,
            'notes' => $att->notes,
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

    public function showDaily(Attendance $attendance): JsonResponse
    {
        return response()->json([
            'data' => $this->service->getLazyDetail($attendance),
        ]);
    }

    public function storeManual(StoreManualAttendanceRequest $request): JsonResponse
    {
        $result = $this->service->upsertManualAttendance($request->validated());
        $att = $result['record'];

        return response()->json([
            'message' => 'Presensi harian berhasil disimpan.',
            'data' => [
                'id' => $att->id,
                'attendance_uuid' => $att->attendance_uuid,
                'person_id' => $att->person_id,
                'full_name' => $att->person?->full_name,
                'person_type' => $att->person?->person_type,
                'identity_number' => $att->person?->identity_number,
                'unit_placement' => $att->person?->unit_placement,
                'class_name' => $att->person?->activeClassEnrollment?->schoolClass?->class_name,
                'attendance_date' => $att->attendance_date?->toDateString(),
                'first_check_in_at' => $att->first_check_in_at?->format('H:i:s'),
                'last_check_out_at' => $att->last_check_out_at?->format('H:i:s'),
                'attendance_status' => $att->attendance_status,
                'verification_status' => $att->verification_status,
            ],
            'summary' => $result['summary'],
        ], 201);
    }

    public function gateRecords(Request $request): JsonResponse
    {
        $result = $this->service->getGateEventsAndDevices($request->only(['per_page', 'search', 'person_type']));
        $paginator = $result['paginator'];

        $items = collect($paginator->items())->map(fn (AttendanceEvent $ev): array => [
            'id' => $ev->id,
            'event_uuid' => $ev->event_uuid,
            'person_id' => $ev->person_id,
            'full_name' => $ev->person?->full_name,
            'person_type' => $ev->person?->person_type,
            'unit_placement' => $ev->person?->unit_placement,
            'device_name' => $ev->device?->device_name ?? 'Gerbang Utama',
            'event_type' => $ev->event_type,
            'event_time' => $ev->event_time?->format('Y-m-d H:i:s'),
            'source' => $ev->source,
            'validation_status' => $ev->validation_status,
            'reject_reason' => $ev->reject_reason,
        ])->all();

        return response()->json([
            'data' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'devices' => $result['devices'],
            'summary' => $result['summary'],
        ]);
    }

    public function tap(TapGateRequest $request): JsonResponse
    {
        $result = $this->service->processGateTap($request->validated());

        if (! $result['ok']) {
            return response()->json([
                'message' => $result['message'],
            ], 422);
        }

        $attendance = $result['attendance'] ?? null;

        return response()->json([
            'message' => $result['message'],
            'event' => $result['event'],
            'attendance' => $attendance ? [
                'attendance_status' => $attendance->attendance_status,
                'first_check_in_at' => $attendance->first_check_in_at?->format('H:i:s'),
                'last_check_out_at' => $attendance->last_check_out_at?->format('H:i:s'),
            ] : null,
        ], 201);
    }

    public function toggleDevice(AttendanceDevice $device): JsonResponse
    {
        $result = $this->service->toggleDeviceStatus($device);

        return response()->json([
            'message' => 'Status perangkat gerbang diperbarui.',
            'device' => $result['device'],
        ]);
    }
}
