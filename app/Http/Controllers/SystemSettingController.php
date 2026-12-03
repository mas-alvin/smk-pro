<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreInstitutionUnitRequest;
use App\Http\Requests\StoreSatelliteAppRequest;
use App\Models\InstitutionUnit;
use App\Models\SatelliteApp;
use App\Services\SystemSettingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SystemSettingController extends Controller
{
    public function __construct(private readonly SystemSettingService $service) {}

    public function lembaga(): Response
    {
        return Inertia::render('Pengaturan/Lembaga');
    }

    public function lembagaRecords(): JsonResponse
    {
        return response()->json($this->service->getInstitutionUnits());
    }

    public function storeLembaga(StoreInstitutionUnitRequest $request): JsonResponse
    {
        $result = $this->service->createInstitutionUnit($request->validated());

        return response()->json([
            'message' => "Unit \"{$result['record']->name}\" berhasil ditambahkan.",
            'data' => $result['record'],
        ], 201);
    }

    public function destroyLembaga(InstitutionUnit $unit): JsonResponse
    {
        $id = $this->service->deleteInstitutionUnit($unit);

        return response()->json([
            'message' => 'Unit lembaga dihapus.',
            'deleted_id' => $id,
        ]);
    }

    public function satelit(): Response
    {
        return Inertia::render('Pengaturan/Satelit');
    }

    public function satelitRecords(Request $request): JsonResponse
    {
        $result = $this->service->getSatelliteApps($request->only(['per_page', 'search']));
        $paginator = $result['paginator'];

        return response()->json([
            'data' => $paginator->items(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function storeSatelit(StoreSatelliteAppRequest $request): JsonResponse
    {
        $result = $this->service->createSatelliteApp($request->validated());

        return response()->json([
            'message' => "Aplikasi satelit \"{$result['record']->name}\" berhasil ditambahkan.",
            'data' => $result['record'],
        ], 201);
    }

    public function toggleSatelit(SatelliteApp $app): JsonResponse
    {
        $updated = $this->service->toggleSatelliteStatus($app);

        return response()->json([
            'message' => 'Status aplikasi satelit diperbarui.',
            'data' => $updated,
        ]);
    }

    public function setting(): Response
    {
        return Inertia::render('Pengaturan/Setting');
    }

    public function settingRecords(): JsonResponse
    {
        return response()->json([
            'data' => $this->service->getSystemSettings(),
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'settings' => ['required', 'array', 'min:1'],
            'settings.*.setting_key' => ['required', 'string', 'max:80'],
            'settings.*.setting_value' => ['nullable', 'string', 'max:500'],
        ]);

        $updated = $this->service->updateSettings($validated['settings']);

        return response()->json([
            'message' => 'Pengaturan sistem berhasil disimpan.',
            'data' => $updated,
        ]);
    }
}
