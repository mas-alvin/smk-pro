<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMajorRequest;
use App\Http\Requests\UpdateMajorRequest;
use App\Http\Resources\MajorResource;
use App\Models\Major;
use App\Services\MajorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MajorController extends Controller
{
    public function __construct(
        private readonly MajorService $majorService,
    ) {}

    /**
     * Tampilkan halaman Manajemen Jurusan & Kompetensi (shell Inertia).
     */
    public function index(): Response
    {
        return Inertia::render('Akademik/Jurusan');
    }

    /**
     * Kembalikan daftar Jurusan terpaginasi dengan proyeksi kolom minimal.
     */
    public function records(Request $request): JsonResponse
    {
        $result = $this->majorService->getPaginatedRecords(
            perPage: (int) $request->integer('per_page', 10),
            status: (string) $request->query('status', 'ALL'),
            campusScope: (string) $request->query('campus_scope', 'ALL'),
            search: (string) $request->query('search', ''),
        );

        $paginator = $result['paginator'];

        return response()->json([
            'data' => MajorResource::collection($paginator->items())->resolve($request),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
                'selected_columns' => $result['selected_columns'],
            ],
            'summary' => $result['summary'],
        ]);
    }

    /**
     * Kembalikan HANYA kolom deskripsi jurusan yang belum ada di state klien.
     */
    public function show(Major $major): JsonResponse
    {
        $delta = $this->majorService->getLazyDetail($major);

        return response()->json([
            'data' => (new MajorResource($delta))->resolve(),
            'selected_columns' => Major::LAZY_DETAIL_COLUMNS,
        ]);
    }

    /**
     * Simpan Jurusan baru melalui service layer.
     */
    public function store(StoreMajorRequest $request): JsonResponse
    {
        $result = $this->majorService->create($request->validated());

        return response()->json([
            'message' => "Kompetensi keahlian {$result['record']->name} berhasil ditambahkan.",
            'data' => (new MajorResource($result['record']))->resolve(),
            'summary' => $result['summary'],
        ], 201);
    }

    /**
     * Perbarui data Jurusan melalui service layer.
     */
    public function update(UpdateMajorRequest $request, Major $major): JsonResponse
    {
        $result = $this->majorService->update($major, $request->validated());

        return response()->json([
            'message' => "Kompetensi keahlian {$result['record']->name} berhasil diperbarui.",
            'data' => (new MajorResource($result['record']))->resolve(),
            'summary' => $result['summary'],
        ]);
    }

    /**
     * Hapus Jurusan melalui service layer.
     */
    public function destroy(Major $major): JsonResponse
    {
        $result = $this->majorService->delete($major);

        return response()->json([
            'message' => "Jurusan {$result['deleted_name']} berhasil dihapus.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
