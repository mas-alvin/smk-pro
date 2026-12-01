<?php

use App\Http\Controllers\AkademikController;
use App\Http\Controllers\CivitasController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\KesiswaanController;
use App\Http\Controllers\PengaturanController;
use App\Http\Controllers\PresensiController;
use Illuminate\Support\Facades\Route;

// Dashboard Utama
Route::get('/', [DashboardController::class, 'index'])->name('home');
Route::get('/admin/dashboard', [DashboardController::class, 'index'])->name('admin.dashboard');

// Modul SMK Akademik (Fokus Murni Transaksi: Jadwal, Rombel, Mapel, Kalender)
Route::prefix('akademik')->name('akademik.')->group(function () {
    Route::get('/', [AkademikController::class, 'jadwal'])->name('index');
    Route::get('/jadwal', [AkademikController::class, 'jadwal'])->name('jadwal');
    Route::get('/rombel', [AkademikController::class, 'rombel'])->name('rombel');
    Route::get('/mapel', [AkademikController::class, 'mapel'])->name('mapel');
    Route::get('/kalender', [AkademikController::class, 'kalender'])->name('kalender');
    Route::get('/sesi', [AkademikController::class, 'jadwal'])->name('sesi'); // Alias redirect to jadwal
});

// Modul Manajemen Pengguna & Civitas (Data Center)
Route::prefix('civitas')->name('civitas.')->group(function () {
    // 1. Siswa
    Route::get('/siswa', [CivitasController::class, 'siswa'])->name('siswa.index');
    Route::get('/siswa/rfid', [CivitasController::class, 'siswaRfid'])->name('siswa.rfid');
    Route::get('/siswa/mutasi', [CivitasController::class, 'siswaMutasi'])->name('siswa.mutasi');
    Route::get('/siswa/{id}', [CivitasController::class, 'siswaShow'])->name('siswa.show');

    // 2. Guru & Asatidz
    Route::get('/guru', [CivitasController::class, 'guru'])->name('guru.index');
    Route::get('/guru/penugasan', [CivitasController::class, 'guruPenugasan'])->name('guru.penugasan');
    Route::get('/guru/wali-bk', [CivitasController::class, 'guruWaliBk'])->name('guru.wali-bk');

    // 3. Pengurus & Staf
    Route::get('/staf', [CivitasController::class, 'staf'])->name('staf.index');
});

// Modul Kesiswaan & Kedisiplinan
Route::prefix('kesiswaan')->name('kesiswaan.')->group(function () {
    Route::get('/', [KesiswaanController::class, 'perizinan'])->name('index');
    Route::get('/perizinan', [KesiswaanController::class, 'perizinan'])->name('perizinan');
    Route::get('/prestasi', [KesiswaanController::class, 'prestasi'])->name('prestasi');
    Route::get('/prestasi/kategori', [KesiswaanController::class, 'prestasiKategori'])->name('prestasi.kategori');
    Route::get('/prestasi/peringkat', [KesiswaanController::class, 'prestasiPeringkat'])->name('prestasi.peringkat');
    Route::get('/pelanggaran', [KesiswaanController::class, 'pelanggaran'])->name('pelanggaran');
    Route::get('/takzir', [KesiswaanController::class, 'takzir'])->name('takzir');
    Route::get('/asrama', [KesiswaanController::class, 'asrama'])->name('asrama');
});

// Modul Presensi Terpadu, RFID Gerbang & Otomatisasi
Route::prefix('presensi')->name('presensi.')->group(function () {
    Route::get('/', [PresensiController::class, 'index'])->name('index');
    Route::get('/siswa', [PresensiController::class, 'siswa'])->name('siswa');
    Route::get('/guru', [PresensiController::class, 'guru'])->name('guru');
    Route::get('/mapel', [PresensiController::class, 'mapel'])->name('mapel');
    Route::get('/mapel/{code}', [PresensiController::class, 'mapelShow'])->name('mapel.show');
    Route::get('/mapel/{code}/pertemuan/{meeting}', [PresensiController::class, 'mapelMeeting'])->name('mapel.meeting');
    Route::get('/rfid', [PresensiController::class, 'rfid'])->name('rfid');
    Route::get('/gate', [PresensiController::class, 'gate'])->name('gate');
    Route::get('/otomatis', [PresensiController::class, 'otomatis'])->name('otomatis');
    Route::get('/jadwal', [PresensiController::class, 'jadwal'])->name('jadwal');
    Route::get('/notifikasi', [PresensiController::class, 'notifikasi'])->name('notifikasi');
});

// Modul Pengaturan & Master Sistem
Route::prefix('pengaturan')->name('pengaturan.')->group(function () {
    Route::get('/', [PengaturanController::class, 'setting'])->name('index');
    Route::get('/lembaga', [PengaturanController::class, 'lembaga'])->name('lembaga');
    Route::get('/satelit', [PengaturanController::class, 'satelit'])->name('satelit');
    Route::get('/rbac', [PengaturanController::class, 'rbac'])->name('rbac');
    Route::get('/setting', [PengaturanController::class, 'setting'])->name('setting');
});

// Direct alias routes for quick navigation
Route::get('/siswa', [CivitasController::class, 'siswa']);
Route::get('/guru', [CivitasController::class, 'guru']);
Route::get('/staf', [CivitasController::class, 'staf']);
Route::get('/setting', [PengaturanController::class, 'setting']);

// Admin Alias Routes
Route::prefix('admin/akademik')->group(function () {
    Route::get('/', [AkademikController::class, 'jadwal']);
    Route::get('/jadwal', [AkademikController::class, 'jadwal']);
    Route::get('/rombel', [AkademikController::class, 'rombel']);
    Route::get('/mapel', [AkademikController::class, 'mapel']);
    Route::get('/kalender', [AkademikController::class, 'kalender']);
});
