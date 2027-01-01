<?php

use App\Http\Controllers\Api\DatacenterSyncController;
use App\Http\Controllers\Api\MobilePortalController;
use Illuminate\Support\Facades\Route;

Route::prefix('datacenter/sync')->group(function (): void {
    Route::post('/person', [DatacenterSyncController::class, 'upsert']);
    Route::delete('/person/{centralUserUuid}', [DatacenterSyncController::class, 'destroy']);
});

Route::prefix('mobile/v1')->group(function (): void {
    Route::post('/auth/login', [MobilePortalController::class, 'login']);
    Route::get('/auth/me', [MobilePortalController::class, 'me']);
    Route::get('/portal', [MobilePortalController::class, 'portal']);
    Route::post('/permissions', [MobilePortalController::class, 'storePermission']);
    Route::post('/permissions/{permission}/decide', [MobilePortalController::class, 'decidePermission'])
        ->whereNumber('permission');
    Route::get('/permissions/{permission}/attachment', [MobilePortalController::class, 'permissionAttachment'])
        ->whereNumber('permission')
        ->name('api.mobile.permissions.attachment');
    Route::post('/agent/ask', [MobilePortalController::class, 'askAgent']);
    Route::post('/notifications/{id}/confirm', [MobilePortalController::class, 'confirmNotification']);

    // Ringkasan Operasional & Monitoring Sekolah (Staf / Admin / Guru Struktural)
    Route::get('/operations/overview', [MobilePortalController::class, 'operationsOverview']);

    // Profil & Edit Biodata (Semua Peran)
    Route::get('/profile', [MobilePortalController::class, 'profile']);
    Route::post('/profile', [MobilePortalController::class, 'updateProfile']);
    Route::put('/profile/password', [MobilePortalController::class, 'updatePassword']);

    // Portal & Jurnal Role Guru
    Route::prefix('teacher')->group(function (): void {
        Route::get('/portal', [MobilePortalController::class, 'teacherPortal']);
        Route::get('/schedules', [MobilePortalController::class, 'teacherSchedules']);
        Route::get('/mapel/{code}/matrix', [MobilePortalController::class, 'teacherSubjectMatrix']);
        Route::get('/mapel/{code}/pertemuan/{meeting}', [MobilePortalController::class, 'teacherMeetingDetail'])->whereNumber('meeting');
        Route::post('/mapel/{code}/pertemuan/{meeting}/simpan', [MobilePortalController::class, 'teacherSaveMeeting'])->whereNumber('meeting');
        Route::post('/mapel/{code}/pertemuan/{meeting}/reset', [MobilePortalController::class, 'teacherResetMeeting'])->whereNumber('meeting');
        Route::post('/mapel/labels', [MobilePortalController::class, 'teacherStoreLabel']);
        Route::delete('/mapel/labels/{label}', [MobilePortalController::class, 'teacherDestroyLabel'])->whereNumber('label');
        Route::post('/mapel/{code}/pertemuan/{meeting}/labels', [MobilePortalController::class, 'teacherSyncLabels'])->whereNumber('meeting');
        Route::get('/label-recap', [MobilePortalController::class, 'teacherLabelRecap']);
        Route::get('/daily-attendance', [MobilePortalController::class, 'teacherDailyAttendance']);
    });
});
