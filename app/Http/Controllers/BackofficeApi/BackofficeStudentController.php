<?php
// PATH: smk/app/Http/Controllers/BackofficeStudentController.php  (FILE BARU)

namespace App\Http\Controllers\BackofficeApi;

use App\Exceptions\BackofficeApiException;
use App\Http\Controllers\Controller;
use App\Services\BackofficeApiService\BackofficeApiClient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Perantara frontend smk -> backoffice.
 * Browser TIDAK pernah memegang client secret; hanya server smk yang memanggil backoffice.
 * Semua route ada di dalam middleware SSO, jadi hanya user yang sudah login yang bisa memakai.
 */
class BackofficeStudentController extends Controller
{
    public function __construct(private readonly BackofficeApiClient $backoffice) {}

    public function ping(): JsonResponse
    {
        return $this->guard(fn () => $this->backoffice->ping());
    }

    public function institutions(): JsonResponse
    {
        return $this->guard(fn () => ['data' => $this->backoffice->institutions()]);
    }

    public function records(Request $request): JsonResponse
    {
        dd(session('sso_access_token'));
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'institution_id' => ['nullable', 'integer'],
            'updated_since' => ['nullable', 'date'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:200'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        return $this->guard(fn () => $this->backoffice->students($filters));
    }

    public function show(int $id): JsonResponse
    {
        return $this->guard(function () use ($id) {
            $student = $this->backoffice->student($id);

            abort_if($student === null, 404, 'Siswa tidak ditemukan di backoffice.');

            return ['data' => $student];
        });
    }

    /** Ubah kegagalan backoffice menjadi 502 yang bisa ditampilkan frontend. */
    private function guard(callable $callback): JsonResponse
    {
        try {
            return response()->json($callback());
        } catch (BackofficeApiException $e) {
            report($e);

            $payload = ['message' => 'Layanan backoffice sedang tidak tersedia.'];

            // Detail penyebab hanya tampil saat APP_DEBUG=true (jangan aktifkan di produksi).
            if (config('app.debug')) {
                $payload['debug'] = [
                    'error' => $e->getMessage(),
                    'upstream_status' => $e->status,           // 0 = tidak ada respon sama sekali
                    'cause' => $e->getPrevious()?->getMessage(), // mis. error cURL
                    'api_url' => config('backoffice.api_url'),
                ];
            }

            // 401 = token SSO user ditolak/berakhir -> frontend sebaiknya mengarahkan ke /auth/login
            $httpStatus = $e->status === 401 ? 401 : 502;
            if ($httpStatus === 401) {
                $payload['message'] = 'Sesi Anda berakhir atau tidak diizinkan di backoffice. Silakan login ulang.';
            }

            return response()->json($payload, $httpStatus);
        }
    }
}