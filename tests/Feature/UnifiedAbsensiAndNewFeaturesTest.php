<?php

namespace Tests\Feature;

use Tests\TestCase;

class UnifiedAbsensiAndNewFeaturesTest extends TestCase
{
    public function test_enhanced_kalender_akademik_supports_date_ranges_and_class_or_major_targets(): void
    {
        $this->get('/akademik/kalender')
            ->assertStatus(200)
            ->assertDontSee('Lainnya')
            ->assertSee('Kalender Akademik')
            ->assertSee('Praktik Kerja Lapangan (PKL / Magang) Industri TI')
            ->assertSee('Semua Kelas &amp; Jurusan', false)
            ->assertSee('Jurusan: XII RPL &amp; XII TKJ', false)
            ->assertSee('Rombel: XI TB 1', false)
            ->assertSee('+ Tambah Agenda')
            ->assertSee('Terapkan Agenda Pada')
            ->assertSee('Sebelumnya')
            ->assertSee('Selanjutnya');
    }

    public function test_presensi_otomatis_page_renders_special_schedule_rules_and_forever_mode(): void
    {
        $this->get('/presensi/otomatis')
            ->assertStatus(200)
            ->assertDontSee('Lainnya')
            ->assertSee('Presensi Otomatis (Jadwal Khusus)')
            ->assertSee('Piket Dapur Pesantren')
            ->assertSee('Terus-Menerus (Tanpa Batas)')
            ->assertSee('Pilih Hari Berlaku')
            ->assertSee('+ Tambah Presensi Otomatis')
            ->assertSee('Sebelumnya')
            ->assertSee('Selanjutnya');
    }

    public function test_jadwal_presensi_page_renders_min_max_checkin_and_checkout_rules(): void
    {
        $this->get('/presensi/jadwal')
            ->assertStatus(200)
            ->assertDontSee('Lainnya')
            ->assertSee('Jadwal Presensi &amp; Batas Jam Check-In / Check-Out', false)
            ->assertSee('MINIMAL BUKA CHECK-IN')
            ->assertSee('06:30')
            ->assertSee('07:00')
            ->assertSee('07:30')
            ->assertSee('BATAS MAKSIMAL CHECK-OUT')
            ->assertSee('Simulasi Uji Aturan Jam Presensi')
            ->assertSee('Sebelumnya')
            ->assertSee('Selanjutnya');
    }

    public function test_prestasi_and_pelanggaran_points_page_renders(): void
    {
        $this->get('/kesiswaan/prestasi')
            ->assertStatus(200)
            ->assertDontSee('Lainnya')
            ->assertSee('Prestasi &amp; Pelanggaran Siswa', false)
            ->assertSee('+ Catat Prestasi (+ Poin)')
            ->assertSee('+ Catat Pelanggaran (- Poin)')
            ->assertSee('+50 Poin')
            ->assertSee('-25 Poin')
            ->assertSee('Rekap Poin per Siswa')
            ->assertSee('Katalog Bobot Poin')
            ->assertSee('Sebelumnya')
            ->assertSee('Selanjutnya');
    }

    public function test_migrated_attendance_rfid_mapel_and_notifikasi_pages_render_inside_smk_pro(): void
    {
        foreach ([
            '/presensi/siswa' => 'Presensi Siswa',
            '/presensi/guru' => 'Presensi Guru &amp; Staf Multi-Lokasi',
            '/presensi/mapel' => 'Absensi &amp; Jurnal Mata Pelajaran',
            '/presensi/rfid' => 'Presensi RFID Gerbang',
            '/presensi/notifikasi' => 'Notifikasi Wali &amp; Pesan',
        ] as $url => $title) {
            $html = $this->get($url)
                ->assertStatus(200)
                ->assertDontSee('Lainnya')
                ->assertSee($title, false)
                ->assertSee('Sebelumnya')
                ->assertSee('Selanjutnya')
                ->getContent();

            preg_match('/<main\b[^>]*>(.*?)<\/main>/s', $html, $mainMatch);
            $this->assertNotEmpty($mainMatch);
            $this->assertStringNotContainsString('border-b border-slate-200 flex items-center gap-1 overflow-x-auto', $mainMatch[0]);
        }

        $this->get('/presensi/mapel/MKB-RPL-01')
            ->assertStatus(200)
            ->assertSee('Matriks Kehadiran Siswa (16 Rencana Tatap Muka)')
            ->assertSee('/presensi/mapel/MKB-RPL-01/pertemuan/12');

        $this->get('/presensi/mapel/MKB-RPL-01/pertemuan/12')
            ->assertStatus(200)
            ->assertSee('Ambil Data Tap Gerbang Hari Ini')
            ->assertSee('OTOMATIS ALPA (BELUM TAP)')
            ->assertSee('Jurnal Pertemuan Mata Pelajaran')
            ->assertSee('Sebelumnya')
            ->assertSee('Selanjutnya');
    }
}
