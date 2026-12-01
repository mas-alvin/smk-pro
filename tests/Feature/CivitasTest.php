<?php

namespace Tests\Feature;

use Tests\TestCase;

class CivitasTest extends TestCase
{
    /**
     * Test that Daftar Siswa Aktif renders successfully.
     */
    public function test_siswa_index_renders_successfully(): void
    {
        $response = $this->get('/civitas/siswa');

        $response->assertStatus(200);
        $response->assertSee('Direktori Siswa');
        $response->assertSee('Daftar Induk Siswa');
        $response->assertSee('TOTAL SISWA AKTIF');
        $response->assertSee('542');
        $response->assertSee('Randi Pangalila Putra');
        $response->assertSee('Salsa Bila Ramadhani');
        $response->assertSee('Tambah Siswa');
        $response->assertDontSee('Mukim (Pondok)');
    }

    /**
     * Test that Detail Siswa view renders with back button and 4-level breadcrumb.
     */
    public function test_siswa_detail_renders_successfully(): void
    {
        $response = $this->get('/civitas/siswa/sis-001');

        $response->assertStatus(200);
        $response->assertSee('Randi Pangalila Putra');
        $response->assertSee('Kembali ke daftar');
        $response->assertSee('Direktori Siswa');
        $response->assertSee('Manajemen Siswa');
    }

    /**
     * Test that Kartu Pintar RFID view renders successfully.
     */
    public function test_siswa_rfid_renders_successfully(): void
    {
        $response = $this->get('/civitas/siswa/rfid');

        $response->assertStatus(200);
        $response->assertSee('Kartu RFID');
        $response->assertSee('Daftar Kartu RFID Terdaftar');
        $response->assertSee('E2:80:68:5A');
        $response->assertSee('Gate Utama Putra');
        $response->assertSee('Tautkan Kartu Baru');
    }

    /**
     * Test that Mutasi Siswa & Tracer Alumni renders successfully.
     */
    public function test_siswa_mutasi_renders_successfully(): void
    {
        $response = $this->get('/civitas/siswa/mutasi');

        $response->assertStatus(200);
        $response->assertSee('Tracer Study & Rekapitulasi Alumni Lulusan', false);
        $response->assertSee('Riwayat Mutasi Siswa');
        $response->assertSee('Fahmi Ahmad Maulana');
        $response->assertSee('168 Alumni');
    }

    /**
     * Test that Data Induk Pendidik renders successfully.
     */
    public function test_guru_index_renders_successfully(): void
    {
        $response = $this->get('/civitas/guru');

        $response->assertStatus(200);
        $response->assertSee('Daftar Pendidik, Guru Produktif & Asatidz');
        $response->assertSee('Ahmad Fauzi, S.Kom., M.T.');
        $response->assertSee('Budi Santoso, S.T.');
        $response->assertSee('Pemrograman Web');
    }

    /**
     * Test that Penugasan Kampus (Multi-lokasi) renders successfully.
     */
    public function test_guru_penugasan_renders_successfully(): void
    {
        $response = $this->get('/civitas/guru/penugasan');

        $response->assertStatus(200);
        $response->assertSee('Prinsip Penugasan Multi-Lokasi Guru');
        $response->assertSee('Sesi Pagi (Slot 1)');
        $response->assertSee('Sesi Siang (Slot 2)');
    }

    /**
     * Test that Wali Kelas & BK renders successfully.
     */
    public function test_guru_wali_bk_renders_successfully(): void
    {
        $response = $this->get('/civitas/guru/wali-bk');

        $response->assertStatus(200);
        $response->assertSee('Penetapan Wali Kelas');
        $response->assertSee('X RPL 1');
        $response->assertSee('Konselor BP / BK');
    }

    /**
     * Test that Pengurus & Staf renders successfully.
     */
    public function test_staf_index_renders_successfully(): void
    {
        $response = $this->get('/civitas/staf');

        $response->assertStatus(200);
        $response->assertSee('Daftar Tenaga Kependidikan, Tim IT & Pengurus Asrama');
        $response->assertSee('H. Mulyadi, S.E.');
        $response->assertSee('Operator Terminal Gate RFID');
    }

    /**
     * Test that quick alias routes resolve successfully.
     */
    public function test_quick_alias_routes_resolve_successfully(): void
    {
        $this->get('/siswa')->assertStatus(200);
        $this->get('/guru')->assertStatus(200);
        $this->get('/staf')->assertStatus(200);
    }
}
