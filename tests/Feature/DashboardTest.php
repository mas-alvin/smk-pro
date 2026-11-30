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
        $response->assertSee('Dashboard Pesantren');
        $response->assertSee('E-Al-Mujtama', false);
        $response->assertSee('TOTAL SANTRI AKTIF');
    }

    /**
     * Test that /admin/dashboard loads and displays all core widgets and sections.
     */
    public function test_admin_dashboard_renders_all_widgets_and_data(): void
    {
        $response = $this->get('/admin/dashboard');

        $response->assertStatus(200);

        // Header & Branding
        $response->assertSee('Dashboard Pesantren');
        $response->assertSee('Pusat monitoring ekosistem santri');
        $response->assertSee('T.A: Semua Tahun Ajaran');
        $response->assertSee('Kelola Santri');
        $response->assertSee('Verifikasi PSB');

        // Metric Cards
        $response->assertSee('TOTAL SANTRI AKTIF');
        $response->assertSee('108');
        $response->assertSee('PENDAFTAR PSB');
        $response->assertSee('4');
        $response->assertSee('KAMAR ASRAMA');
        $response->assertSee('10');
        $response->assertSee('E-PERIZINAN KELUAR');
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
