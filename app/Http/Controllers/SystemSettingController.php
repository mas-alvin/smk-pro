<?php

namespace App\Http\Controllers;

use App\Services\SystemSettingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class SystemSettingController extends Controller
{
    public function __construct(private readonly SystemSettingService $service) {}

    public function setting(): Response
    {
        return Inertia::render('Pengaturan/Setting');
    }

    public function settingRecords(): JsonResponse
    {
        return response()->json([
            'data' => $this->service->getSystemSettings(),
            'backup_history' => $this->service->getBackupHistory(),
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'settings' => ['required', 'array', 'min:1'],
            'settings.*.setting_key' => ['required', 'string', 'max:80'],
            'settings.*.setting_value' => ['nullable', 'string', 'max:1000'],
        ]);

        $updated = $this->service->updateSettings($validated['settings']);

        return response()->json([
            'message' => 'Pengaturan sistem berhasil disimpan.',
            'data' => $updated,
        ]);
    }

    public function backupNow(): JsonResponse
    {
        $result = $this->service->createBackupArchive();

        return response()->json([
            'message' => "Arsip backup {$result['filename']} berhasil dibuat ({$result['records_count']} baris dari {$result['tables_count']} tabel).",
            'data' => $result,
        ]);
    }

    public function downloadBackup(Request $request): BinaryFileResponse
    {
        $filename = basename((string) $request->query('file', ''));
        if ($filename === '' || (! str_ends_with($filename, '.zip') && ! str_ends_with($filename, '.json'))) {
            abort(404, 'Berkas backup tidak valid.');
        }

        $path = storage_path('app/backups/'.$filename);
        if (! is_file($path)) {
            abort(404, 'Berkas backup tidak ditemukan.');
        }

        return response()->download($path, $filename);
    }
}
