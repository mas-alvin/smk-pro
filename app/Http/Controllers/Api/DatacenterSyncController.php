<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DatacenterSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DatacenterSyncController extends Controller
{
    public function __construct(private DatacenterSyncService $syncService) {}

    public function upsert(Request $request): JsonResponse
    {
        if (! $this->isAuthorized($request)) {
            return response()->json(['status' => false, 'message' => 'Unauthorized datacenter sync secret.'], 401);
        }

        $validated = $request->validate([
            'central_user_uuid' => ['nullable', 'uuid'],
            'central_person_id' => ['nullable', 'integer'],
            'person_type' => ['required', 'in:STUDENT,TEACHER,STAFF'],
            'full_name' => ['required', 'string', 'max:160'],
            'gender' => ['nullable', 'string', 'max:20'],
            'identity_number' => ['nullable', 'string', 'max:50'],
            'phone' => ['nullable', 'string', 'max:30'],
            'guardian_phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'string', 'max:160'],
            'address' => ['nullable', 'string', 'max:255'],
            'birth_place' => ['nullable', 'string', 'max:120'],
            'birth_date' => ['nullable', 'string', 'max:60'],
            'religion' => ['nullable', 'string', 'max:40'],
            'entry_year' => ['nullable'],
            'guardian_name' => ['nullable', 'string', 'max:140'],
            'guardian_relation' => ['nullable', 'string', 'max:60'],
            'guardian_job' => ['nullable', 'string', 'max:100'],
            'rombel' => ['nullable', 'string', 'max:100'],
            'teacher_category' => ['nullable', 'string', 'max:80'],
            'main_subject' => ['nullable', 'string', 'max:140'],
            'role_title' => ['nullable', 'string', 'max:140'],
            'education' => ['nullable', 'string', 'max:120'],
            'employment_status' => ['nullable', 'string', 'max:80'],
            'join_year' => ['nullable', 'string', 'max:20'],
            'unit_placement' => ['nullable', 'string', 'max:30'],
            'status' => ['nullable', 'string', 'max:20'],
            'notes' => ['nullable', 'string'],
        ]);

        if (empty($validated['central_user_uuid']) && empty($validated['central_person_id'])) {
            return response()->json([
                'status' => false,
                'message' => 'central_user_uuid atau central_person_id wajib diisi.',
            ], 422);
        }

        $person = $this->syncService->syncPayload($validated);

        return response()->json([
            'status' => true,
            'message' => 'Data berhasil disinkronkan ke SMK Pro.',
            'data' => [
                'id' => $person->id,
                'central_user_uuid' => $person->central_user_uuid,
                'person_type' => $person->person_type,
                'full_name' => $person->full_name,
            ],
        ]);
    }

    public function destroy(Request $request, string $centralUserUuid): JsonResponse
    {
        if (! $this->isAuthorized($request)) {
            return response()->json(['status' => false, 'message' => 'Unauthorized datacenter sync secret.'], 401);
        }

        $removed = $this->syncService->removeByCentralUuid($centralUserUuid);

        return response()->json([
            'status' => true,
            'message' => $removed ? 'Status person dinonaktifkan di SMK Pro.' : 'Data person tidak ditemukan di SMK Pro.',
        ]);
    }

    private function isAuthorized(Request $request): bool
    {
        $expected = (string) config('services.datacenter.sync_secret', '');
        $provided = (string) $request->header('X-Datacenter-Secret', '');

        return $expected !== '' && $provided !== '' && hash_equals($expected, $provided);
    }
}
