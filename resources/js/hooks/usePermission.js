import { useCallback, useMemo } from 'react';
import { usePage } from '@inertiajs/react';
import { hasActionPermission } from '../config/navigation';

/**
 * Hook RBAC frontend untuk mengecek izin aksi granular pada tombol/fitur halaman.
 */
export function usePermission() {
    const { props } = usePage();
    const user = props?.auth?.user || {};
    const permissions = useMemo(() => (Array.isArray(user.permissions) ? user.permissions : []), [user.permissions]);
    const roleCode = user.role_code || '';

    const can = useCallback(
        (requiredPermission) => {
            // Jika user tidak punya permissions array (mode fallback/test tanpa role assignment), izinkan
            if (permissions.length === 0 && !roleCode) {
                return true;
            }
            return hasActionPermission(permissions, requiredPermission, roleCode);
        },
        [permissions, roleCode],
    );

    const canAny = useCallback(
        (requiredList = []) => requiredList.some((perm) => can(perm)),
        [can],
    );

    return { can, canAny, permissions, roleCode };
}
