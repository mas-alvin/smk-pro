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

    /** Nasib token SSO pada request terakhir, untuk menjelaskan penolakan 401. */
    private string $tokenNote = '';

    public function __construct(?Client $http = null)
    {
        $this->http = $http ?? $this->makeClient();
    }

    protected function makeClient(): Client
    {
        $maxRetries = (int) config('backoffice.retries', 2);

        $stack = HandlerStack::create();
        // Retry hanya untuk GET (gangguan jaringan & 5xx). POST seperti confirm tidak boleh terkirim dua kali.
        $stack->push(Middleware::retry(
            function (int $retries, RequestInterface $request, ?ResponseInterface $response = null, ?Throwable $e = null) use ($maxRetries) {
                if ($retries >= $maxRetries || $request->getMethod() !== 'GET') {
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
            // Sama seperti Postman: Bearer token + X-Client-*. Backoffice mengutamakan Bearer.
            return array_filter([
                'Authorization' => 'Bearer ' . $token,
                'X-Client-Id' => config('backoffice.client_id'),
                'X-Client-Secret' => config('backoffice.client_secret'),
            ]);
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

    /** Token kedaluwarsa dibuang dari sesi agar SMK meminta token baru ke SSO. */
    private function forgetExpiredToken(ResponseInterface $response): void
    {
        $message = json_decode((string) $response->getBody(), true)['message'] ?? '';

        if (str_starts_with((string) $message, 'Token tidak valid')) {
            session()->forget('sso_access_token');
        }
    }

    /**
     * Kirim request. Pada mode auto, token SSO yang ditolak (kedaluwarsa/dicabut) diulang sekali
     * dengan client credentials. Aman untuk POST: request yang dibalas 401 belum diproses.
     */
    private function send(string $method, string $path, array $options): ResponseInterface
    {
        $headers = $this->authHeaders();
        $this->tokenNote = match (true) {
            isset($headers['Authorization']) => 'token SSO dikirim',
            config('backoffice.auth_mode', 'auto') === 'client' => 'token SSO tidak dipakai karena BACKOFFICE_API_AUTH_MODE=client',
            default => 'token SSO tidak ada di sesi',
        };
        $response = $this->http->request($method, $path, $options + ['headers' => $headers]);

        $clientId = config('backoffice.client_id');
        $secret = config('backoffice.client_secret');

        if ($response->getStatusCode() === 401
            && isset($headers['Authorization'])
            && config('backoffice.auth_mode', 'auto') === 'auto'
            && $clientId && $secret) {
            $reason = json_decode((string) $response->getBody(), true)['message'] ?? 'tanpa pesan';
            $this->tokenNote = "token SSO ditolak: {$reason}";
            $this->forgetExpiredToken($response);
            Log::warning('Token SSO ditolak backoffice, memakai client credentials', ['path' => $path, 'reason' => $reason]);

            return $this->http->request($method, $path, $options + [
                'headers' => ['X-Client-Id' => $clientId, 'X-Client-Secret' => $secret],
            ]);
        }

        return $response;
    }

    /**
     * @return array{status:int, body:array}
     * @throws BackofficeApiException bila jaringan gagal
     */
    protected function request(string $path, array $query = []): array
    {
        try {
            $response = $this->send('GET', ltrim($path, '/'), ['query' => $query]);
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

    /**
     * POST /students/admission/check (hanya membaca).
     *
     * @param  list<string>  $identifiers  NIK / NIS / NISN
     */
    public function admissionCheck(array $identifiers, ?string $sourceCode = null): array
    {
        $body = $this->call('POST', 'students/admission/check', ['json' => array_filter([
            'identifiers' => $identifiers,
            'source_institution_code' => $sourceCode,
        ])], 30);

        if (($body['status'] ?? false) !== true) {
            throw $this->rejected($body);
        }

        return $body['data'] ?? [];
    }

    /**
     * POST /students/admission/confirm. Bila tidak ada yang diterima, backoffice membalas
     * status=false tetapi tetap menyertakan hasil per siswa.
     *
     * @param  list<int>  $studentIds
     */
    public function admissionConfirm(array $studentIds, ?string $notes = null, ?string $sourceCode = null): array
    {
        $body = $this->call('POST', 'students/admission/confirm', ['json' => array_filter([
            'student_ids' => $studentIds,
            'notes' => $notes,
            'source_institution_code' => $sourceCode,
        ])], 120);

        if (! isset($body['data']['items'])) {
            throw $this->rejected($body);
        }

        return $body['data'] + ['message' => $body['message'] ?? ''];
    }

    /**
     * GET /students/sync: semua siswa lembaga ini, tanpa pagination.
     *
     * @return list<array<string, mixed>>
     */
    public function syncStudents(): array
    {
        $body = $this->call('GET', 'students/sync', ['query' => ['status' => 'all']], 120);

        if (($body['status'] ?? false) !== true || ! is_array($body['data']['items'] ?? null)) {
            throw $this->rejected($body);
        }

        return $body['data']['items'];
    }

    /** Backoffice memakai HTTP 200 juga untuk kegagalan; bedanya di field `status`. */
    private function rejected(array $body): BackofficeApiException
    {
        $message = $body['message'] ?? 'Respon tidak valid dari backoffice.';
        $errors = is_array($body['data'] ?? null) ? array_filter($body['data'], 'is_array') : [];
        $detail = reset($errors);

        if (is_array($detail) && is_string($detail[0] ?? null)) {
            $message .= ' '.$detail[0];
        }

        return new BackofficeApiException($message, 422);
    }

    private function call(string $method, string $path, array $options, int $timeout): array
    {
        try {
            $response = $this->send($method, $path, $options + ['timeout' => $timeout]);
        } catch (GuzzleException $e) {
            Log::error('Backoffice API tidak terjangkau', ['path' => $path, 'error' => $e->getMessage()]);

            throw new BackofficeApiException('Backoffice tidak dapat dihubungi atau terlalu lama menjawab.', 0, $e);
        }

        $status = $response->getStatusCode();
        $body = json_decode((string) $response->getBody(), true);

        if ($status < 200 || $status >= 300 || ! is_array($body)) {
            $message = $body['message'] ?? "Backoffice API {$path} gagal (HTTP {$status}).";
            if ($status === 401) {
                $this->forgetExpiredToken($response);
                $message .= " ({$this->tokenNote})";
            }

            throw new BackofficeApiException($message, $status);
        }

        return $body;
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