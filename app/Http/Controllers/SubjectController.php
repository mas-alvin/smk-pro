<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreSubjectRequest;
use App\Http\Requests\UpdateSubjectRequest;
use App\Http\Resources\SubjectResource;
use App\Models\Subject;
use App\Services\SubjectService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SubjectController extends Controller
{
    public function __construct(
        private readonly SubjectService $subjectService,
    ) {}

    /**
     * Tampilkan halaman Mata Pelajaran (shell Inertia).
     */
    public function index(): Response
    {
        return Inertia::render('Akademik/Mapel');
    }

    /**
     * Kembalikan daftar Mata Pelajaran terpaginasi dengan proyeksi kolom minimal.
     */
    public function records(Request $request): JsonResponse
    {
        $result = $this->subjectService->getPaginatedRecords(
            perPage: (int) $request->integer('per_page', 10),
            subjectType: (string) $request->query('subject_type', 'ALL'),
            search: (string) $request->query('search', ''),
        );

        $paginator = $result['paginator'];

        return response()->json([
            'data' => SubjectResource::collection($paginator->items())->resolve($request),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
                'selected_columns' => $result['selected_columns'],
            ],
            'major_options' => $result['major_options'],
            'summary' => $result['summary'],
        ]);
    }

    /**
     * Kembalikan HANYA kolom deskripsi mata pelajaran yang belum ada di state klien.
     */
    public function show(Subject $subject): JsonResponse
    {
        $delta = $this->subjectService->getLazyDetail($subject);

        return response()->json([
            'data' => (new SubjectResource($delta))->resolve(),
            'selected_columns' => Subject::LAZY_DETAIL_COLUMNS,
        ]);
    }

    /**
     * Simpan Mata Pelajaran baru melalui service layer.
     */
    public function store(StoreSubjectRequest $request): JsonResponse
    {
        $result = $this->subjectService->create($request->validated());

        return response()->json([
            'message' => "Mata pelajaran {$result['record']->subject_name} berhasil ditambahkan.",
            'data' => (new SubjectResource($result['record']))->resolve(),
            'summary' => $result['summary'],
        ], 201);
    }

    /**
     * Perbarui data Mata Pelajaran melalui service layer.
     */
    public function update(UpdateSubjectRequest $request, Subject $subject): JsonResponse
    {
        $result = $this->subjectService->update($subject, $request->validated());

        return response()->json([
            'message' => "Mata pelajaran {$result['record']->subject_name} berhasil diperbarui.",
            'data' => (new SubjectResource($result['record']))->resolve(),
            'summary' => $result['summary'],
        ]);
    }

    /**
     * Hapus Mata Pelajaran melalui service layer.
     */
    public function destroy(Subject $subject): JsonResponse
    {
        $result = $this->subjectService->delete($subject);

        return response()->json([
            'message' => "Mata pelajaran {$result['deleted_name']} berhasil dihapus.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
