<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreStudentRequest;
use App\Http\Requests\UpdateStudentRequest;
use App\Http\Resources\StudentResource;
use App\Models\Person;
use App\Services\StudentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StudentController extends Controller
{
    public function __construct(private readonly StudentService $service) {}

    public function index(): Response
    {
        return Inertia::render('Civitas/Siswa/Index');
    }

    public function showPage(string $id): Response
    {
        return Inertia::render('Civitas/Siswa/Show', [
            'studentId' => $id,
        ]);
    }

    public function records(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $campus = $request->string('campus', 'all')->toString();
        $status = $request->string('status', 'all')->toString();
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedRecords($perPage, $campus, $status, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => StudentResource::collection($paginator->items())->resolve(),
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
            'class_options' => $result['class_options'],
        ]);
    }

    public function showDetail(Request $request, string $student): JsonResponse
    {
        $includeBase = $request->boolean('include_base', false);
        $detail = $this->service->getLazyDetail($student, $includeBase);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function store(StoreStudentRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated());

        return response()->json([
            'message' => 'Data siswa baru beserta biodata berhasil ditambahkan.',
            'data' => StudentResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function update(UpdateStudentRequest $request, Person $student): JsonResponse
    {
        $result = $this->service->update($student, $request->validated());

        return response()->json([
            'message' => "Data siswa {$result['record']->full_name} berhasil diperbarui.",
            'data' => StudentResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ]);
    }

    public function pairRfid(Request $request, Person $student): JsonResponse
    {
        $validated = $request->validate([
            'rfid_uid' => ['nullable', 'string', 'max:40'],
        ]);

        $result = $this->service->pairRfid($student, $validated['rfid_uid'] ?? null);
        $uid = $result['record']->activeRfidCredential?->credential_value;

        return response()->json([
            'message' => $uid
                ? "Kartu RFID {$uid} berhasil dipairing ke {$result['record']->full_name}."
                : "Kartu RFID untuk {$result['record']->full_name} berhasil dilepas.",
            'data' => StudentResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ]);
    }

    public function destroy(Person $student): JsonResponse
    {
        $result = $this->service->delete($student);

        return response()->json([
            'message' => "Data siswa {$result['deleted_name']} berhasil dihapus.",
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
