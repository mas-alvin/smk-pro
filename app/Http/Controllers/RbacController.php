<?php

namespace App\Http\Controllers;

use App\Http\Requests\AssignRbacUserRoleRequest;
use App\Http\Requests\StoreRbacRoleRequest;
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

    public function assignUser(AssignRbacUserRoleRequest $request): JsonResponse
    {
        $assignment = $this->service->assignUserRole($request->validated());

        return response()->json([
            'message' => 'Role pengguna berhasil ditetapkan.',
            'data' => $assignment,
        ], 201);
    }

    public function revokeAssignment(RbacUserRole $assignment): JsonResponse
    {
        $id = $this->service->revokeAssignment($assignment);

        return response()->json([
            'message' => 'Penetapan role pengguna dicabut.',
            'deleted_id' => $id,
        ]);
    }
}
