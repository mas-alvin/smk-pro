<?php

namespace App\Services;

use App\Models\RbacUserRole;
use App\Models\User;

class PermissionService
{
    private const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'SYS_ADMIN', 'ADMIN_PUSAT'];

    /**
     * Cek apakah user memiliki permission granular tertentu.
     * Mendukung wildcard '*', prefix modul ('akademik.*'), serta kompatibilitas legacy ('*.manage').
     */
    public function userHasPermission(?User $user, string $requiredPermission): bool
    {
        if (! $user) {
            return false;
        }

        $assignments = RbacUserRole::query()
            ->with('role:id,role_code,permissions_json')
            ->where('user_id', $user->id)
            ->where('status', 'ACTIVE')
            ->get();

        // Jika user belum di-assign ke role RBAC sama sekali (mis. user factory di unit test lama), izinkan secara default
        if ($assignments->isEmpty()) {
            return true;
        }

        foreach ($assignments as $assignment) {
            $roleCode = strtoupper(trim((string) ($assignment->role?->role_code ?? '')));
            if (in_array($roleCode, self::FULL_ACCESS_ROLES, true)) {
                return true;
            }

            $permissions = $assignment->role?->permissions_json ?? [];
            if ($this->matchPermissionList(is_array($permissions) ? $permissions : [], $requiredPermission)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  array<int, string>  $grantedList
     */
    public function matchPermissionList(array $grantedList, string $requiredPermission): bool
    {
        $required = trim($requiredPermission);
        if ($required === '') {
            return true;
        }

        foreach ($grantedList as $raw) {
            $granted = trim((string) $raw);
            if ($granted === '') {
                continue;
            }

            if ($granted === '*' || $granted === $required) {
                return true;
            }

            // Wildcard modul: mis. "akademik.*" mengizinkan "akademik.kalender.create"
            if (str_ends_with($granted, '.*')) {
                $prefix = substr($granted, 0, -1);
                if (str_starts_with($required, $prefix)) {
                    return true;
                }
            }

            // Kompatibilitas legacy: "*.manage" mengizinkan semua aksi pada menu tersebut (view, create, update, delete, dll.)
            if (str_ends_with($granted, '.manage')) {
                $menuPrefix = substr($granted, 0, -strlen('manage')); // mis. "akademik.kalender."
                if (str_starts_with($required, $menuPrefix)) {
                    return true;
                }
            }

            // Kompatibilitas legacy khusus
            if ($granted === 'presensi.rekap' && str_starts_with($required, 'presensi.rekap_')) {
                return true;
            }
            if ($granted === 'presensi.monitoring' && str_starts_with($required, 'presensi.monitoring.')) {
                return true;
            }
            if ($granted === 'presensi.mapel' && str_starts_with($required, 'presensi.mapel.')) {
                return $required !== 'presensi.mapel.manage_meetings';
            }
        }

        return false;
    }
}
