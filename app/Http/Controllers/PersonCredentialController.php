<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePersonCredentialRequest;
use App\Http\Requests\UpdatePersonCredentialRequest;
use App\Http\Resources\PersonCredentialResource;
use App\Models\PersonCredential;
use App\Services\PersonCredentialService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PersonCredentialController extends Controller
{
    public function __construct(private readonly PersonCredentialService $service) {}

    public function index(): Response
    {
        return Inertia::render('Civitas/Siswa/Rfid');
    }

    public function records(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $status = $request->string('status', 'all')->toString();
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedRecords($perPage, $status, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => PersonCredentialResource::collection($paginator->items())->resolve(),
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
            'student_options' => $result['student_options'],
            'device_options' => $result['device_options'],
        ]);
    }

    public function show(PersonCredential $credential): JsonResponse
    {
        $detail = $this->service->getLazyDetail($credential);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function store(StorePersonCredentialRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated());

        return response()->json([
            'message' => "Kartu RFID {$result['record']->credential_value} berhasil didaftarkan.",
            'data' => PersonCredentialResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function update(UpdatePersonCredentialRequest $request, PersonCredential $credential): JsonResponse
    {
        $result = $this->service->update($credential, $request->validated());

        return response()->json([
            'message' => "Konfigurasi kartu RFID {$result['record']->credential_value} berhasil disimpan.",
            'data' => PersonCredentialResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ]);
    }

    public function unlink(PersonCredential $credential): JsonResponse
    {
        $result = $this->service->unlink($credential);

        return response()->json([
            'message' => "Tautan kepemilikan kartu {$result['record']->credential_value} dilepas ke stok cadangan.",
            'data' => PersonCredentialResource::make($result['record'])->resolve(),
            'summary' => $result['summary'],
        ]);
    }

    public function toggleBlock(Request $request, PersonCredential $credential): JsonResponse
    {
        $reason = $request->string('block_reason', '')->toString();
        $result = $this->service->toggleBlock($credential, $reason);

        $isBlocked = $result['record']->status === 'BLOCKED';
        $message = $isBlocked
            ? "Kartu {$result['record']->credential_value} diblokir dari seluruh pembaca RFID."
            : "Blokir kartu {$result['record']->credential_value} dibuka kembali.";

        return response()->json([
            'message' => $message,
            'data' => PersonCredentialResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ]);
    }
}
