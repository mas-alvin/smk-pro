<?php

namespace Tests\Feature;

use Tests\TestCase;

class AkademikTest extends TestCase
{
    /**
     * Test that the /akademik portal loads successfully with all primary widgets.
     */
    public function test_akademik_portal_renders_successfully(): void
    {
        $response = $this->get('/akademik');

        $response->assertStatus(200);

        // Header & Title
        $response->assertSee('SMK Akademik');
        $response->assertSee('Module: Academic 2.0');

        // Metrics
        $response->assertSee('TOTAL KELAS');
        $response->assertSee('18');
        $response->assertSee('MATA PELAJARAN');
        $response->assertSee('34');
        $response->assertSee('SESI KBM HARI INI');
        $response->assertSee('12');
        $response->assertSee('KETERISIAN JURNAL');
        $response->assertSee('94.2%');

        // Tabs
        $response->assertSee('Sesi KBM');
        $response->assertSee('Jadwal Mingguan');
        $response->assertSee('Kelas');
        $response->assertSee('Kurikulum');

        // Teaching Sessions
        $response->assertSee('Pemrograman Web');
        $response->assertSee('XII RPL 1');
        $response->assertSee('Ahmad Fauzi, S.Kom');
        $response->assertSee('Administrasi Sistem Jaringan');

        // RFID Integration & Verification Button
        $response->assertSee('Ambil Status Kehadiran Siswa');
        $response->assertSee('Randi Pangalila Putra');
        $response->assertSee('Muhammad Zaky Al-Faruq');
        $response->assertSee('TUGAS_LUAR');
    }

    /**
     * Test that /admin/akademik also resolves correctly.
     */
    public function test_admin_akademik_alias_resolves_successfully(): void
    {
        $response = $this->get('/admin/akademik');

        $response->assertStatus(200);
        $response->assertSee('SMK Akademik');
    }
}
