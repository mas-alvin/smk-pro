<?php

use App\Http\Controllers\Api\DatacenterSyncController;
use Illuminate\Support\Facades\Route;

Route::prefix('datacenter/sync')->group(function (): void {
    Route::post('/person', [DatacenterSyncController::class, 'upsert']);
    Route::delete('/person/{centralUserUuid}', [DatacenterSyncController::class, 'destroy']);
});
