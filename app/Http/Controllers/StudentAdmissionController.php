<?php

namespace App\Http\Controllers;

use App\Exceptions\BackofficeApiException;
use App\Services\Auth\SsoService;
use App\Services\BackofficeApiService\BackofficeApiClient;
use App\Services\BackofficeStudentSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Penerimaan siswa & sinkronisasi. Browser hanya memanggil SMK; SMK yang memanggil backoffice.
 */
class StudentAdmissionController extends Controller
{
    public function __construct(
        private readonly BackofficeApiClient $backoffice,
        private readonly BackofficeStudentSyncService $syncService,
        private readonly SsoService $sso,
    ) {}

    public function check(Request $request): JsonResponse
    {
        $data = $request->validate([
            'identifiers' => ['required', 'array', 'min:1', 'max:500'],
            'identifiers.*' => ['required', 'string', 'max:30'],
            'source_institution_code' => ['nullable', 'string', 'max:50'],
        ]);

        return $this->guard(fn () => [
            'data' => $this->backoffice->admissionCheck($data['identifiers'], $data['source_institution_code'] ?? null),
        ]);
    }

    public function confirm(Request $request): JsonResponse
    {
        $data = $request->validate([
            'student_ids' => ['required', 'array', 'min:1', 'max:500'],
            'student_ids.*' => ['required', 'integer', 'min:1', 'distinct'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'source_institution_code' => ['nullable', 'string', 'max:50'],
        ]);

        set_time_limit(300);

        return $this->guard(function () use ($data) {
            $result = $this->backoffice->admissionConfirm(
                array_map('intval', $data['student_ids']),
                $data['notes'] ?? null,
                $data['source_institution_code'] ?? null,
            );

            // already_enrolled ikut ditarik: berguna bila konfirmasi sebelumnya terputus sebelum tersimpan di SMK
            $ids = collect($result['items'])
                ->whereIn('status', ['admitted', 'already_enrolled'])
                ->pluck('student_id')
                ->map(fn ($id) => (int) $id)
                ->values()
                ->all();

            $sync = null;
            $syncError = null;
            if ($ids !== []) {
                try {
                    $sync = $this->syncService->sync($ids);
                } catch (BackofficeApiException $e) {
                    report($e);
                    $syncError = 'Penerimaan tersimpan di backoffice, tetapi data belum masuk ke SMK. Klik "Sinkronkan Data".';
                }
            }

            return ['data' => $result, 'sync' => $sync, 'sync_error' => $syncError];
        });
    }

    public function sync(): JsonResponse
    {
        set_time_limit(300);

        return $this->guard(fn () => ['sync' => $this->syncService->sync()]);
    }

    private function guard(callable $callback): JsonResponse
    {
        try {
            return response()->json($callback());
        } catch (BackofficeApiException $e) {
            report($e);

            // Token SSO tidak ada / kedaluwarsa: minta yang baru. Hanya di fitur ini, supaya kiosk presensi tidak terganggu.
            if ($e->status === 401 && config('backoffice.auth_mode', 'auto') !== 'client' && ! session()->has('sso_access_token')) {
                session(['url.intended' => url('/civitas/siswa')]);

                return response()->json([
                    'message' => 'Memperbarui sesi SSO...',
                    'redirect' => $this->sso->buildAuthorizeUrl(),
                ], 401);
            }

            return match ($e->status) {
                // 502, bukan 401: yang ditolak adalah akses SMK ke backoffice, bukan login di SMK
                401 => response()->json(['message' => 'Backoffice menolak akses: '.$e->getMessage()], 502),
                422 => response()->json(['message' => $e->getMessage()], 422),
                default => response()->json(['message' => 'Layanan backoffice sedang tidak tersedia. Coba lagi.'], 502),
            };
        }
    }
}