<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreStudentPointTransactionRequest;
use App\Http\Resources\StudentPointTransactionResource;
use App\Models\StudentPoint;
use App\Models\StudentPointTransaction;
use App\Services\StudentPointService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StudentPointController extends Controller
{
    public function __construct(private readonly StudentPointService $service) {}

    public function prestasiIndex(): Response
    {
        return Inertia::render('Kesiswaan/Prestasi');
    }

    public function prestasiPeringkat(): Response
    {
        return Inertia::render('Kesiswaan/PrestasiPeringkat');
    }

    public function pelanggaranIndex(): Response
    {
        return Inertia::render('Kesiswaan/Pelanggaran');
    }

    public function pelanggaranAkumulasi(): Response
    {
        return Inertia::render('Kesiswaan/PelanggaranAkumulasi');
    }

    public function takzirIndex(): Response
    {
        return Inertia::render('Kesiswaan/Takzir');
    }

    public function bkApprovalIndex(): Response
    {
        return Inertia::render('Kesiswaan/PersetujuanBk');
    }

    public function records(Request $request): JsonResponse
    {
        $kind = $request->string('kind', 'PRESTASI')->toString();
        $perPage = $request->integer('per_page', 10);
        $campus = $request->string('campus', 'all')->toString();
        $status = $request->string('status', 'all')->toString();
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedTransactions($kind, $perPage, $campus, $status, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => StudentPointTransactionResource::collection($paginator->items())->resolve(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'selected_columns' => $result['selected_columns'],
            ],
            'summary' => $result['summary'],
            'category_options' => $result['category_options'],
            'student_options' => $result['student_options'],
        ]);
    }

    public function show(StudentPointTransaction $transaction): JsonResponse
    {
        $detail = $this->service->getLazyDetail($transaction);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function store(StoreStudentPointTransactionRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated(), $request->user()?->name);

        return response()->json([
            'message' => $result['record']->is_positive
                ? 'Catatan prestasi siswa berhasil ditambahkan.'
                : 'Catatan pelanggaran & pembinaan siswa berhasil disimpan.',
            'data' => StudentPointTransactionResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function toggleStatus(StudentPointTransaction $transaction): JsonResponse
    {
        $result = $this->service->toggleStatus($transaction);

        return response()->json([
            'message' => 'Status pembinaan berhasil diperbarui.',
            'data' => StudentPointTransactionResource::make($result['record'])->resolve(),
            'summary' => $result['summary'],
        ]);
    }

    public function decide(Request $request, StudentPointTransaction $transaction): JsonResponse
    {
        $validated = $request->validate([
            'decision' => ['required', Rule::in(['APPROVE', 'REJECT'])],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $result = $this->service->decideViolation(
            $transaction,
            $validated['decision'],
            $validated['notes'] ?? null,
            $request->user()?->name,
        );

        return response()->json([
            'message' => $validated['decision'] === 'APPROVE'
                ? 'Pelanggaran disetujui BK dan dicatat ke histori siswa.'
                : 'Pelanggaran ditolak oleh BK.',
            'data' => StudentPointTransactionResource::make($result['record'])->resolve(),
            'summary' => $result['summary'],
        ]);
    }

    public function destroy(StudentPointTransaction $transaction): JsonResponse
    {
        $result = $this->service->delete($transaction);

        return response()->json([
            'message' => 'Catatan poin siswa berhasil dihapus.',
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }

    public function leaderboard(Request $request): JsonResponse
    {
        $kind = $request->string('kind', 'PRESTASI')->toString();
        $perPage = $request->integer('per_page', 10);
        $search = $request->string('search', '')->toString();

        $result = $this->service->getLeaderboard($kind, $perPage, $search);
        $paginator = $result['paginator'];
        $startRank = (($paginator->currentPage() - 1) * $paginator->perPage()) + 1;
        $isPositive = $kind === 'PRESTASI';

        $items = collect($paginator->items())->values()->map(function (StudentPoint $sp, int $idx) use ($startRank, $isPositive): array {
            $person = $sp->person;
            $className = $person?->activeClassEnrollment?->schoolClass?->class_name ?? '-';

            return [
                'id' => $sp->id,
                'rank' => $startRank + $idx,
                'person_id' => $sp->person_id,
                'student_name' => $person?->full_name ?? '-',
                'class_name' => $className,
                'unit_placement' => $person?->unit_placement ?? 'Putra',
                'records_count' => (int) ($sp->records_count ?? 0),
                'total_points' => $isPositive ? (int) $sp->achievement_points : (int) $sp->violation_points,
                'net_points' => (int) $sp->net_points,
            ];
        })->all();

        return response()->json([
            'data' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'selected_columns' => $result['selected_columns'],
            ],
            'summary' => $result['summary'],
        ]);
    }
}
