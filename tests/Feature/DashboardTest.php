<?php

namespace Tests\Feature;

use Tests\TestCase;

class DashboardTest extends TestCase
{
    /**
     * Test that the home page loads the pesantren dashboard.
     */
    public function test_home_page_renders_dashboard_successfully(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertSee('Dashboard');
        $response->assertSee('E-Al-Mujtama', false);
        $response->assertSee('TOTAL SISWA AKTIF');
    }

    /**
     * Test that /admin/dashboard loads and displays all core widgets and sections.
     */
    public function test_admin_dashboard_renders_all_widgets_and_data(): void
    {
        $response = $this->get('/admin/dashboard');

        $response->assertStatus(200);

        // Header & Branding
        $response->assertSee('Dashboard');
        $response->assertSee('Ringkasan data siswa');
        $response->assertDontSee('T.A. 2026/2027');
        $response->assertSee('Kelola Siswa');
        $response->assertSee('Monitoring Presensi');

        // Metric Cards
        $response->assertSee('TOTAL SISWA AKTIF');
        $response->assertSee('108');
        $response->assertSee('KEHADIRAN HARI INI');
        $response->assertSee('96.8%');
        $response->assertSee('KAMAR ASRAMA');
        $response->assertSee('10');
        $response->assertSee('E-PERIZINAN');
        $response->assertSee('2');

        // Charts
        $response->assertSee('Rata-Rata Distribusi Santri per Program');
        $response->assertSee('TanStack Charts');
        $response->assertSee('Pie Chart - Interactive');
        $response->assertSee('shadcn/ui');

        // Bottom Sections
        $response->assertSee('Pendaftaran & Aktivasi Santri Terbaru', false);
        $response->assertSee('Randi Pangalila Putra');
        $response->assertSee('Integrasi Gerbang & M2M API', false);
        $response->assertSee('ACTIVE (SHA256)');
    }
}
