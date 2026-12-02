<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CivitasTest extends TestCase
{
    /**
     * Test that Daftar Siswa Aktif renders via Inertia with Redux state.
     */
    public function test_siswa_index_renders_successfully(): void
    {
        $this->get('/civitas/siswa')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Siswa/Index')
            );

        $siswaJsx = file_get_contents(resource_path('js/pages/Civitas/Siswa/Index.jsx'));
        $civitasSliceJs = file_get_contents(resource_path('js/store/slices/civitasSlice.js'));
        $this->assertNotFalse($siswaJsx);
        $this->assertNotFalse($civitasSliceJs);
        $this->assertStringContainsString('useSelector', $siswaJsx);
        $this->assertStringContainsString('Buku Induk ${labelStudent} Terpadu', $siswaJsx);
        $this->assertStringContainsString('Tambah {labelStudent}', $siswaJsx);
        $this->assertStringContainsString('Putra / Putri', $siswaJsx);
        $this->assertStringNotContainsString('Status Santri / Asrama', $siswaJsx);
        $this->assertStringNotContainsString('label="NIS"', $siswaJsx);
        $this->assertStringContainsString('Randi Pangalila Putra', $civitasSliceJs);
        $this->assertStringContainsString('Salsa Bila Ramadhani', $civitasSliceJs);
    }

    /**
     * Test that Detail Siswa renders with studentId param, two-column Tabs, and no StatCards.
     */
    public function test_siswa_detail_renders_successfully(): void
    {
        $this->get('/civitas/siswa/sis-001')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Siswa/Show')
                ->where('studentId', 'sis-001')
            );

        $showJsx = file_get_contents(resource_path('js/pages/Civitas/Siswa/Show.jsx'));
        $this->assertNotFalse($showJsx);
        $this->assertStringContainsString('Kembali ke Direktori Siswa', $showJsx);
        $this->assertStringContainsString('<Tabs', $showJsx);
        $this->assertStringNotContainsString('StatCard', $showJsx);
    }

    /**
     * Test that Kartu Pintar RFID renders via Inertia.
     */
    public function test_siswa_rfid_renders_successfully(): void
    {
        $this->get('/civitas/siswa/rfid')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Siswa/Rfid')
            );

        $civitasSliceJs = file_get_contents(resource_path('js/store/slices/civitasSlice.js'));
        $this->assertNotFalse($civitasSliceJs);
        $this->assertStringContainsString('E2:80:68:5A', $civitasSliceJs);
        $this->assertStringContainsString('Gate Utama Putra (Inbound-01)', $civitasSliceJs);
    }

    /**
     * Test that Mutasi Siswa & Tracer Alumni renders via Inertia.
     */
    public function test_siswa_mutasi_renders_successfully(): void
    {
        $this->get('/civitas/siswa/mutasi')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Siswa/Mutasi')
            );
    }

    /**
     * Test that Data Induk Pendidik renders via Inertia.
     */
    public function test_guru_index_renders_successfully(): void
    {
        $this->get('/civitas/guru')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Guru/Index')
            );

        $guruIndexJsx = file_get_contents(resource_path('js/pages/Civitas/Guru/Index.jsx'));
        $this->assertNotFalse($guruIndexJsx);
        $this->assertStringContainsString('Tambah Guru', $guruIndexJsx);
        $this->assertStringContainsString('GURU KEJURUAN PRODUKTIF', $guruIndexJsx);
        $this->assertStringContainsString('WALI KELAS & KONSELOR BK', $guruIndexJsx);
    }

    /**
     * Test that Detail Guru renders with teacherId param, Tabs, and no StatCards.
     */
    public function test_guru_detail_renders_successfully(): void
    {
        $this->get('/civitas/guru/gur-001')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Guru/Show')
                ->where('teacherId', 'gur-001')
            );

        $guruShowJsx = file_get_contents(resource_path('js/pages/Civitas/Guru/Show.jsx'));
        $this->assertNotFalse($guruShowJsx);
        $this->assertStringContainsString('Kembali ke Direktori Guru', $guruShowJsx);
        $this->assertStringContainsString('<Tabs', $guruShowJsx);
        $this->assertStringNotContainsString('StatCard', $guruShowJsx);
    }

    /**
     * Test that Mutasi Siswa page includes recording modal & Redux mutation support.
     */
    public function test_siswa_mutasi_supports_recording_mutations(): void
    {
        $mutasiJsx = file_get_contents(resource_path('js/pages/Civitas/Siswa/Mutasi.jsx'));
        $this->assertNotFalse($mutasiJsx);
        $this->assertStringContainsString('Catat Mutasi Siswa', $mutasiJsx);
        $this->assertStringContainsString('addMutation', $mutasiJsx);
    }

    /**
     * Test that Penugasan Unit & Lokasi (SMK Putra & Putri) renders via Inertia.
     */
    public function test_guru_penugasan_renders_successfully(): void
    {
        $this->get('/civitas/guru/penugasan')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Guru/Penugasan')
            );

        $penugasanJsx = file_get_contents(resource_path('js/pages/Civitas/Guru/Penugasan.jsx'));
        $this->assertNotFalse($penugasanJsx);
        $this->assertStringContainsString('Penugasan Unit & Lokasi', $penugasanJsx);
        $this->assertStringNotContainsString('Penugasan Kampus', $penugasanJsx);
        $this->assertStringNotContainsString('SMP', $penugasanJsx);
    }

    /**
     * Test that Wali Kelas & BK plotting renders via Inertia.
     */
    public function test_guru_wali_bk_renders_successfully(): void
    {
        $this->get('/civitas/guru/wali-bk')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Guru/WaliBk')
            );

        $waliBkJsx = file_get_contents(resource_path('js/pages/Civitas/Guru/WaliBk.jsx'));
        $this->assertNotFalse($waliBkJsx);
        $this->assertStringContainsString('Plotting Wali Kelas', $waliBkJsx);
        $this->assertStringContainsString('saveWaliPlotting', $waliBkJsx);
    }

    /**
     * Test that Pengurus & Staf renders without Asrama terminology via Inertia.
     */
    public function test_staf_index_renders_successfully(): void
    {
        $this->get('/civitas/staf')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Staf/Index')
            );

        $stafJsx = file_get_contents(resource_path('js/pages/Civitas/Staf/Index.jsx'));
        $this->assertNotFalse($stafJsx);
        $this->assertStringNotContainsStringIgnoringCase('asrama', $stafJsx);
        $this->assertStringContainsString('Tambah Staf', $stafJsx);
        $this->assertStringContainsString('addStaff', $stafJsx);

        $guruIndexJsx = file_get_contents(resource_path('js/pages/Civitas/Guru/Index.jsx'));
        $this->assertNotFalse($guruIndexJsx);
        $this->assertStringNotContainsString('NIY', $guruIndexJsx);
        $this->assertStringNotContainsString('Homebase', $guruIndexJsx);

        $rfidJsx = file_get_contents(resource_path('js/pages/Civitas/Siswa/Rfid.jsx'));
        $this->assertNotFalse($rfidJsx);
        $this->assertStringNotContainsString('Tipe Chip RFID', $rfidJsx);
        $this->assertStringNotContainsString('Terminal Gate yang Diizinkan', $rfidJsx);

        $kenaikanJsx = file_get_contents(resource_path('js/pages/Akademik/KenaikanKelulusan.jsx'));
        $this->assertNotFalse($kenaikanJsx);
        $this->assertStringContainsString('Filter Jurusan Kelas XII', $kenaikanJsx);
        $this->assertStringContainsString('Pilih Semua XII', $kenaikanJsx);
    }

    /**
     * Test that quick alias routes resolve successfully.
     */
    public function test_quick_alias_routes_resolve_successfully(): void
    {
        $this->get('/siswa')->assertStatus(200)->assertInertia(fn (Assert $p): Assert => $p->component('Civitas/Siswa/Index'));
        $this->get('/guru')->assertStatus(200)->assertInertia(fn (Assert $p): Assert => $p->component('Civitas/Guru/Index'));
        $this->get('/staf')->assertStatus(200)->assertInertia(fn (Assert $p): Assert => $p->component('Civitas/Staf/Index'));
    }
}
