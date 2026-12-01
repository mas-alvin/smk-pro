<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KesiswaanPresensiPengaturanTest extends TestCase
{
    /**
     * Test Kesiswaan routes render successfully via Inertia.
     */
    public function test_kesiswaan_routes_render_successfully(): void
    {
        $this->get('/kesiswaan/perizinan')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Kesiswaan/Perizinan')
                ->has('stats')
                ->has('permissions')
                ->where('permissions.0.student_name', 'Randi Pangalila Putra')
            );

        $perizinanJsx = file_get_contents(resource_path('js/pages/Kesiswaan/Perizinan.jsx'));
        $this->assertNotFalse($perizinanJsx);
        $this->assertStringContainsString('+ Tambah Perizinan', $perizinanJsx);

        $this->get('/kesiswaan/takzir')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Kesiswaan/Takzir')
                ->has('stats')
                ->has('violations')
                ->where('violations.0.student_name', 'Ahmad Raziqin')
            );

        $this->get('/kesiswaan/asrama')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Kesiswaan/Asrama')
                ->has('stats')
                ->has('dormitories')
                ->where('dormitories.0.room_name', 'Kamar 01 - Abu Bakar Ash-Shiddiq')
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
                ->has('stats')
                ->has('records')
                ->has('dormResidents')
                ->where('records.0.gate', 'Gate Utama Putra #01')
            );

        $this->get('/presensi/gate')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Presensi/TerminalGate')
                ->has('terminals')
                ->has('recentTaps')
                ->where('terminals.0.code', 'GATE-PTRA-01')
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
                ->has('campuses')
                ->has('units')
                ->where('campuses.0.name', 'Kampus Putra (Pondok & SMK)')
            );

        $this->get('/pengaturan/satelit')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Pengaturan/Satelit')
                ->has('applications')
                ->where('applications.0.client_id', 'smk-gate-att-prod-2026')
            );

        $this->get('/pengaturan/setting')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Pengaturan/Setting')
                ->has('settings')
                ->where('settings.gate_open_time', '05:30')
                ->where('settings.academic_year', '2026/2027')
            );

        $this->get('/setting')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Pengaturan/Setting')
            );
    }

    /**
     * Test shared Inertia props include user profile for sidebar.
     */
    public function test_sidebar_contains_user_profile(): void
    {
        $this->get('/admin/dashboard')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->where('auth.user.name', 'Super Admin')
                ->where('auth.user.role', 'Administrator Pusat')
                ->where('auth.user.initials', 'SA')
            );
    }
}
