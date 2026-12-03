<?php

namespace App\Http\Controllers;

use App\Models\NotificationLog;
use App\Services\NotificationLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationLogController extends Controller
{
    public function __construct(private readonly NotificationLogService $service) {}

    public function index(): Response
    {
        return Inertia::render('Presensi/NotifikasiWali');
    }

    public function records(Request $request): JsonResponse
    {
        $result = $this->service->getPaginated($request->only(['per_page', 'search', 'status', 'message_type']));
        $paginator = $result['paginator'];

        $items = collect($paginator->items())->map(fn (NotificationLog $log): array => [
            'id' => $log->id,
            'person_id' => $log->person_id,
            'student_name' => $log->person?->full_name,
            'unit_placement' => $log->person?->unit_placement,
            'recipient_phone' => $log->recipient_phone,
            'channel' => $log->channel,
            'message_type' => $log->message_type,
            'status' => $log->status,
            'sent_at' => $log->sent_at?->format('Y-m-d H:i:s'),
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
        ]);
    }

    public function show(NotificationLog $log): JsonResponse
    {
        return response()->json([
            'data' => $this->service->getLazyDetail($log),
        ]);
    }

    public function resend(NotificationLog $log): JsonResponse
    {
        $result = $this->service->resend($log);

        return response()->json([
            'message' => 'Notifikasi berhasil dikirim ulang.',
            'data' => [
                'id' => $result['record']->id,
                'status' => $result['record']->status,
                'sent_at' => $result['record']->sent_at?->format('Y-m-d H:i:s'),
            ],
            'summary' => $result['summary'],
        ]);
    }
}
