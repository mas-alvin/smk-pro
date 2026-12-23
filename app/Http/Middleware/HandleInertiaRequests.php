<?php

namespace App\Http\Middleware;

use App\Models\RbacUserRole;
use App\Models\User;
use App\Services\SystemSettingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    public function __construct(private readonly SystemSettingService $settings) {}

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
        $roleAssignments = collect();

        try {
            $activeUser = $activeUser ?? User::query()->orderBy('id')->first();
            if ($activeUser) {
                $roleAssignments = RbacUserRole::query()
                    ->with('role:id,role_code,role_name,permissions_json')
                    ->where('user_id', $activeUser->id)
                    ->where('status', 'ACTIVE')
                    ->get();
            }
        } catch (\Throwable) {
            // Fallback ke profil default saat environment test tidak memiliki driver DB aktif
        }

        $ssoRoles = session('sso_roles', []);
        $ssoApplication = session('sso_application');
        $ssoApplications = session('sso_applications', []);
        $profileUrl = session('sso_profile_url') ?: (rtrim((string) config('sso.auth_url', 'http://localhost:5251'), '/').'/profile');

        if (empty($ssoApplications) && $activeUser?->email) {
            try {
                $authBaseUrl = rtrim((string) config('sso.auth_url', 'http://localhost:5251'), '/');
                $ssoApplications = DB::connection('datacenter')
                    ->table('applications as a')
                    ->join('user_application_accesses as uaa', 'uaa.application_id', '=', 'a.id')
                    ->join('users as u', 'u.id', '=', 'uaa.user_id')
                    ->leftJoin('institutions as i', 'i.id', '=', 'a.institution_id')
                    ->whereRaw('LOWER(u.email) = ?', [strtolower(trim((string) $activeUser->email))])
                    ->where('a.code', '!=', 'AUTH')
                    ->whereNull('a.deleted_at')
                    ->select([
                        'a.id',
                        'a.code',
                        'a.name',
                        'a.description',
                        'a.base_url',
                        'i.id as institution_id',
                        'i.code as institution_code',
                        'i.name as institution_name',
                    ])
                    ->orderBy('a.name')
                    ->get()
                    ->map(fn ($app): array => [
                        'id' => $app->id,
                        'code' => $app->code,
                        'name' => $app->name,
                        'description' => $app->description,
                        'base_url' => $app->base_url,
                        'launch_url' => $authBaseUrl.'/application/launch/'.$app->id,
                        'institution' => $app->institution_id ? [
                            'id' => $app->institution_id,
                            'code' => $app->institution_code,
                            'name' => $app->institution_name,
                        ] : null,
                        'roles' => [],
                    ])
                    ->values()
                    ->all();
            } catch (\Throwable) {
                $ssoApplications = [];
            }
        }

        $ssoRoleNames = collect($ssoRoles)->pluck('name')->filter()->unique()->values();
        $localRoleNames = $roleAssignments->map(fn (RbacUserRole $a) => $a->role?->role_name)->filter()->unique()->values();
        $localRoleCodes = $roleAssignments->map(fn (RbacUserRole $a) => $a->role?->role_code)->filter()->unique()->values();
        $mergedPermissions = $roleAssignments
            ->flatMap(fn (RbacUserRole $a): array => is_array($a->role?->permissions_json) ? $a->role->permissions_json : [])
            ->filter()
            ->unique()
            ->values()
            ->all();

        $primaryRoleCode = $localRoleCodes->first(
            fn (string $code): bool => in_array(strtoupper($code), ['SUPER_ADMIN', 'SYS_ADMIN', 'ADMIN_PUSAT'], true),
        ) ?? ($localRoleCodes->first() ?? 'SUPER_ADMIN');

        $resolvedRole = $localRoleNames->isNotEmpty()
            ? $localRoleNames->implode(', ')
            : ($ssoRoleNames->isNotEmpty() ? $ssoRoleNames->implode(', ') : 'Administrator Pusat');

        $resolvedInstitution = data_get($ssoApplication, 'institution.name')
            ?? data_get($ssoRoles, '0.institution.name')
            ?? "SMKS Al-Mujtama'";

        $displayName = $activeUser?->name ?? 'Super Admin';
        $words = preg_split('/\s+/', trim($displayName)) ?: ['SA'];
        $initials = strtoupper(
            substr($words[0] ?? 'S', 0, 1).substr($words[1] ?? ($words[0][1] ?? 'A'), 0, 1),
        );

        $runtime = $this->settings->getRuntimeAppearanceConfig();
        $appName = $runtime['app_name'];
        $appSubtitle = $runtime['app_subtitle'];
        $maintenanceBypass = $this->settings->userHasMaintenanceBypass($request->user());

        return [
            ...parent::share($request),
            'institution' => [
                'name' => $appName,
                'subtitle' => $appSubtitle,
                'school_name' => $runtime['school_name'],
                'copyright' => "Hak Cipta © 2026 {$appName} | All rights reserved. | Built by Pesantren Dev",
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
            'ui' => [
                'theme_default' => $runtime['theme_mode'],
                'style_template' => $runtime['style_template'],
            ],
            'maintenance' => [
                'active' => $runtime['maintenance_mode'],
                'message' => $runtime['maintenance_message'],
                'bypass' => $maintenanceBypass,
            ],
            'auth' => [
                'user' => [
                    'id' => $activeUser?->id,
                    'name' => $displayName,
                    'email' => $activeUser?->email ?? 'admin@smkpro.sch.id',
                    'phone' => $activeUser?->phone ?? '',
                    'bio' => $activeUser?->bio ?? '',
                    'avatar_url' => $activeUser?->avatar_path,
                    'role' => $resolvedRole,
                    'role_code' => $primaryRoleCode,
                    'role_codes' => $localRoleCodes->all(),
                    'unit_scope' => $roleAssignments->first()?->unit_scope ?? 'Semua Unit',
                    'institution_name' => $resolvedInstitution,
                    'permissions' => $mergedPermissions,
                    'initials' => $initials,
                ],
                'profile_url' => $profileUrl,
                'logout_url' => route('sso.logout'),
                'current_app' => $ssoApplication ?? [
                    'code' => 'SMKS-API',
                    'name' => 'SMK Pro Akademik',
                    'institution' => ['name' => $resolvedInstitution],
                ],
                'applications' => $ssoApplications,
            ],
        ];
    }
}
