<?php

namespace App\Services;

use App\Models\NotificationLog;
use Illuminate\Support\Facades\DB;

class NotificationLogService
{
    /**
     * @return array<string, mixed>
     */
    public function getPaginated(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $status = (string) ($filters['status'] ?? 'all');
        $messageType = (string) ($filters['message_type'] ?? 'all');

        $query = NotificationLog::query()
            ->select([
                'id',
                'person_id',
                'recipient_phone',
                'channel',
                'message_type',
                'status',
                'sent_at',
            ])
            ->with(['person:id,full_name,unit_placement'])
            ->when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->when($messageType !== 'all', fn ($q) => $q->where('message_type', $messageType))
            ->when($search !== '', fn ($q) => $q->where('recipient_phone', 'like', "%{$search}%")->orWhereHas('person', fn ($pq) => $pq->where('full_name', 'like', "%{$search}%")))
            ->orderByDesc('id');

        $paginator = $query->paginate($perPage);

        return [
            'paginator' => $paginator,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        return [
            'total_logs' => NotificationLog::query()->count(),
            'sent_count' => NotificationLog::query()->where('status', 'SENT')->count(),
            'failed_count' => NotificationLog::query()->where('status', 'FAILED')->count(),
            'queued_count' => NotificationLog::query()->where('status', 'QUEUED')->count(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getLazyDetail(NotificationLog $log): array
    {
        return [
            'id' => $log->id,
            'payload_summary' => $log->payload_summary,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function resend(NotificationLog $log): array
    {
        $updated = DB::transaction(function () use ($log): NotificationLog {
            $log->update([
                'status' => 'SENT',
                'sent_at' => now(),
            ]);

            return $log->fresh(['person:id,full_name,unit_placement']);
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }
}
