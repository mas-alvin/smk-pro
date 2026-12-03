<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KesiswaanPresensiPengaturanTest extends TestCase
{
    /**
     * Test Kesiswaan routes render successfully via Inertia (pure Redux state).
     */
    public function test_kesiswaan_routes_render_successfully(): void
    {
        $this->get('/kesiswaan/perizinan')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Kesiswaan/Perizinan')
            );

        $this->get('/kesiswaan/perizinan/jenis')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Kesiswaan/PerizinanJenis')
            );

        $perizinanJsx = file_get_contents(resource_path('js/pages/Kesiswaan/Perizinan.jsx'));
        $dataTableJsx = file_get_contents(resource_path('js/components/tables/DataTable.jsx'));
        $mapelShowJsx = file_get_contents(resource_path('js/pages/Presensi/MapelShow.jsx'));
        $this->assertNotFalse($perizinanJsx);
        $this->assertNotFalse($dataTableJsx);
        $this->assertNotFalse($mapelShowJsx);
        $this->assertStringContainsString('+ Tambah Perizinan', $perizinanJsx);
        $this->assertStringContainsString('exportGenericTableToExcel', $dataTableJsx);
        $this->assertStringContainsString('exportGenericTableToPdf', $dataTableJsx);
        $this->assertStringContainsString('Ekspor Excel', $mapelShowJsx);
        $this->assertStringContainsString('Ekspor PDF', $mapelShowJsx);

        $this->get('/kesiswaan/takzir')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Kesiswaan/Takzir')
            );

        $this->get('/kesiswaan/asrama')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Kesiswaan/Asrama')
            );
    }

    /**
     * Test Presensi routes render successfully via Inertia.
     */
    public function test_presensi_routes_render_successfully(): void
    {
        $this->get('/presensi')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Presensi/Monitoring')
            );

        $this->get('/presensi/rekap')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Presensi/RekapBk')
            );

        $rekapBkJsx = file_get_contents(resource_path('js/pages/Presensi/RekapBk.jsx'));
        $attendanceSlice = file_get_contents(resource_path('js/store/slices/attendanceSlice.js'));
        $academicSlice = file_get_contents(resource_path('js/store/slices/academicSlice.js'));
        $this->assertNotFalse($rekapBkJsx);
        $this->assertNotFalse($attendanceSlice);
        $this->assertNotFalse($academicSlice);
        $this->assertStringContainsString('Ekspor Excel', $rekapBkJsx);
        $this->assertStringContainsString('Ekspor PDF', $rekapBkJsx);
        $this->assertStringContainsString('exportBkToExcel', $rekapBkJsx);
        $this->assertStringContainsString('exportBkToPdf', $rekapBkJsx);
        $this->assertStringContainsString('PPLG • Unit SMK Putra', $rekapBkJsx);
        $this->assertStringContainsString('TBS • Unit SMK Putri', $rekapBkJsx);
        $this->assertStringContainsString("code: 'PPLG'", $academicSlice);
        $this->assertStringContainsString("code: 'TBS'", $academicSlice);
        $this->assertStringContainsString('T.A. 2026/2027 • Semester Ganjil', $attendanceSlice);

        $appLayoutJsx = file_get_contents(resource_path('js/layouts/AppLayout.jsx'));
        $appCss = file_get_contents(resource_path('css/app.css'));
        $this->assertNotFalse($appLayoutJsx);
        $this->assertNotFalse($appCss);
        $this->assertStringNotContainsString('sidebar-divider', $appLayoutJsx);
        $this->assertStringNotContainsString('sidebar-divider', $appCss);

        $this->get('/presensi/gate')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Presensi/TerminalGate')
            );
    }

    /**
     * Test Pengaturan routes render successfully via Inertia.
     */
    public function test_pengaturan_routes_render_successfully(): void
    {
        $this->get('/pengaturan/lembaga')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Pengaturan/Lembaga')
            );

        $this->get('/pengaturan/satelit')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Pengaturan/Satelit')
            );

        $this->get('/pengaturan/setting')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Pengaturan/Setting')
            );

        $this->get('/setting')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Pengaturan/Setting')
            );
    }

    /**
     * Test shared Inertia props include user profile for sidebar and no mock data PHP controllers exist.
     */
    public function test_sidebar_contains_user_profile_and_no_fat_controllers_remain(): void
    {
        $this->get('/admin/dashboard')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->where('auth.user.name', 'Super Admin')
                ->where('auth.user.role', 'Administrator Pusat')
                ->where('auth.user.initials', 'SA')
            );

        foreach ([
            'DashboardController.php',
            'CivitasController.php',
            'AkademikController.php',
            'KesiswaanController.php',
            'PresensiController.php',
            'PengaturanController.php',
        ] as $deletedController) {
            $this->assertFileDoesNotExist(app_path("Http/Controllers/{$deletedController}"));
        }
    }
}
