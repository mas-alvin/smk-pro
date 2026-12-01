<?php

namespace Tests\Feature;

use Tests\TestCase;

class AppShellAndPageHeaderTest extends TestCase
{
    /**
     * Ensure TopBar has leftmost search, breadcrumb without categories, no academic year, and 56px (h-14) height.
     */
    public function test_top_bar_has_left_search_breadcrumb_without_categories_and_no_academic_year(): void
    {
        $routes = [
            '/admin/dashboard' => ['categories' => ['Akademik & Jadwal']],
            '/civitas/siswa' => ['categories' => ['Manajemen Siswa']],
            '/civitas/siswa/sis-001' => ['categories' => ['Manajemen Siswa']],
            '/akademik/jadwal' => ['categories' => ['Akademik & Jadwal']],
            '/presensi' => ['categories' => ['Presensi']],
        ];

        foreach ($routes as $route => $meta) {
            $html = $this->get($route)->assertStatus(200)->getContent();

            preg_match('/<header\b[^>]*>(.*?)<\/header>/s', $html, $headerMatch);
            $this->assertNotEmpty($headerMatch, "TopBar header tag missing on {$route}");
            $headerHtml = $headerMatch[0];

            $this->assertStringContainsString('h-14', $headerHtml);
            $this->assertStringContainsString('aria-label="Breadcrumb"', $headerHtml);
            $this->assertStringNotContainsString('T.A. 2026/2027', $headerHtml);
            $this->assertStringNotContainsString('min-w-[280px]', $headerHtml);

            // Order: Toggle -> Breadcrumb on left, Search Icon -> Notification Icon on right
            $togglePos = strpos($headerHtml, 'aria-label="Toggle Sidebar"');
            $crumbPos = strpos($headerHtml, 'aria-label="Breadcrumb"');
            $searchPos = strpos($headerHtml, 'aria-label="Pencarian Global"');
            $notifPos = strpos($headerHtml, 'aria-label="Notifikasi"');
            $this->assertNotFalse($togglePos);
            $this->assertNotFalse($crumbPos);
            $this->assertNotFalse($searchPos);
            $this->assertNotFalse($notifPos);
            $this->assertLessThan($crumbPos, $togglePos);
            $this->assertLessThan($searchPos, $crumbPos);
            $this->assertLessThan($notifPos, $searchPos);

            // Category names must NOT appear as breadcrumb items inside navbar breadcrumb
            foreach ($meta['categories'] as $category) {
                preg_match('/<nav aria-label="Breadcrumb".*?<\/nav>/s', $headerHtml, $navMatch);
                $this->assertNotEmpty($navMatch);
                $this->assertStringNotContainsString(">{$category}<", $navMatch[0]);
            }

            // Breadcrumb must NOT exist inside <main>
            preg_match('/<main\b[^>]*>(.*?)<\/main>/s', $html, $mainMatch);
            $this->assertNotEmpty($mainMatch, "Main tag missing on {$route}");
            $this->assertStringNotContainsString('aria-label="Breadcrumb"', $mainMatch[0]);
            $this->assertStringContainsString('max-w-[1440px]', $mainMatch[0]);
        }
    }

    /**
     * Ensure submenu pages (Akademik, Manajemen Siswa, Guru & Asatidz) no longer display header tabs.
     */
    public function test_submenu_pages_have_no_tabs(): void
    {
        $submenuPages = [
            '/akademik/jadwal',
            '/akademik/rombel',
            '/akademik/mapel',
            '/civitas/siswa',
            '/civitas/siswa/rfid',
            '/civitas/siswa/mutasi',
            '/civitas/guru',
            '/civitas/guru/penugasan',
            '/civitas/guru/wali-bk',
        ];

        foreach ($submenuPages as $url) {
            $html = $this->get($url)->assertStatus(200)->getContent();
            preg_match('/<main\b[^>]*>(.*?)<\/main>/s', $html, $mainMatch);
            $this->assertNotEmpty($mainMatch);
            $this->assertStringNotContainsString('border-b border-slate-200 flex items-center gap-1 overflow-x-auto', $mainMatch[0]);
        }
    }

    /**
     * Ensure light white + emerald sidebar uses 240px expanded width, 64px collapsed class, and logout link.
     */
    public function test_sidebar_matches_absensi_light_emerald_shell_spec(): void
    {
        $response = $this->get('/civitas/siswa');

        $response->assertStatus(200);
        $response->assertSee('w-[240px]', false);
        $response->assertSee('bg-white border-r border-slate-200/90', false);
        $response->assertSee('bg-emerald-600 text-white', false);
        $response->assertSee('Keluar Sistem');
        $response->assertSee('Hak Cipta');
    }

    /**
     * Ensure technical module badges are removed from all migrated module headers.
     */
    public function test_no_technical_badges_or_pondok_hardcoded_terms_appear_on_smk_pages(): void
    {
        $pages = [
            '/admin/dashboard',
            '/civitas/siswa',
            '/civitas/siswa/sis-001',
            '/akademik/jadwal',
            '/akademik/rombel',
            '/akademik/mapel',
            '/akademik/kalender',
            '/presensi',
            '/presensi/gate',
            '/kesiswaan/perizinan',
            '/kesiswaan/takzir',
            '/kesiswaan/asrama',
            '/pengaturan/lembaga',
            '/pengaturan/satelit',
            '/pengaturan/setting',
        ];

        foreach ($pages as $page) {
            $response = $this->get($page);
            $response->assertStatus(200);
            $response->assertDontSee('Module: Academic 2.0');
            $response->assertDontSee('Module: Data Center 1.0');
            $response->assertDontSee('Gate Attendance Automation');
            $response->assertDontSee('Core Preferences');
            $response->assertDontSee('Mukim (Pondok)');
            $response->assertDontSee('E-Izin Pondok');
        }
    }

    /**
     * Ensure every table page renders DataTable pagination controls.
     */
    public function test_all_table_pages_include_datatable_pagination(): void
    {
        $tablePages = [
            '/akademik/rombel',
            '/akademik/mapel',
            '/civitas/siswa',
            '/civitas/siswa/rfid',
            '/civitas/siswa/mutasi',
            '/civitas/guru',
            '/civitas/guru/wali-bk',
            '/civitas/staf',
            '/kesiswaan/perizinan',
            '/kesiswaan/takzir',
            '/kesiswaan/asrama',
            '/presensi',
            '/pengaturan/lembaga',
        ];

        foreach ($tablePages as $page) {
            $response = $this->get($page);
            $response->assertStatus(200);
            $response->assertSee('Sebelumnya');
            $response->assertSee('Selanjutnya');
            $response->assertSee('total entri');
        }
    }

    /**
     * Ensure attendance & kos/asrama interactive UI modals and triggers render properly across SMK Pro.
     */
    public function test_attendance_and_kos_ui_modals_render_without_empty_handlers(): void
    {
        $this->get('/presensi')
            ->assertStatus(200)
            ->assertDontSee('Lainnya')
            ->assertSee('+ Input / Koreksi Presensi')
            ->assertSee('Absen Anak Kos &amp; Asrama', false)
            ->assertSee('Anak Kos');

        $this->get('/presensi/gate')
            ->assertStatus(200)
            ->assertDontSee('Lainnya')
            ->assertSee('+ Tap Manual Satpam');

        $this->get('/kesiswaan/asrama')
            ->assertStatus(200)
            ->assertDontSee('Lainnya')
            ->assertSee('+ Tambah Kamar / Kos')
            ->assertSee('Absen Penghuni Anak Kos &amp; Asrama', false);

        $this->get('/kesiswaan/perizinan')
            ->assertStatus(200)
            ->assertSee('Detail &amp; Persetujuan Izin', false)
            ->assertSee('Bebas Tap Jam Malam Kos');

        $this->get('/kesiswaan/takzir')
            ->assertStatus(200)
            ->assertSee('Terlambat Jam Malam Kos / Asrama');

        $this->get('/pengaturan/rbac')
            ->assertStatus(200)
            ->assertDontSee('Lainnya')
            ->assertSee('Role &amp; Hak Akses', false)
            ->assertSee('ROLE TERDAFTAR')
            ->assertSee('Matriks Permission per Role')
            ->assertSee('Wali Kelas (XII RPL 1) + Guru BK')
            ->assertSee('+ Tetapkan Role Pengguna')
            ->assertSee('Sebelumnya')
            ->assertSee('Selanjutnya');
    }
}
