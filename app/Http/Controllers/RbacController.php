<?php

namespace App\Http\Controllers;

use App\Http\Requests\AssignRbacUserRoleRequest;
use App\Http\Requests\StoreRbacRoleRequest;
use App\Http\Requests\UpdateRbacRoleRequest;
use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Services\RbacService;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;

class RbacController extends Controller
{
    public function __construct(private readonly RbacService $service) {}

    public function index(): Response
    {
        return Inertia::render('Pengaturan/Rbac');
    }

    public function records(): JsonResponse
    {
        return response()->json($this->service->getOverview());
    }

    public function showRole(RbacRole $role): JsonResponse
    {
        return response()->json([
            'data' => $this->service->getLazyRoleDetail($role),
        ]);
    }

    public function storeRole(StoreRbacRoleRequest $request): JsonResponse
    {
        $role = $this->service->createRole($request->validated());

        return response()->json([
            'message' => "Role \"{$role->role_name}\" berhasil ditambahkan.",
            'data' => $role,
        ], 201);
    }

    public function updateRole(UpdateRbacRoleRequest $request, RbacRole $role): JsonResponse
    {
        $updated = $this->service->updateRole($role, $request->validated());

        return response()->json([
            'message' => "Hak akses role \"{$updated->role_name}\" berhasil diperbarui.",
            'data' => $updated,
        ]);
    }

    public function assignUser(AssignRbacUserRoleRequest $request): JsonResponse
    {
        $assignment = $this->service->assignUserRole($request->validated());

        return response()->json([
            'message' => 'Role pengguna berhasil diperbarui.',
            'data' => $assignment,
        ], 201);
    }

    public function syncPersonnel(): JsonResponse
    {
        $result = $this->service->syncPersonnelUsers();

        return response()->json([
            'message' => "Sinkronisasi selesai: {$result['synced_users']} akun baru & {$result['assigned_roles']} penugasan role default.",
            'data' => $result,
        ]);
    }

    public function revokeAssignment(RbacUserRole $assignment): JsonResponse
    {
        $id = $this->service->revokeAssignment($assignment);

        return response()->json([
            'message' => 'Penetapan role pengguna dicabut.',
            'deleted_id' => $id,
        ]);
    }

    public function revokeUserRoles(int $userId): JsonResponse
    {
        $deleted = $this->service->revokeAllUserRoles($userId);

        return response()->json([
            'message' => 'Seluruh role pengguna berhasil dicabut.',
            'deleted_count' => $deleted,
        ]);
    }
}
