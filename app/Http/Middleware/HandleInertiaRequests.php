<?php

namespace App\Http\Middleware;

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
        return [
            ...parent::share($request),
            'institution' => [
                'name' => config('institution.name', "E-Al-Mujtama'"),
                'subtitle' => config('institution.subtitle', 'Sistem Informasi SMK'),
                'copyright' => config('institution.copyright', "Hak Cipta © 2026 E-Al-Mujtama' • Sistem Informasi Manajemen Pendidikan"),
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
                    'name' => 'Super Admin',
                    'role' => 'Administrator Pusat',
                    'initials' => 'SA',
                ],
            ],
        ];
    }
}
