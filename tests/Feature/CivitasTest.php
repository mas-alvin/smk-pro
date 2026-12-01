<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CivitasTest extends TestCase
{
    /**
     * Test that Daftar Siswa Aktif renders via Inertia.
     */
    public function test_siswa_index_renders_successfully(): void
    {
        $this->get('/civitas/siswa')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Siswa/Index')
                ->where('stats.total_siswa', 542)
                ->has('students')
                ->where('students.0.name', 'Randi Pangalila Putra')
                ->where('students.1.name', 'Salsa Bila Ramadhani')
            );

        $siswaJsx = file_get_contents(resource_path('js/pages/Civitas/Siswa/Index.jsx'));
        $this->assertNotFalse($siswaJsx);
        $this->assertStringContainsString('Buku Induk ${labelStudent} Terpadu', $siswaJsx);
        $this->assertStringContainsString('+ Tambah {labelStudent}', $siswaJsx);
        $this->assertStringNotContainsString('Mukim (Pondok)', $siswaJsx);
    }

    /**
     * Test that Detail Siswa renders with student props and back navigation.
     */
    public function test_siswa_detail_renders_successfully(): void
    {
        $this->get('/civitas/siswa/sis-001')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Siswa/Show')
                ->where('student.id', 'sis-001')
                ->where('student.name', 'Randi Pangalila Putra')
            );

        $showJsx = file_get_contents(resource_path('js/pages/Civitas/Siswa/Show.jsx'));
        $this->assertNotFalse($showJsx);
        $this->assertStringContainsString('Kembali ke Direktori Siswa', $showJsx);
        $this->assertStringContainsString('Direktori Siswa', $showJsx);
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
                ->has('cards')
                ->where('cards.0.uid', 'E2:80:68:5A')
                ->where('cards.0.terminal', 'Gate Utama Putra (Inbound-01)')
            );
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
                ->has('mutations')
                ->has('alumniHighlights')
                ->where('mutations.0.name', 'Fahmi Ahmad Maulana')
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
                ->has('teachers')
                ->where('teachers.0.name', 'Ahmad Fauzi, S.Kom., M.T.')
                ->where('teachers.1.name', 'Budi Santoso, S.T.')
            );
    }

    /**
     * Test that Penugasan Kampus (Multi-lokasi) renders via Inertia.
     */
    public function test_guru_penugasan_renders_successfully(): void
    {
        $this->get('/civitas/guru/penugasan')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Guru/Penugasan')
                ->has('assignments')
                ->has('stats')
            );
    }

    /**
     * Test that Wali Kelas & BK renders via Inertia.
     */
    public function test_guru_wali_bk_renders_successfully(): void
    {
        $this->get('/civitas/guru/wali-bk')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Guru/WaliBk')
                ->has('waliClasses')
                ->where('waliClasses.0.class', 'X RPL 1')
            );
    }

    /**
     * Test that Pengurus & Staf renders via Inertia.
     */
    public function test_staf_index_renders_successfully(): void
    {
        $this->get('/civitas/staf')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Civitas/Staf/Index')
                ->has('staffMembers')
                ->where('staffMembers.0.name', 'H. Mulyadi, S.E.')
                ->where('staffMembers.1.role', 'Admin Sistem & API Gateway')
            );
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
