<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\AchievementCategory;
use App\Models\Person;
use App\Models\Semester;
use App\Models\StudentPoint;
use App\Models\StudentPointTransaction;
use App\Models\ViolationCategory;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StudentPointService
{
    /**
     * Ambil daftar transaksi poin (PRESTASI atau PELANGGARAN) terpaginasi.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, StudentPointTransaction>,
     *     summary: array<string, int>,
     *     category_options: array<int, array<string, mixed>>,
     *     student_options: array<int, array<string, mixed>>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedTransactions(
        string $kind,
        int $perPage,
        string $campus,
        string $statusOrSeverity,
        string $search,
    ): array {
        $clampedPerPage = max(10, min(200, $perPage));
        $normalizedKind = $kind === 'PRESTASI' ? 'PRESTASI' : 'PELANGGARAN';
        $trimmedCampus = trim($campus);
        $trimmedFilter = trim($statusOrSeverity);
        $trimmedSearch = trim($search);

        $query = StudentPointTransaction::query()
            ->select(StudentPointTransaction::LIST_COLUMNS)
            ->where('kind', $normalizedKind)
            ->with([
                'person:id,full_name,unit_placement',
                'schoolClass:id,class_name',
                $normalizedKind === 'PRESTASI' ? 'achievementCategory:id,name' : 'violationCategory:id,name,severity',
            ])
            ->orderByDesc('recorded_at')
            ->orderByDesc('id');

        if (in_array($trimmedCampus, ['Putra', 'Putri'], true)) {
            $query->whereHas('person', fn ($q) => $q->where('unit_placement', $trimmedCampus));
        }

        if ($trimmedFilter !== '' && $trimmedFilter !== 'all') {
            if (in_array($trimmedFilter, ['Ringan', 'Sedang', 'Berat'], true)) {
                $query->whereHas('violationCategory', fn ($q) => $q->where('severity', $trimmedFilter));
            } else {
                $query->where('status', $trimmedFilter);
            }
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('title', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('handler_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhereHas('person', fn ($q) => $q->where('full_name', 'like', '%'.$trimmedSearch.'%'));
            });
        }

        $categoryOptions = $normalizedKind === 'PRESTASI'
            ? AchievementCategory::query()
                ->select(['id', 'name', 'level', 'default_points'])
                ->orderByDesc('default_points')
                ->get()
                ->map(fn (AchievementCategory $c): array => [
                    'id' => $c->id,
                    'name' => $c->name,
                    'level' => $c->level,
                    'default_points' => $c->default_points,
                ])
                ->all()
            : ViolationCategory::query()
                ->select(['id', 'name', 'severity', 'default_points', 'default_sanction'])
                ->orderByDesc('default_points')
                ->get()
                ->map(fn (ViolationCategory $c): array => [
                    'id' => $c->id,
                    'name' => $c->name,
                    'severity' => $c->severity,
                    'default_points' => $c->default_points,
                    'default_sanction' => $c->default_sanction,
                ])
                ->all();

        $studentOptions = Person::query()
            ->select(['id', 'full_name', 'identity_number', 'unit_placement'])
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->with([
                'activeClassEnrollment:id,person_id,class_id',
                'activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->orderBy('full_name')
            ->get()
            ->map(fn (Person $p): array => [
                'id' => $p->id,
                'full_name' => $p->full_name,
                'identity_number' => $p->identity_number,
                'unit_placement' => $p->unit_placement,
                'class_name' => $p->activeClassEnrollment?->schoolClass?->class_name ?? '-',
            ])
            ->all();

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary($normalizedKind),
            'category_options' => $categoryOptions,
            'student_options' => $studentOptions,
            'selected_columns' => StudentPointTransaction::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA detail sanksi/pembinaan secara lazy.
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(StudentPointTransaction $transaction): array
    {
        $loaded = StudentPointTransaction::query()
            ->select(StudentPointTransaction::LAZY_DETAIL_COLUMNS)
            ->findOrFail($transaction->id);

        return [
            'id' => $loaded->id,
            'sanction' => $loaded->sanction ?? '-',
            'selected_columns' => StudentPointTransaction::LAZY_DETAIL_COLUMNS,
        ];
    }

    /**
     * Catat transaksi poin dan perbarui header saldo student_points secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: StudentPointTransaction, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function create(array $data, ?string $actorName = null): array
    {
        $kind = $data['kind'];
        $isPositive = $kind === 'PRESTASI';

        $created = DB::transaction(function () use ($data, $kind, $isPositive, $actorName): StudentPointTransaction {
            $student = Person::query()
                ->where('person_type', 'STUDENT')
                ->where('status', 'ACTIVE')
                ->with(['activeClassEnrollment:id,person_id,class_id,academic_year_id'])
                ->findOrFail((int) $data['person_id']);

            $yearId = $student->activeClassEnrollment?->academic_year_id
                ?? AcademicYear::query()->where('is_active', true)->value('id')
                ?? AcademicYear::query()->firstOrFail()->id;

            $semester = Semester::query()->where('academic_year_id', $yearId)->where('is_active', true)->first()
                ?? Semester::query()->firstOrCreate(
                    ['academic_year_id' => $yearId, 'name' => 'GANJIL'],
                    ['start_date' => '2026-07-13', 'end_date' => '2026-12-19', 'is_active' => true],
                );

            $header = StudentPoint::query()->firstOrCreate(
                [
                    'person_id' => $student->id,
                    'academic_year_id' => $yearId,
                    'semester_id' => $semester->id,
                ],
                [
                    'achievement_points' => 0,
                    'violation_points' => 0,
                    'net_points' => 0,
                ],
            );

            $categoryId = ! empty($data['category_id']) ? (int) $data['category_id'] : null;
            if ($categoryId) {
                $exists = $isPositive
                    ? AchievementCategory::query()->where('id', $categoryId)->exists()
                    : ViolationCategory::query()->where('id', $categoryId)->exists();
                if (! $exists) {
                    throw ValidationException::withMessages(['category_id' => 'Kategori poin tidak ditemukan.']);
                }
            }

            $points = (int) $data['points'];
            $tx = StudentPointTransaction::query()->create([
                'student_point_id' => $header->id,
                'person_id' => $student->id,
                'class_id' => $student->activeClassEnrollment?->class_id,
                'academic_year_id' => $yearId,
                'semester_id' => $semester->id,
                'is_positive' => $isPositive,
                'kind' => $kind,
                'achievement_category_id' => $isPositive ? $categoryId : null,
                'violation_category_id' => ! $isPositive ? $categoryId : null,
                'title' => trim((string) $data['title']),
                'points' => $points,
                'handler_name' => ($data['handler_name'] ?? null) ?: ($actorName ?: ($isPositive ? 'Waka Kesiswaan' : 'Guru BK & Kesiswaan')),
                'sanction' => $isPositive ? '-' : (($data['sanction'] ?? null) ?: 'Pembinaan wali kelas & BK'),
                'status' => $isPositive ? 'Terverifikasi' : 'Menunggu BK',
                'recorded_at' => $data['recorded_at'] ?? now()->toDateString(),
            ]);

            if ($isPositive) {
                $header->achievement_points += $points;
                $header->net_points = $header->achievement_points - $header->violation_points;
                $header->save();
            }

            return $tx;
        });

        return [
            'record' => $this->loadProjected($created->id, $kind),
            'detail' => $this->getLazyDetail($created),
            'summary' => $this->getSummary($kind),
        ];
    }

    /**
     * Ubah status pembinaan pelanggaran secara atomik.
     *
     * @return array{record: StudentPointTransaction, summary: array<string, int>}
     */
    public function toggleStatus(StudentPointTransaction $transaction): array
    {
        $nextStatus = $transaction->status === 'Selesai Dibina' ? 'Dalam Pembinaan' : 'Selesai Dibina';
        $transaction->update(['status' => $nextStatus]);

        return [
            'record' => $this->loadProjected($transaction->id, $transaction->kind),
            'summary' => $this->getSummary($transaction->kind),
        ];
    }

    /**
     * Setujui atau tolak catatan pelanggaran oleh Guru BK.
     *
     * @return array{record: StudentPointTransaction, summary: array<string, int>}
     */
    public function decideViolation(
        StudentPointTransaction $transaction,
        string $decision,
        ?string $notes = null,
        ?string $actorName = null,
    ): array {
        if ($transaction->is_positive) {
            throw ValidationException::withMessages([
                'decision' => 'Hanya catatan pelanggaran yang memerlukan persetujuan BK.',
            ]);
        }

        $approvedStatuses = ['Disetujui BK', 'Dalam Pembinaan', 'Selesai Dibina', 'Terverifikasi'];

        DB::transaction(function () use ($transaction, $decision, $notes, $actorName, $approvedStatuses): void {
            $wasApproved = in_array($transaction->status, $approvedStatuses, true);
            $header = StudentPoint::query()->find($transaction->student_point_id);

            if ($decision === 'APPROVE') {
                if ($header && ! $wasApproved) {
                    $header->violation_points += $transaction->points;
                    $header->net_points = $header->achievement_points - $header->violation_points;
                    $header->save();
                }

                $transaction->update([
                    'status' => 'Disetujui BK',
                    'handler_name' => $actorName ?: $transaction->handler_name,
                    'sanction' => $notes ? trim($notes) : $transaction->sanction,
                ]);
            } else {
                if ($header && $wasApproved) {
                    $header->violation_points = max(0, $header->violation_points - $transaction->points);
                    $header->net_points = $header->achievement_points - $header->violation_points;
                    $header->save();
                }

                $transaction->update([
                    'status' => 'Ditolak BK',
                    'handler_name' => $actorName ?: $transaction->handler_name,
                    'sanction' => $notes ? "Ditolak BK: {$notes}" : $transaction->sanction,
                ]);
            }
        });

        return [
            'record' => $this->loadProjected($transaction->id, $transaction->kind),
            'summary' => $this->getSummary($transaction->kind),
        ];
    }

    /**
     * Hapus transaksi poin dan perbarui header saldo student_points secara atomik.
     *
     * @return array{deleted_id: int, summary: array<string, int>}
     */
    public function delete(StudentPointTransaction $transaction): array
    {
        $kind = $transaction->kind;
        $deletedId = $transaction->id;
        $approvedStatuses = ['Disetujui BK', 'Dalam Pembinaan', 'Selesai Dibina', 'Terverifikasi'];

        DB::transaction(function () use ($transaction, $approvedStatuses): void {
            $header = StudentPoint::query()->find($transaction->student_point_id);
            if ($header) {
                if ($transaction->is_positive) {
                    $header->achievement_points = max(0, $header->achievement_points - $transaction->points);
                } elseif (in_array($transaction->status, $approvedStatuses, true)) {
                    $header->violation_points = max(0, $header->violation_points - $transaction->points);
                }
                $header->net_points = $header->achievement_points - $header->violation_points;
                $header->save();
            }

            $transaction->delete();
        });

        return [
            'deleted_id' => $deletedId,
            'summary' => $this->getSummary($kind),
        ];
    }

    /**
     * Ambil klasemen / akumulasi poin langsung dari tabel header student_points tanpa re-SUM.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, StudentPoint>,
     *     summary: array<string, int|string>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getLeaderboard(string $kind, int $perPage, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $isPositive = $kind === 'PRESTASI';
        $trimmedSearch = trim($search);

        $orderCol = $isPositive ? 'achievement_points' : 'violation_points';

        $query = StudentPoint::query()
            ->select(StudentPoint::LIST_COLUMNS)
            ->where($orderCol, '>', 0)
            ->with([
                'person:id,full_name,unit_placement',
                'person.activeClassEnrollment:id,person_id,class_id',
                'person.activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->withCount([
                'transactions as records_count' => fn ($q) => $q->where('kind', $isPositive ? 'PRESTASI' : 'PELANGGARAN'),
            ])
            ->orderByDesc($orderCol)
            ->orderBy('id');

        if ($trimmedSearch !== '') {
            $query->whereHas('person', fn ($q) => $q->where('full_name', 'like', '%'.$trimmedSearch.'%'));
        }

        $topRow = (clone $query)->first();
        $spCount = ! $isPositive
            ? StudentPoint::query()->where('violation_points', '>=', 25)->count()
            : 0;

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => [
                'total_students' => (clone $query)->count(),
                'top_points' => $topRow ? (int) ($isPositive ? $topRow->achievement_points : $topRow->violation_points) : 0,
                'top_student_name' => $topRow?->person?->full_name ?? '-',
                'sp_count' => $spCount,
            ],
            'selected_columns' => StudentPoint::LIST_COLUMNS,
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(string $kind): array
    {
        $base = StudentPointTransaction::query()->where('kind', $kind);

        if ($kind === 'PRESTASI') {
            return [
                'total_records' => (clone $base)->count(),
                'total_points' => (int) (clone $base)->sum('points'),
                'unique_students' => (clone $base)->distinct('person_id')->count('person_id'),
            ];
        }

        return [
            'total_records' => (clone $base)->count(),
            'active_cases' => (clone $base)->where('status', 'Dalam Pembinaan')->count(),
            'resolved_cases' => (clone $base)->where('status', 'Selesai Dibina')->count(),
            'highest_points' => (int) (StudentPoint::query()->max('violation_points') ?? 0),
        ];
    }

    private function loadProjected(int $id, string $kind): StudentPointTransaction
    {
        return StudentPointTransaction::query()
            ->select(StudentPointTransaction::LIST_COLUMNS)
            ->with([
                'person:id,full_name,unit_placement',
                'schoolClass:id,class_name',
                $kind === 'PRESTASI' ? 'achievementCategory:id,name' : 'violationCategory:id,name,severity',
            ])
            ->findOrFail($id);
    }
}
