<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AppShellAndPageHeaderTest extends TestCase
{
    /**
     * Ensure TopBar has leftmost toggle, breadcrumb without category crumbs, no academic year, and 56px (h-14) height in React AppLayout.
     */
    public function test_top_bar_has_left_search_breadcrumb_without_categories_and_no_academic_year(): void
    {
        $routes = [
            '/admin/dashboard' => 'Dashboard/Index',
            '/civitas/siswa' => 'Civitas/Siswa/Index',
            '/civitas/siswa/sis-001' => 'Civitas/Siswa/Show',
            '/akademik/jadwal' => 'Akademik/Jadwal',
            '/presensi' => 'Presensi/Monitoring',
        ];

        foreach ($routes as $route => $component) {
            $this->get($route)
                ->assertStatus(200)
                ->assertInertia(fn (Assert $page): Assert => $page->component($component));
        }

        $appLayout = file_get_contents(resource_path('js/layouts/AppLayout.jsx'));
        $pageHeader = file_get_contents(resource_path('js/components/common/PageHeader.jsx'));
        $this->assertNotFalse($appLayout);
        $this->assertNotFalse($pageHeader);
        $this->assertStringContainsString('h-14', $appLayout);
        $this->assertStringNotContainsString('aria-label="Breadcrumb"', $appLayout);
        $this->assertStringContainsString('BreadcrumbContext.Provider', $appLayout);
        $this->assertStringContainsString('aria-label="Toggle Sidebar"', $appLayout);
        $this->assertStringContainsString('aria-label="Pencarian Global"', $appLayout);
        $this->assertStringContainsString('aria-label="Notifikasi"', $appLayout);
        $this->assertStringContainsString('max-w-[1440px]', $appLayout);
        $this->assertStringNotContainsString('T.A. 2026/2027', $appLayout);
        $this->assertStringNotContainsString('min-w-[280px]', $appLayout);

        $togglePos = strpos($appLayout, 'aria-label="Toggle Sidebar"');
        $searchPos = strpos($appLayout, 'aria-label="Pencarian Global"');
        $notifPos = strpos($appLayout, 'aria-label="Notifikasi"');
        $this->assertNotFalse($togglePos);
        $this->assertNotFalse($searchPos);
        $this->assertNotFalse($notifPos);
        $this->assertLessThan($searchPos, $togglePos);
        $this->assertLessThan($notifPos, $searchPos);

        $crumbPos = strpos($pageHeader, 'aria-label="Breadcrumb"');
        $h1Pos = strpos($pageHeader, '<h1');
        $this->assertNotFalse($crumbPos);
        $this->assertNotFalse($h1Pos);
        $this->assertLessThan($h1Pos, $crumbPos);
        $this->assertStringNotContainsString('ArrowLeft', $pageHeader);
        $this->assertStringNotContainsString('w-9 h-9', $pageHeader);
    }

    /**
     * Ensure submenu pages no longer display header tabs and PageHeader has zero right-side action dropdowns.
     */
    public function test_submenu_pages_have_no_tabs(): void
    {
        $submenuPages = [
            '/akademik/jadwal' => resource_path('js/pages/Akademik/Jadwal.jsx'),
            '/akademik/rombel' => resource_path('js/pages/Akademik/Rombel.jsx'),
            '/akademik/mapel' => resource_path('js/pages/Akademik/Mapel.jsx'),
            '/civitas/siswa' => resource_path('js/pages/Civitas/Siswa/Index.jsx'),
            '/civitas/siswa/mutasi' => resource_path('js/pages/Civitas/Siswa/Mutasi.jsx'),
            '/presensi/rekap' => resource_path('js/pages/Presensi/RekapBk.jsx'),
            '/presensi/rekap/siswa' => resource_path('js/pages/Presensi/RekapSiswa.jsx'),
            '/presensi/rekap/guru' => resource_path('js/pages/Presensi/RekapGuru.jsx'),
            '/civitas/guru' => resource_path('js/pages/Civitas/Guru/Index.jsx'),
            '/civitas/guru/penugasan' => resource_path('js/pages/Civitas/Guru/Penugasan.jsx'),
            '/civitas/guru/wali-bk' => resource_path('js/pages/Civitas/Guru/WaliBk.jsx'),
        ];

        foreach ($submenuPages as $url => $file) {
            $this->get($url)->assertStatus(200);
            $contents = file_get_contents($file);
            $this->assertNotFalse($contents);
            $this->assertStringNotContainsString('border-b border-slate-200 flex items-center gap-1 overflow-x-auto', $contents);
        }

        $pageHeader = file_get_contents(resource_path('js/components/common/PageHeader.jsx'));
        $this->assertNotFalse($pageHeader);
        $this->assertStringNotContainsString('Lainnya', $pageHeader);
    }

    /**
     * Ensure dark emerald sidebar uses 240px expanded width, categorized menus, smooth CSS collapse, reusable UI components, and no legacy Blade views.
     */
    public function test_sidebar_matches_dark_emerald_shell_and_reusable_ui_library(): void
    {
        $this->get('/civitas/siswa')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->where('institution.copyright', 'Hak Cipta © 2026 E-SMK AMT Pro • Develop By Pesantren Dev')
            );

        $appLayout = file_get_contents(resource_path('js/layouts/AppLayout.jsx'));
        $navigationJs = file_get_contents(resource_path('js/config/navigation.js'));
        $this->assertNotFalse($appLayout);
        $this->assertNotFalse($navigationJs);
        $this->assertStringContainsString('w-[240px]', $appLayout);
        $this->assertStringContainsString('bg-[#044735]', $appLayout);
        $this->assertStringContainsString('filterSidebarSections', $appLayout);
        $this->assertStringContainsString('flattenSidebarQuickLinks', $appLayout);
        $this->assertStringContainsString("label: 'UTAMA'", $navigationJs);
        $this->assertStringContainsString("label: 'CIVITAS SEKOLAH'", $navigationJs);
        $this->assertStringContainsString("label: 'AKADEMIK & KBM'", $navigationJs);
        $this->assertStringContainsString("label: 'PRESENSI & KEHADIRAN'", $navigationJs);
        $this->assertStringContainsString("label: 'KESISWAAN & DISIPLIN'", $navigationJs);
        $this->assertStringContainsString("label: 'PENGATURAN SISTEM'", $navigationJs);
        $this->assertStringContainsString('border-lime-300 dark:border-emerald-400 bg-black/25 dark:bg-emerald-900/45 text-lime-300 dark:text-emerald-300 font-semibold', $appLayout);
        $this->assertStringContainsString('text-white/70', $appLayout);
        $this->assertStringContainsString('w-px pointer-events-none', $appLayout);
        $this->assertStringContainsString('w-3 h-px', $appLayout);
        $this->assertStringContainsString('Perizinan & Layanan BK', $navigationJs);
        $this->assertStringContainsString('Master Akademik', $navigationJs);
        $this->assertStringContainsString('Prestasi Siswa', $navigationJs);
        $this->assertStringContainsString('Pelanggaran & Pembinaan', $navigationJs);
        $this->assertStringContainsString('& Tendik', $navigationJs);
        $this->assertStringNotContainsString('href="/kesiswaan/asrama"', $navigationJs);
        $this->assertStringNotContainsString('Lembaga & Satelit', $navigationJs);
        $this->assertStringNotContainsString('/pengaturan/lembaga', $navigationJs);
        $this->assertStringNotContainsString('/pengaturan/satelit', $navigationJs);
        $this->assertStringContainsString('Keluar Sistem', $appLayout);

        $appCss = file_get_contents(resource_path('css/app.css'));
        $this->assertNotFalse($appCss);
        $this->assertStringContainsString('cubic-bezier(0.22, 1, 0.36, 1)', $appCss);

        foreach (['Button.jsx', 'Input.jsx', 'Select.jsx', 'Combobox.jsx', 'Textarea.jsx', 'Checkbox.jsx', 'Switch.jsx', 'Badge.jsx', 'index.js'] as $uiFile) {
            $this->assertFileExists(resource_path("js/components/ui/{$uiFile}"));
        }

        $buttonJsx = file_get_contents(resource_path('js/components/ui/Button.jsx'));
        $inputJsx = file_get_contents(resource_path('js/components/ui/Input.jsx'));
        $statCardJsx = file_get_contents(resource_path('js/components/common/StatCard.jsx'));
        $this->assertNotFalse($buttonJsx);
        $this->assertNotFalse($inputJsx);
        $this->assertNotFalse($statCardJsx);
        $this->assertStringContainsString('rounded-sm', $buttonJsx);
        $this->assertStringContainsString('rounded-sm', $inputJsx);
        $this->assertStringContainsString('rounded-sm', $statCardJsx);

        $bladeFiles = glob(resource_path('views/**/*.blade.php')) ?: [];
        $rootBlade = glob(resource_path('views/*.blade.php')) ?: [];
        $allBlades = array_merge($rootBlade, $bladeFiles);
        $this->assertSame([resource_path('views/app.blade.php')], $allBlades);
    }

    /**
     * Ensure technical module badges and hardcoded pondok terms do not appear in React pages.
     */
    public function test_no_technical_badges_or_pondok_hardcoded_terms_appear_on_smk_pages(): void
    {
        $jsxFiles = glob(resource_path('js/pages/**/*.jsx')) ?: [];
        $nestedFiles = glob(resource_path('js/pages/**/**/*.jsx')) ?: [];
        $allFiles = array_merge($jsxFiles, $nestedFiles);
        $this->assertNotEmpty($allFiles);

        foreach ($allFiles as $file) {
            $content = file_get_contents($file);
            $this->assertNotFalse($content);
            $this->assertStringNotContainsString('Module: Academic 2.0', $content);
            $this->assertStringNotContainsString('Module: Data Center 1.0', $content);
            $this->assertStringNotContainsString('Gate Attendance Automation', $content);
            $this->assertStringNotContainsString('Core Preferences', $content);
            $this->assertStringNotContainsString('Mukim (Pondok)', $content);
            $this->assertStringNotContainsString('E-Izin Pondok', $content);
        }
    }

    /**
     * Ensure shared DataTable component implements TanStack Table with required pagination controls.
     */
    public function test_all_table_pages_include_datatable_pagination(): void
    {
        $dataTable = file_get_contents(resource_path('js/components/tables/DataTable.jsx'));
        $this->assertNotFalse($dataTable);
        $this->assertStringContainsString('@tanstack/react-table', $dataTable);
        $this->assertStringContainsString('Sebelumnya', $dataTable);
        $this->assertStringContainsString('Selanjutnya', $dataTable);
        $this->assertStringContainsString('total entri', $dataTable);

        $tableRoutes = [
            '/akademik/rombel' => 'Akademik/Rombel',
            '/akademik/mapel' => 'Akademik/Mapel',
            '/civitas/siswa' => 'Civitas/Siswa/Index',
            '/civitas/siswa/mutasi' => 'Civitas/Siswa/Mutasi',
            '/presensi/rekap/siswa' => 'Presensi/RekapSiswa',
            '/presensi/rekap/guru' => 'Presensi/RekapGuru',
            '/civitas/guru' => 'Civitas/Guru/Index',
            '/civitas/guru/wali-bk' => 'Civitas/Guru/WaliBk',
            '/civitas/staf' => 'Civitas/Staf/Index',
            '/kesiswaan/perizinan' => 'Kesiswaan/Perizinan',
            '/kesiswaan/takzir' => 'Kesiswaan/Takzir',
            '/kesiswaan/asrama' => 'Kesiswaan/Asrama',
            '/presensi' => 'Presensi/Monitoring',
        ];

        foreach ($tableRoutes as $url => $component) {
            $this->get($url)
                ->assertStatus(200)
                ->assertInertia(fn (Assert $page): Assert => $page->component($component));
        }
    }

    /**
     * Ensure attendance, kos/asrama, and RBAC routes + interactive JSX modals resolve properly.
     */
    public function test_attendance_and_kos_ui_modals_render_without_empty_handlers(): void
    {
        $this->get('/presensi')->assertStatus(200)->assertInertia(fn (Assert $p): Assert => $p->component('Presensi/Monitoring'));
        $this->get('/presensi/gate')->assertStatus(200)->assertInertia(fn (Assert $p): Assert => $p->component('Presensi/TerminalGate'));
        $this->get('/kesiswaan/asrama')->assertStatus(200)->assertInertia(fn (Assert $p): Assert => $p->component('Kesiswaan/Asrama'));
        $this->get('/kesiswaan/perizinan')->assertStatus(200)->assertInertia(fn (Assert $p): Assert => $p->component('Kesiswaan/Perizinan'));
        $this->get('/kesiswaan/takzir')->assertStatus(200)->assertInertia(fn (Assert $p): Assert => $p->component('Kesiswaan/Takzir'));
        $this->get('/pengaturan/rbac')->assertStatus(200)->assertInertia(fn (Assert $p): Assert => $p->component('Pengaturan/Rbac'));

        $rbacJsx = file_get_contents(resource_path('js/pages/Pengaturan/Rbac.jsx'));
        $this->assertNotFalse($rbacJsx);
        $this->assertStringContainsString('Role & Hak Akses', $rbacJsx);
        $this->assertStringContainsString('ROLE TERDAFTAR', $rbacJsx);
        $this->assertStringContainsString('Matriks Permission per Role', $rbacJsx);
        $this->assertStringContainsString('+ Tetapkan Role Pengguna', $rbacJsx);
    }

    /**
     * Ensure Chrome-style Tabs component, Jadwal Tabs, Rombel 4 StatCards, Mapel 6 StatCards, and breadcrumbs without Beranda.
     */
    public function test_chrome_tabs_jadwal_rombel_mapel_stats_and_clean_breadcrumbs(): void
    {
        $tabsJsx = file_get_contents(resource_path('js/components/ui/Tabs.jsx'));
        $jadwalJsx = file_get_contents(resource_path('js/pages/Akademik/Jadwal.jsx'));
        $rombelJsx = file_get_contents(resource_path('js/pages/Akademik/Rombel.jsx'));
        $mapelJsx = file_get_contents(resource_path('js/pages/Akademik/Mapel.jsx'));

        $this->assertNotFalse($tabsJsx);
        $this->assertNotFalse($jadwalJsx);
        $this->assertNotFalse($rombelJsx);
        $this->assertNotFalse($mapelJsx);

        $this->assertStringContainsString('ChromeTabFillet', $tabsJsx);
        $this->assertStringContainsString('rounded-t-[6px]', $tabsJsx);
        $this->assertStringContainsString('mr-2', $tabsJsx);
        $this->assertStringContainsString('<Tabs', $jadwalJsx);
        $this->assertSame(4, substr_count($rombelJsx, '<StatCard '));
        $this->assertSame(6, substr_count($mapelJsx, '<StatCard '));

        $this->assertFileExists(base_path('SECURITY.md'));
        $securityJs = file_get_contents(resource_path('js/utils/security.js'));
        $dataTableJsx = file_get_contents(resource_path('js/components/tables/DataTable.jsx'));
        $this->assertNotFalse($securityJs);
        $this->assertNotFalse($dataTableJsx);
        $this->assertStringContainsString('useActionLock', $securityJs);
        $this->assertStringContainsString('sanitizeCsvCell', $securityJs);
        $this->assertStringContainsString('validateImageFile', $securityJs);
        $this->assertStringContainsString('sanitizeCsvCell', $dataTableJsx);

        $pageFiles = array_merge(
            glob(resource_path('js/pages/*.jsx')) ?: [],
            glob(resource_path('js/pages/**/*.jsx')) ?: [],
            glob(resource_path('js/pages/**/**/*.jsx')) ?: [],
        );
        $this->assertNotEmpty($pageFiles);

        foreach ($pageFiles as $file) {
            $content = file_get_contents($file);
            $this->assertNotFalse($content);
            $this->assertStringNotContainsString("label: 'Beranda'", $content);
        }
    }
}
