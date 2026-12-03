<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAcademicYearRequest;
use App\Http\Requests\UpdateAcademicYearRequest;
use App\Http\Resources\AcademicYearResource;
use App\Models\AcademicYear;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AcademicYearController extends Controller
{
    /**
     * Hitung ringkasan periode dengan query agregasi ringan (tanpa SELECT *).
     *
     * @return array<string, mixed>
     */
    private function buildSummary(): array
    {
        $activeYear = AcademicYear::query()
            ->select(['id', 'name', 'start_date', 'end_date'])
            ->where('is_active', true)
            ->first();

        $counts = AcademicYear::query()
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw("SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) as active_count")
            ->selectRaw("SUM(CASE WHEN status = 'SCHEDULED' THEN 1 ELSE 0 END) as scheduled_count")
            ->selectRaw("SUM(CASE WHEN status = 'ARCHIVED' THEN 1 ELSE 0 END) as archived_count")
            ->first();

        return [
            'active_year' => $activeYear ? [
                'id' => $activeYear->id,
                'name' => $activeYear->name,
                'start_date' => $activeYear->start_date?->format('Y-m-d'),
                'end_date' => $activeYear->end_date?->format('Y-m-d'),
            ] : null,
            'total_count' => (int) ($counts?->total_count ?? 0),
            'active_count' => (int) ($counts?->active_count ?? 0),
            'scheduled_count' => (int) ($counts?->scheduled_count ?? 0),
            'archived_count' => (int) ($counts?->archived_count ?? 0),
        ];
    }

    /**
     * Tampilkan halaman Master Data Tahun Ajaran (shell Inertia).
     */
    public function index(): Response
    {
        return Inertia::render('Akademik/TahunAjaran');
    }

    /**
     * Ambil daftar Tahun Ajaran terpaginasi dengan seleksi kolom minimal (tanpa SELECT *).
     */
    public function records(Request $request): JsonResponse
    {
        $perPage = max(5, min(50, (int) $request->integer('per_page', 5)));
        $status = strtoupper(trim((string) $request->query('status', 'ALL')));
        $search = trim((string) $request->query('search', ''));

        $query = AcademicYear::query()
            ->select(AcademicYear::LIST_COLUMNS)
            ->orderByDesc('is_active')
            ->orderByDesc('start_date');

        if (in_array($status, ['ACTIVE', 'SCHEDULED', 'ARCHIVED'], true)) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where('name', 'like', '%' . $search . '%');
        }

        $paginator = $query->paginate($perPage);

        return response()->json([
            'data' => AcademicYearResource::collection($paginator->items())->resolve($request),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
                'selected_columns' => AcademicYear::LIST_COLUMNS,
            ],
            'summary' => $this->buildSummary(),
        ]);
    }

    /**
     * Ambil HANYA kolom tambahan yang belum ada di state klien (notes) saat membuka Edit.
     */
    public function show(AcademicYear $academicYear): JsonResponse
    {
        $delta = AcademicYear::query()
            ->select(AcademicYear::LAZY_DETAIL_COLUMNS)
            ->findOrFail($academicYear->id);

        return response()->json([
            'data' => (new AcademicYearResource($delta))->resolve(),
            'selected_columns' => AcademicYear::LAZY_DETAIL_COLUMNS,
        ]);
    }

    /**
     * Simpan Tahun Ajaran baru secara atomik.
     */
    public function store(StoreAcademicYearRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $created = DB::transaction(function () use ($validated): AcademicYear {
            $willBeActive = $validated['status'] === 'ACTIVE';

            if ($willBeActive) {
                AcademicYear::query()
                    ->where('is_active', true)
                    ->update(['is_active' => false, 'status' => 'ARCHIVED']);
            }

            return AcademicYear::query()->create([
                'name' => $validated['name'],
                'start_date' => $validated['start_date'],
                'end_date' => $validated['end_date'],
                'is_active' => $willBeActive,
                'status' => $validated['status'],
                'notes' => $validated['notes'] ?? null,
            ]);
        });

        $freshCreated = AcademicYear::query()
            ->select(AcademicYear::DETAIL_COLUMNS)
            ->findOrFail($created->id);

        return response()->json([
            'message' => "Tahun ajaran {$freshCreated->name} berhasil ditambahkan.",
            'data' => (new AcademicYearResource($freshCreated))->resolve(),
            'summary' => $this->buildSummary(),
        ], 201);
    }

    /**
     * Perbarui data Tahun Ajaran secara atomik.
     */
    public function update(UpdateAcademicYearRequest $request, AcademicYear $academicYear): JsonResponse
    {
        $validated = $request->validated();

        $updated = DB::transaction(function () use ($academicYear, $validated): AcademicYear {
            $willBeActive = $validated['status'] === 'ACTIVE';

            if ($willBeActive) {
                AcademicYear::query()
                    ->where('id', '!=', $academicYear->id)
                    ->where('is_active', true)
                    ->update(['is_active' => false, 'status' => 'ARCHIVED']);
            }

            $academicYear->update([
                'name' => $validated['name'],
                'start_date' => $validated['start_date'],
                'end_date' => $validated['end_date'],
                'is_active' => $willBeActive,
                'status' => $validated['status'],
                'notes' => $validated['notes'] ?? null,
            ]);

            return AcademicYear::query()
                ->select(AcademicYear::DETAIL_COLUMNS)
                ->findOrFail($academicYear->id);
        });

        return response()->json([
            'message' => "Tahun ajaran {$updated->name} berhasil diperbarui.",
            'data' => (new AcademicYearResource($updated))->resolve(),
            'summary' => $this->buildSummary(),
        ]);
    }

    /**
     * Aktifkan satu Tahun Ajaran secara atomik dan arsipkan periode aktif sebelumnya.
     */
    public function activate(AcademicYear $academicYear): JsonResponse
    {
        $activated = DB::transaction(function () use ($academicYear): AcademicYear {
            AcademicYear::query()
                ->where('id', '!=', $academicYear->id)
                ->where('is_active', true)
                ->update(['is_active' => false, 'status' => 'ARCHIVED']);

            $academicYear->update([
                'is_active' => true,
                'status' => 'ACTIVE',
            ]);

            return AcademicYear::query()
                ->select(AcademicYear::LIST_COLUMNS)
                ->findOrFail($academicYear->id);
        });

        return response()->json([
            'message' => "Tahun ajaran {$activated->name} resmi diaktifkan secara atomik.",
            'data' => (new AcademicYearResource($activated))->resolve(),
            'summary' => $this->buildSummary(),
        ]);
    }

    /**
     * Hapus Tahun Ajaran non-aktif.
     */
    public function destroy(AcademicYear $academicYear): JsonResponse
    {
        if ($academicYear->is_active) {
            return response()->json([
                'message' => 'Tahun ajaran yang sedang aktif tidak dapat dihapus. Aktifkan periode lain terlebih dahulu.',
            ], 422);
        }

        $deletedId = $academicYear->id;
        $deletedName = $academicYear->name;
        $academicYear->delete();

        return response()->json([
            'message' => "Tahun ajaran {$deletedName} berhasil dihapus.",
            'deleted_id' => $deletedId,
            'summary' => $this->buildSummary(),
        ]);
    }
}
