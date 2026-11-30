<?php

use App\Http\Controllers\AkademikController;
use App\Http\Controllers\CivitasController;
use App\Http\Controllers\DashboardController;
use Illuminate\Support\Facades\Route;

// Dashboard Utama
Route::get('/', [DashboardController::class, 'index'])->name('home');
Route::get('/admin/dashboard', [DashboardController::class, 'index'])->name('admin.dashboard');

// Modul SMK Akademik (Standard RESTful Routes)
Route::prefix('akademik')->name('akademik.')->group(function () {
    Route::get('/', [AkademikController::class, 'sesi'])->name('index');
    Route::get('/sesi', [AkademikController::class, 'sesi'])->name('sesi');
    Route::get('/jadwal', [AkademikController::class, 'jadwal'])->name('jadwal');
    Route::get('/rombel', [AkademikController::class, 'rombel'])->name('rombel');
    Route::get('/mapel', [AkademikController::class, 'mapel'])->name('mapel');
    Route::get('/kalender', [AkademikController::class, 'kalender'])->name('kalender');
});

// Modul Manajemen Pengguna & Civitas (Data Center)
Route::prefix('civitas')->name('civitas.')->group(function () {
    // 1. Siswa
    Route::get('/siswa', [CivitasController::class, 'siswa'])->name('siswa.index');
    Route::get('/siswa/rfid', [CivitasController::class, 'siswaRfid'])->name('siswa.rfid');
    Route::get('/siswa/mutasi', [CivitasController::class, 'siswaMutasi'])->name('siswa.mutasi');

    // 2. Guru & Asatidz
    Route::get('/guru', [CivitasController::class, 'guru'])->name('guru.index');
    Route::get('/guru/penugasan', [CivitasController::class, 'guruPenugasan'])->name('guru.penugasan');
    Route::get('/guru/wali-bk', [CivitasController::class, 'guruWaliBk'])->name('guru.wali-bk');

    // 3. Pengurus & Staf
    Route::get('/staf', [CivitasController::class, 'staf'])->name('staf.index');
});

// Direct alias routes for quick navigation
Route::get('/siswa', [CivitasController::class, 'siswa']);
Route::get('/guru', [CivitasController::class, 'guru']);
Route::get('/staf', [CivitasController::class, 'staf']);

// Admin Alias Routes
Route::prefix('admin/akademik')->group(function () {
    Route::get('/', [AkademikController::class, 'sesi']);
    Route::get('/sesi', [AkademikController::class, 'sesi']);
    Route::get('/jadwal', [AkademikController::class, 'jadwal']);
    Route::get('/rombel', [AkademikController::class, 'rombel']);
    Route::get('/mapel', [AkademikController::class, 'mapel']);
    Route::get('/kalender', [AkademikController::class, 'kalender']);
});
