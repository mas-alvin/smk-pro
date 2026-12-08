<?php

namespace App\Services;

use App\Models\AcademicCalendarEvent;
use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\SchoolClass;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class AcademicCalendarEventService
{
    /**
     * Terapkan filter kategori, sasaran, dan kata kunci secara terpusat.
     *
     * @return Builder<AcademicCalendarEvent>
     */
    private function buildFilteredQuery(string $eventType, string $scopeType, string $search = ''): Builder
    {
        $normalizedEvent = strtoupper(trim($eventType));
        $normalizedScope = strtoupper(trim($scopeType));
        $trimmedSearch = trim($search);

        $query = AcademicCalendarEvent::query()
            ->select(AcademicCalendarEvent::LIST_COLUMNS)
            ->with(['major:id,code,campus_scope', 'targetClasses:id,class_name'])
            ->orderBy('start_date')
            ->orderBy('id');

        if (in_array($normalizedEvent, ['PKL', 'EXAM', 'HOLIDAY', 'EVENT'], true)) {
            $query->where('event_type', $normalizedEvent);
        }

        if (in_array($normalizedScope, ['ALL', 'JURUSAN', 'TINGKAT', 'ROMBEL'], true)) {
            $query->where('scope_type', $normalizedScope);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('title', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('attendance_impact_label', 'like', '%'.$trimmedSearch.'%');
            });
        }

        return $query;
    }

    /**
     * Ambil daftar agenda kalender terpaginasi untuk Preview Tabel.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, AcademicCalendarEvent>,
     *     summary: array<string, mixed>,
     *     major_options: array<int, array{id: int, code: string, name: string}>,
     *     class_options: array<int, array{id: int, class_code: string, class_name: string}>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $eventType, string $scopeType, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $paginator = $this->buildFilteredQuery($eventType, $scopeType, $search)->paginate($clampedPerPage);

        return [
            'paginator' => $paginator,
            'summary' => $this->getSummary(),
            'major_options' => $this->getMajorOptions(),
            'class_options' => $this->getClassOptions(),
            'selected_columns' => AcademicCalendarEvent::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil agenda yang beririsan dengan bulan tampilan kalender (dibatasi per rentang bulan).
     *
     * @return array{
     *     events: Collection<int, AcademicCalendarEvent>,
     *     summary: array<string, mixed>,
     *     major_options: array<int, array{id: int, code: string, name: string}>,
     *     class_options: array<int, array{id: int, class_code: string, class_name: string}>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getMonthEvents(int $year, int $month, string $eventType, string $scopeType): array
    {
        $monthStart = Carbon::createFromDate($year, max(1, min(12, $month)), 1)->startOfMonth()->subDays(7)->format('Y-m-d');
        $monthEnd = Carbon::createFromDate($year, max(1, min(12, $month)), 1)->endOfMonth()->addDays(7)->format('Y-m-d');

        $events = $this->buildFilteredQuery($eventType, $scopeType)
            ->where('start_date', '<=', $monthEnd)
            ->where('end_date', '>=', $monthStart)
            ->limit(100)
            ->get();

        return [
            'events' => $events,
            'summary' => $this->getSummary(),
            'major_options' => $this->getMajorOptions(),
            'class_options' => $this->getClassOptions(),
            'selected_columns' => AcademicCalendarEvent::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA kolom deskripsi agenda yang belum ada di state klien.
     */
    public function getLazyDetail(AcademicCalendarEvent $event): AcademicCalendarEvent
    {
        return AcademicCalendarEvent::query()
            ->select(AcademicCalendarEvent::LAZY_DETAIL_COLUMNS)
            ->findOrFail($event->id);
    }

    /**
     * Buat agenda kalender beserta relasi rombel spesifik di academic_calendar_event_classes.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: AcademicCalendarEvent, summary: array<string, mixed>}
     */
    public function create(array $data): array
    {
        $yearId = ! empty($data['academic_year_id'])
            ? (int) $data['academic_year_id']
            : (AcademicYear::query()->where('is_active', true)->value('id') ?? AcademicYear::query()->value('id'));

        $created = DB::transaction(function () use ($data, $yearId): AcademicCalendarEvent {
            $event = AcademicCalendarEvent::query()->create([
                'academic_year_id' => $yearId,
                'title' => $data['title'],
                'event_type' => $data['event_type'],
                'scope_type' => $data['scope_type'],
                'major_id' => $data['scope_type'] === 'JURUSAN' ? ($data['major_id'] ?? null) : null,
                'grade_level' => $data['scope_type'] === 'TINGKAT' ? ($data['grade_level'] ?? null) : null,
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'],
                'affects_attendance' => (bool) $data['affects_attendance'],
                'attendance_impact_label' => $data['attendance_impact_label'],
                'custom_min_check_in' => $data['custom_min_check_in'] ?? null,
                'custom_on_time_end' => $data['custom_on_time_end'] ?? null,
                'custom_max_check_in' => $data['custom_max_check_in'] ?? null,
                'custom_min_check_out' => $data['custom_min_check_out'] ?? null,
                'custom_max_check_out' => $data['custom_max_check_out'] ?? null,
                'description' => $data['description'] ?? null,
            ]);

            if ($data['scope_type'] === 'ROMBEL' && ! empty($data['class_ids'])) {
                $event->targetClasses()->sync($data['class_ids']);
            }

            return $event;
        });

        return [
            'record' => AcademicCalendarEvent::query()
                ->select(AcademicCalendarEvent::DETAIL_COLUMNS)
                ->with(['major:id,code,campus_scope', 'targetClasses:id,class_name'])
                ->findOrFail($created->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Perbarui agenda kalender & relasi rombel spesifik secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: AcademicCalendarEvent, summary: array<string, mixed>}
     */
    public function update(AcademicCalendarEvent $event, array $data): array
    {
        $updated = DB::transaction(function () use ($event, $data): AcademicCalendarEvent {
            $event->update([
                'title' => $data['title'],
                'event_type' => $data['event_type'],
                'scope_type' => $data['scope_type'],
                'major_id' => $data['scope_type'] === 'JURUSAN' ? ($data['major_id'] ?? null) : null,
                'grade_level' => $data['scope_type'] === 'TINGKAT' ? ($data['grade_level'] ?? null) : null,
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'],
                'affects_attendance' => (bool) $data['affects_attendance'],
                'attendance_impact_label' => $data['attendance_impact_label'],
                'custom_min_check_in' => $data['custom_min_check_in'] ?? null,
                'custom_on_time_end' => $data['custom_on_time_end'] ?? null,
                'custom_max_check_in' => $data['custom_max_check_in'] ?? null,
                'custom_min_check_out' => $data['custom_min_check_out'] ?? null,
                'custom_max_check_out' => $data['custom_max_check_out'] ?? null,
                'description' => $data['description'] ?? null,
            ]);

            $event->targetClasses()->sync($data['scope_type'] === 'ROMBEL' ? ($data['class_ids'] ?? []) : []);

            return AcademicCalendarEvent::query()
                ->select(AcademicCalendarEvent::DETAIL_COLUMNS)
                ->with(['major:id,code,campus_scope', 'targetClasses:id,class_name'])
                ->findOrFail($event->id);
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hapus agenda kalender beserta pivot rombel terkait.
     *
     * @return array{deleted_id: int, deleted_title: string, summary: array<string, mixed>}
     */
    public function delete(AcademicCalendarEvent $event): array
    {
        $deletedId = $event->id;
        $deletedTitle = $event->title;
        $event->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_title' => $deletedTitle,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getSummary(): array
    {
        $activeYearName = AcademicYear::query()->where('is_active', true)->value('name') ?? '2026/2027';

        $stats = AcademicCalendarEvent::query()
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw("SUM(CASE WHEN event_type = 'PKL' THEN 1 ELSE 0 END) as pkl_count")
            ->selectRaw("SUM(CASE WHEN event_type = 'EXAM' THEN 1 ELSE 0 END) as exam_count")
            ->selectRaw('SUM(CASE WHEN affects_attendance = TRUE THEN 1 ELSE 0 END) as rfid_exception_count')
            ->first();

        return [
            'active_year_name' => $activeYearName,
            'total_count' => (int) ($stats?->total_count ?? 0),
            'pkl_count' => (int) ($stats?->pkl_count ?? 0),
            'exam_count' => (int) ($stats?->exam_count ?? 0),
            'rfid_exception_count' => (int) ($stats?->rfid_exception_count ?? 0),
        ];
    }

    /**
     * @return array<int, array{id: int, code: string, name: string}>
     */
    private function getMajorOptions(): array
    {
        return Major::query()
            ->select(['id', 'code', 'name'])
            ->where('status', 'ACTIVE')
            ->orderBy('code')
            ->get()
            ->map(fn (Major $major): array => [
                'id' => $major->id,
                'code' => $major->code,
                'name' => $major->name,
            ])
            ->all();
    }

    /**
     * @return array<int, array{id: int, class_code: string, class_name: string}>
     */
    private function getClassOptions(): array
    {
        return SchoolClass::query()
            ->select(['id', 'class_code', 'class_name'])
            ->where('status', 'ACTIVE')
            ->orderBy('class_code')
            ->get()
            ->map(fn (SchoolClass $schoolClass): array => [
                'id' => $schoolClass->id,
                'class_code' => $schoolClass->class_code,
                'class_name' => $schoolClass->class_name,
            ])
            ->all();
    }
}
