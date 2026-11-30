<?php

use App\Http\Controllers\AkademikController;
use App\Http\Controllers\DashboardController;
use Illuminate\Support\Facades\Route;

Route::get('/', [DashboardController::class, 'index'])->name('home');
Route::get('/admin/dashboard', [DashboardController::class, 'index'])->name('admin.dashboard');

Route::get('/akademik', [AkademikController::class, 'index'])->name('akademik.index');
Route::get('/admin/akademik', [AkademikController::class, 'index'])->name('admin.akademik');
