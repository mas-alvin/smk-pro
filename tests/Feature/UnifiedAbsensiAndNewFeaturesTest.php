<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UnifiedAbsensiAndNewFeaturesTest extends TestCase
{
    use RefreshDatabase;

    public function test_enhanced_kalender_akademik_supports_date_ranges_and_class_or_major_targets(): void
    {
        $this->get('/akademik/kalender')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page->component('Akademik/Kalender'));

        $kalenderJsx = file_get_contents(resource_path('js/pages/Akademik/Kalender.jsx'));
        $academicSlice = file_get_contents(resource_path('js/store/slices/academicSlice.js'));
        $this->assertNotFalse($kalenderJsx);
        $this->assertNotFalse($academicSlice);
        $this->assertStringContainsString('Kalender Akademik', $kalenderJsx);
        $this->assertStringContainsString('Terapkan Agenda Pada', $kalenderJsx);
        $this->assertStringContainsString('Praktik Kerja Lapangan (PKL / Magang) Industri PPLG', $academicSlice);
        $this->assertStringContainsString('Semua Kelas & Jurusan', $academicSlice);
        $this->assertStringContainsString('Jurusan: XII PPLG (Putra & Putri)', $academicSlice);
        $this->assertStringContainsString('Rombel: XI TBS 1', $academicSlice);
    }

    public function test_presensi_otomatis_page_renders_special_schedule_rules_and_forever_mode(): void
    {
        $this->get('/presensi/otomatis')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page->component('Presensi/Otomatis'));

        $otomatisJsx = file_get_contents(resource_path('js/pages/Presensi/Otomatis.jsx'));
        $attendanceSlice = file_get_contents(resource_path('js/store/slices/attendanceSlice.js'));
        $this->assertNotFalse($otomatisJsx);
        $this->assertNotFalse($attendanceSlice);
        $this->assertStringContainsString('Presensi Otomatis (Jadwal Khusus)', $otomatisJsx);
        $this->assertStringContainsString('Terus-Menerus (Tanpa Batas)', $otomatisJsx);
        $this->assertStringContainsString('Pilih Hari Berlaku', $otomatisJsx);
        $this->assertStringContainsString('Piket Tata Laksana Lab RPL & Bengkel Pagi', $attendanceSlice);
    }

    public function test_jadwal_presensi_page_renders_min_max_checkin_and_checkout_rules(): void
    {
        $this->get('/presensi/jadwal')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page->component('Presensi/Jadwal'));

        $jadwalJsx = file_get_contents(resource_path('js/pages/Presensi/Jadwal.jsx'));
        $this->assertNotFalse($jadwalJsx);
        $this->assertStringContainsString('Jadwal Presensi & Batas Jam Check-In / Check-Out', $jadwalJsx);
        $this->assertStringContainsString('CHECK-IN TEPAT WAKTU', $jadwalJsx);
        $this->assertStringContainsString('BATAS TOLERANSI', $jadwalJsx);
        $this->assertStringContainsString('JENDELA CHECK-OUT', $jadwalJsx);
        $this->assertStringContainsString('Simulasi Uji Aturan Jam Presensi', $jadwalJsx);
    }

    public function test_prestasi_and_pelanggaran_points_page_renders(): void
    {
        $this->get('/kesiswaan/prestasi')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page->component('Kesiswaan/Prestasi'));

        $this->get('/kesiswaan/prestasi/kategori')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page->component('Kesiswaan/PrestasiKategori'));

        $this->get('/kesiswaan/prestasi/peringkat')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page->component('Kesiswaan/PrestasiPeringkat'));

        $this->get('/kesiswaan/pelanggaran')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page->component('Kesiswaan/Pelanggaran'));

        $this->get('/kesiswaan/pelanggaran/kategori')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page->component('Kesiswaan/PelanggaranKategori'));

        $this->get('/kesiswaan/pelanggaran/akumulasi')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page->component('Kesiswaan/PelanggaranAkumulasi'));

        $prestasiJsx = file_get_contents(resource_path('js/pages/Kesiswaan/Prestasi.jsx'));
        $prestasiKategoriJsx = file_get_contents(resource_path('js/pages/Kesiswaan/PrestasiKategori.jsx'));
        $pelanggaranJsx = file_get_contents(resource_path('js/pages/Kesiswaan/Pelanggaran.jsx'));
        $pelanggaranKategoriJsx = file_get_contents(resource_path('js/pages/Kesiswaan/PelanggaranKategori.jsx'));
        $this->assertNotFalse($prestasiJsx);
        $this->assertNotFalse($prestasiKategoriJsx);
        $this->assertNotFalse($pelanggaranJsx);
        $this->assertNotFalse($pelanggaranKategoriJsx);
        $this->assertStringContainsString('Riwayat Prestasi & Poin Apresiasi Siswa', $prestasiJsx);
        $this->assertStringContainsString('+ Catat Prestasi Siswa', $prestasiJsx);
        $this->assertStringContainsString('+ Tambah Kategori Prestasi', $prestasiKategoriJsx);
        $this->assertStringContainsString('Log Pelanggaran Siswa', $pelanggaranJsx);
        $this->assertStringContainsString('Catat Pelanggaran Siswa', $pelanggaranJsx);
        $this->assertStringContainsString('Tambah Kategori Pelanggaran', $pelanggaranKategoriJsx);
    }

    public function test_migrated_attendance_rfid_mapel_and_notifikasi_pages_render_inside_smk_pro(): void
    {
        foreach ([
            '/presensi/siswa' => 'Presensi/Siswa',
            '/presensi/guru' => 'Presensi/Guru',
            '/presensi/mapel' => 'Presensi/Mapel',
            '/presensi/timeline' => 'Presensi/Timeline',
            '/presensi/notifikasi' => 'Presensi/NotifikasiWali',
        ] as $url => $component) {
            $this->get($url)
                ->assertStatus(200)
                ->assertInertia(fn (Assert $page): Assert => $page->component($component));
        }

        $this->get('/presensi/mapel/MKB-RPL-01')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Presensi/MapelShow')
                ->where('code', 'MKB-RPL-01')
            );

        $this->get('/presensi/mapel/MKB-RPL-01/pertemuan/12')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Presensi/MapelMeeting')
                ->where('code', 'MKB-RPL-01')
                ->where('meetingNumber', 12)
            );

        $this->getJson('/presensi/timeline/data')
            ->assertOk()
            ->assertJsonStructure([
                'school' => ['name', 'address'],
                'server_time',
                'schedule' => ['rule_code', 'min_check_in', 'on_time_end', 'tolerance_end', 'max_check_in', 'min_check_out', 'max_check_out', 'next_open_at', 'next_open_label', 'is_holiday'],
                'stats',
                'timelines' => ['alpa', 'izin_sakit', 'tepat', 'toleransi', 'terlambat', 'auto', 'checked_in', 'checked_out', 'not_checked_out'],
            ]);
    }
}
