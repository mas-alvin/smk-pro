<?php

namespace App\Services;

use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class RbacService
{
    /**
     * @return array<string, mixed>
     */
    public function getOverview(): array
    {
        $roles = RbacRole::query()
            ->select(['id', 'role_code', 'role_name', 'scope_label', 'permissions_json'])
            ->withCount('userRoles')
            ->orderBy('id')
            ->get()
            ->map(fn (RbacRole $r): array => [
                'id' => $r->id,
                'role_code' => $r->role_code,
                'role_name' => $r->role_name,
                'scope_label' => $r->scope_label,
                'permissions_json' => $r->permissions_json ?? [],
                'users_count' => (int) ($r->user_roles_count ?? 0),
            ])
            ->values()
            ->all();

        $assignments = RbacUserRole::query()
            ->select(['id', 'user_id', 'rbac_role_id', 'unit_scope', 'status'])
            ->with(['user:id,name,email', 'role:id,role_code,role_name'])
            ->orderByDesc('id')
            ->get()
            ->map(fn (RbacUserRole $ur): array => [
                'id' => $ur->id,
                'user_id' => $ur->user_id,
                'user_name' => $ur->user?->name,
                'user_email' => $ur->user?->email,
                'rbac_role_id' => $ur->rbac_role_id,
                'role_name' => $ur->role?->role_name,
                'unit_scope' => $ur->unit_scope,
                'status' => $ur->status,
            ])
            ->values()
            ->all();

        $users = User::query()
            ->select(['id', 'name', 'email'])
            ->orderBy('name')
            ->limit(100)
            ->get()
            ->toArray();

        return [
            'roles' => $roles,
            'assignments' => $assignments,
            'user_options' => $users,
            'summary' => [
                'total_roles' => count($roles),
                'total_assignments' => count($assignments),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getLazyRoleDetail(RbacRole $role): array
    {
        return [
            'id' => $role->id,
            'description' => $role->description,
        ];
    }

    public function createRole(array $data): RbacRole
    {
        return DB::transaction(fn (): RbacRole => RbacRole::query()->create([
            'role_code' => $data['role_code'],
            'role_name' => $data['role_name'],
            'scope_label' => $data['scope_label'],
            'permissions_json' => $data['permissions_json'],
            'description' => $data['description'] ?? null,
        ]));
    }

    public function assignUserRole(array $data): RbacUserRole
    {
        return DB::transaction(fn (): RbacUserRole => RbacUserRole::query()->updateOrCreate(
            [
                'user_id' => (int) $data['user_id'],
                'rbac_role_id' => (int) $data['rbac_role_id'],
            ],
            [
                'unit_scope' => $data['unit_scope'],
                'status' => 'ACTIVE',
            ],
        ));
    }

    public function revokeAssignment(RbacUserRole $assignment): int
    {
        $id = $assignment->id;
        DB::transaction(fn () => $assignment->delete());

        return $id;
    }
}
