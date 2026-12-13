<?php
// PATH: smk/app/Services/BackofficeApiClient.php  (TIMPA versi sebelumnya)

namespace App\Services\BackofficeApiService;

use App\Exceptions\BackofficeApiException;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Exception\GuzzleException;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Middleware;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Psr\Http\Message\RequestInterface;
use Psr\Http\Message\ResponseInterface;
use Throwable;

/**
 * Client Guzzle ke API backoffice (data center).
 *
 * Identitas yang dikirim ke backoffice (config backoffice.auth_mode):
 *   - user   : Bearer access token SSO user yang sedang login (session 'sso_access_token')
 *   - client : X-Client-Id / X-Client-Secret (api_clients), untuk cron/queue
 *   - auto   : user bila ada token di session, selain itu client
 *
 * Pemakaian:
 *   public function __construct(private BackofficeApiClient $backoffice) {}
 *   $page = $this->backoffice->students(['q' => 'ahmad', 'per_page' => 25]);
 */
class BackofficeApiClient
{
    protected Client $http;

    public function __construct(?Client $http = null)
    {
        $this->http = $http ?? $this->makeClient();
    }

    protected function makeClient(): Client
    {
        $maxRetries = (int) config('backoffice.retries', 2);

        $stack = HandlerStack::create();
        // Retry hanya untuk gangguan jaringan & 5xx (semua request di sini GET / idempotent).
        $stack->push(Middleware::retry(
            function (int $retries, RequestInterface $request, ?ResponseInterface $response = null, ?Throwable $e = null) use ($maxRetries) {
                if ($retries >= $maxRetries) {
                    return false;
                }

                return $e instanceof ConnectException
                    || ($response !== null && $response->getStatusCode() >= 500);
            },
            fn (int $retries) => 200 * (2 ** $retries) // ms: 200, 400, 800 ...
        ));

        return new Client([
            // Trailing slash wajib agar path relatif ("students") ditempel ke /api/v1/
            'base_uri' => rtrim((string) config('backoffice.api_url'), '/') . '/',
            'handler' => $stack,
            'timeout' => (float) config('backoffice.timeout', 10),
            'connect_timeout' => (float) config('backoffice.connect_timeout', 3),
            'http_errors' => false, // status ditangani manual di request()
            'headers' => ['Accept' => 'application/json'],
        ]);
    }

    /** Header autentikasi, ditentukan per request (token user bisa berbeda tiap sesi). */
    protected function authHeaders(): array
    {
        $mode = config('backoffice.auth_mode', 'auto');
        $token = $mode === 'client' ? null : session('sso_access_token');

        if ($token) {
            return ['Authorization' => 'Bearer ' . $token];
        }

        if ($mode === 'user') {
            throw new BackofficeApiException('Sesi SSO tidak memiliki access token. Silakan login ulang.', 401);
        }

        $clientId = config('backoffice.client_id');
        $secret = config('backoffice.client_secret');

        if (empty($clientId) || empty($secret)) {
            throw new BackofficeApiException(
                'Tidak ada token SSO di session dan BACKOFFICE_API_CLIENT_ID / BACKOFFICE_API_CLIENT_SECRET belum dikonfigurasi.',
                401
            );
        }

        return ['X-Client-Id' => $clientId, 'X-Client-Secret' => $secret];
    }

    /**
     * @return array{status:int, body:array}
     * @throws BackofficeApiException bila jaringan gagal
     */
    protected function request(string $path, array $query = []): array
    {
        try {
            $response = $this->http->request('GET', ltrim($path, '/'), [
                'query' => $query,
                'headers' => $this->authHeaders(),
            ]);
        } catch (GuzzleException $e) {
            Log::error('Backoffice API tidak terjangkau', ['path' => $path, 'error' => $e->getMessage()]);

            throw new BackofficeApiException('Backoffice tidak dapat dihubungi.', 0, $e);
        }

        $status = $response->getStatusCode();
        $body = json_decode((string) $response->getBody(), true);

        return ['status' => $status, 'body' => is_array($body) ? $body : []];
    }

    /** Untuk endpoint yang wajib sukses; selain 2xx dilempar sebagai exception. */
    protected function requestOrFail(string $path, array $query = []): array
    {
        $result = $this->request($path, $query);

        if ($result['status'] >= 200 && $result['status'] < 300) {
            return $result['body'];
        }

        $message = $result['body']['message'] ?? 'Respon tidak valid dari backoffice.';

        throw new BackofficeApiException("Backoffice API {$path} gagal: {$message}", $result['status']);
    }

    /** Cek koneksi & identitas (respons memuat mode: user/client). */
    public function ping(): array
    {
        return $this->requestOrFail('ping');
    }

    /** Lembaga aktif. Data master, sama untuk semua user, jadi aman di-cache bersama. */
    public function institutions(): array
    {
        $ttl = (int) config('backoffice.cache_ttl', 0);
        $load = fn () => $this->requestOrFail('institutions')['data'] ?? [];

        return $ttl > 0 ? Cache::remember('backoffice:institutions', $ttl, $load) : $load();
    }

    /**
     * @param array{q?:string,institution_id?:int,updated_since?:string,per_page?:int,page?:int} $filters
     * @return array{data:array, meta:array}
     */
    public function students(array $filters = []): array
    {
        $body = $this->requestOrFail('students', array_filter($filters, fn ($v) => $v !== null && $v !== ''));

        return ['data' => $body['data'] ?? [], 'meta' => $body['meta'] ?? []];
    }

    /** null bila siswa tidak ditemukan di backoffice. */
    public function student(int $id): ?array
    {
        $result = $this->request("students/{$id}");

        if ($result['status'] === 404) {
            return null;
        }

        if ($result['status'] !== 200) {
            throw new BackofficeApiException(
                'Backoffice API student gagal: ' . ($result['body']['message'] ?? 'error'),
                $result['status']
            );
        }

        return $result['body']['data'] ?? null;
    }
}