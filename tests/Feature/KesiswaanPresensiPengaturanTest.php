<?php

namespace Tests\Feature;

use Tests\TestCase;

class KesiswaanPresensiPengaturanTest extends TestCase
{
    /**
     * Test Kesiswaan routes render successfully.
     */
    public function test_kesiswaan_routes_render_successfully(): void
    {
        $response = $this->get('/kesiswaan/perizinan');
        $response->assertStatus(200);
        $response->assertSee('E-Perizinan');
        $response->assertSee('Randi Pangalila Putra');
        $response->assertDontSee('Gate Attendance Automation');

        $response = $this->get('/kesiswaan/takzir');
        $response->assertStatus(200);
        $response->assertSee('Pelanggaran');
        $response->assertSee('Disiplin');
        $response->assertSee('Ahmad Raziqin');

        $response = $this->get('/kesiswaan/asrama');
        $response->assertStatus(200);
        $response->assertSee('Asrama');
        $response->assertSee('Kamar 01 - Abu Bakar Ash-Shiddiq');
    }

    /**
     * Test Presensi routes render successfully.
     */
    public function test_presensi_routes_render_successfully(): void
    {
        $response = $this->get('/presensi');
        $response->assertStatus(200);
        $response->assertSee('Monitoring Presensi');
        $response->assertSee('Gate Utama Putra #01');

        $response = $this->get('/presensi/gate');
        $response->assertStatus(200);
        $response->assertSee('Terminal Gerbang');
        $response->assertSee('GATE-PTRA-01');
    }

    /**
     * Test Pengaturan routes render successfully.
     */
    public function test_pengaturan_routes_render_successfully(): void
    {
        $response = $this->get('/pengaturan/lembaga');
        $response->assertStatus(200);
        $response->assertSee('Lembaga');
        $response->assertSee('Kampus Putra');
        $response->assertSee('SMK Al-Mujtama');

        $response = $this->get('/pengaturan/satelit');
        $response->assertStatus(200);
        $response->assertSee('Aplikasi Satelit');
        $response->assertSee('smk_attendance');
        $response->assertSee('OAuth 2.0');

        $response = $this->get('/pengaturan/setting');
        $response->assertStatus(200);
        $response->assertSee('Pengaturan Sistem');
        $response->assertSee('Jam Buka Gerbang Pagi');
        $response->assertDontSee('Core Preferences');

        // Alias /setting
        $response = $this->get('/setting');
        $response->assertStatus(200);
    }

    /**
     * Test user profile exists in sidebar HTML.
     */
    public function test_sidebar_contains_user_profile(): void
    {
        $response = $this->get('/admin/dashboard');
        $response->assertStatus(200);
        $response->assertSee('Super Admin');
        $response->assertSee('Administrator Pusat');
    }
}
