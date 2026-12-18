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
    Route::get('/portal', [MobilePortalController::class, 'portal']);
    Route::post('/permissions', [MobilePortalController::class, 'storePermission']);
    Route::post('/agent/ask', [MobilePortalController::class, 'askAgent']);
    Route::post('/notifications/{id}/confirm', [MobilePortalController::class, 'confirmNotification']);
});
