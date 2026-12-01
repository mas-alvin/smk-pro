<?php

namespace Tests\Feature;

use Tests\TestCase;

class AkademikTest extends TestCase
{
    /**
     * Test that the /akademik portal loads successfully with scheduling & curriculum master.
     */
    public function test_akademik_portal_renders_successfully(): void
    {
        $response = $this->get('/akademik');

        $response->assertStatus(200);

        // Header & Title (consistent naming, zero technical badges)
        $response->assertSee('Jadwal Pelajaran');
        $response->assertDontSee('Module: Academic 2.0');

        // Metrics
        $response->assertSee('TOTAL KELAS');
        $response->assertSee('18');
        $response->assertSee('MATA PELAJARAN');
        $response->assertSee('34');
        $response->assertSee('GURU PENGAMPU');
        $response->assertSee('28');
        $response->assertSee('JADWAL MINGGUAN');
        $response->assertSee('72');

        // Scheduling Content
        $response->assertSee('Master Matriks Jadwal Mingguan KBM');
        $response->assertSee('Filter Kelas');
        $response->assertSee('Pemrograman Web');
        $response->assertSee('Administrasi Server');
        $response->assertSee('Matematika Terapan');
    }

    /**
     * Test that each specific academic sub-route renders its dedicated view.
     */
    public function test_all_akademik_sub_routes_render_successfully(): void
    {
        // 1. Jadwal Mingguan (Primary)
        $jadwalResponse = $this->get('/akademik/jadwal');
        $jadwalResponse->assertStatus(200);
        $jadwalResponse->assertSee('Master Matriks Jadwal Mingguan KBM');
        $jadwalResponse->assertSee('Filter Kelas');

        // 2. Rombel
        $rombelResponse = $this->get('/akademik/rombel');
        $rombelResponse->assertStatus(200);
        $rombelResponse->assertSee('Daftar Rombongan Belajar (Rombel)');
        $rombelResponse->assertSee('+ Tambah Rombel');

        // 3. Mapel / Kurikulum
        $mapelResponse = $this->get('/akademik/mapel');
        $mapelResponse->assertStatus(200);
        $mapelResponse->assertSee('Mata Pelajaran');
        $mapelResponse->assertSee('Guru Pengampu');
        $mapelResponse->assertSee('+ Tambah Mapel');

        // 4. Kalender Akademik
        $kalenderResponse = $this->get('/akademik/kalender');
        $kalenderResponse->assertStatus(200);
        $kalenderResponse->assertSee('Kalender Akademik');
        $kalenderResponse->assertSee('+ Tambah Agenda');
    }

    /**
     * Test that /admin/akademik also resolves correctly.
     */
    public function test_admin_akademik_alias_resolves_successfully(): void
    {
        $response = $this->get('/admin/akademik');

        $response->assertStatus(200);
        $response->assertSee('SMK Akademik');
        $response->assertSee('Master Matriks Jadwal Mingguan KBM');
    }
}
