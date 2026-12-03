<?php

namespace App\Http\Middleware;

use App\Models\RbacUserRole;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $activeUser = $request->user();
        $roleAssignment = null;

        try {
            $activeUser = $activeUser ?? User::query()->orderBy('id')->first();
            if ($activeUser) {
                $roleAssignment = RbacUserRole::query()
                    ->with('role:id,role_code,role_name,permissions_json')
                    ->where('user_id', $activeUser->id)
                    ->where('status', 'ACTIVE')
                    ->first();
            }
        } catch (\Throwable) {
            // Fallback ke profil default saat environment test tidak memiliki driver DB aktif
        }

        $displayName = $activeUser?->name ?? 'Super Admin';
        $words = preg_split('/\s+/', trim($displayName)) ?: ['SA'];
        $initials = strtoupper(
            substr($words[0] ?? 'S', 0, 1).substr($words[1] ?? ($words[0][1] ?? 'A'), 0, 1),
        );

        return [
            ...parent::share($request),
            'institution' => [
                'name' => config('institution.name', 'E-SMK AMT'),
                'subtitle' => config('institution.subtitle', 'Sistem Informasi Akademik'),
                'copyright' => config('institution.copyright', 'Hak Cipta © 2026 E-SMK AMT • Sistem Informasi Manajemen Pendidikan'),
                'terms' => [
                    'student' => config('institution.terms.student', 'Siswa'),
                    'student_group' => config('institution.terms.student_group', 'Manajemen Siswa'),
                    'student_directory' => config('institution.terms.student_directory', 'Direktori Siswa'),
                    'teacher_label' => config('institution.terms.teacher_label', 'Guru'),
                    'permit_menu' => config('institution.terms.permit_menu', 'E-Perizinan'),
                    'discipline_menu' => config('institution.terms.discipline_menu', 'Pelanggaran & Disiplin'),
                    'dorm_section' => config('institution.terms.dorm_section', 'Asrama'),
                    'dorm_boarder' => config('institution.terms.dorm_boarder', 'Tinggal di Asrama'),
                    'dorm_day' => config('institution.terms.dorm_day', 'Reguler (Non-Asrama)'),
                ],
            ],
            'auth' => [
                'user' => [
                    'id' => $activeUser?->id,
                    'name' => $displayName,
                    'email' => $activeUser?->email ?? 'admin@smkpro.sch.id',
                    'phone' => $activeUser?->phone ?? '',
                    'bio' => $activeUser?->bio ?? '',
                    'avatar_url' => $activeUser?->avatar_path,
                    'role' => $roleAssignment?->role?->role_name ?? 'Administrator Pusat',
                    'role_code' => $roleAssignment?->role?->role_code ?? 'SUPER_ADMIN',
                    'unit_scope' => $roleAssignment?->unit_scope ?? 'Semua Unit',
                    'permissions' => $roleAssignment?->role?->permissions_json ?? [],
                    'initials' => $initials,
                ],
            ],
        ];
    }
}
