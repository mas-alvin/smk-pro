<?php
// PATH: smk/app/Services/Auth/SsoService.php  (FILE BARU, buat folder Auth jika belum ada)

namespace App\Services\Auth;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use RuntimeException;

class SsoService
{
    public function resolveClientId(): ?string
    {
        $clientId = config('sso.client_id');

        return !empty($clientId) ? $clientId : null;
    }

    public function resolveClientSecret(): ?string
    {
        $secret = config('sso.client_secret');

        return !empty($secret) ? $secret : null;
    }

    /**
     * Bangun URL authorize (Authorization Code + PKCE) dan simpan
     * state & code_verifier di session.
     */
    public function buildAuthorizeUrl(): string
    {
        $authorizeUrl = rtrim((string) config('sso.authorize_url'), '/');

        $codeVerifier = rtrim(strtr(base64_encode(random_bytes(64)), '+/', '-_'), '=');
        $codeChallenge = rtrim(strtr(base64_encode(hash('sha256', $codeVerifier, true)), '+/', '-_'), '=');
        $state = bin2hex(random_bytes(32));

        session([
            'sso_state' => $state,
            'sso_code_verifier' => $codeVerifier,
        ]);

        $query = http_build_query([
            'client_id' => $this->resolveClientId(),
            'redirect_uri' => config('sso.redirect_uri'),
            'response_type' => 'code',
            'scope' => '',
            'state' => $state,
            'code_challenge' => $codeChallenge,
            'code_challenge_method' => 'S256',
        ]);

        return $authorizeUrl . '?' . $query;
    }

    /**
     * Tukar authorization code dengan access token, ambil data user,
     * lalu sinkronkan ke tabel users lokal.
     */
    public function authenticateCallback(string $code, string $codeVerifier): User
    {
        $token = $this->exchangeCodeForToken($code, $codeVerifier);

        $userData = $this->fetchUserData($token);

        $user = $this->syncUser($userData);

        session([
            'sso_access_token' => $token,
            'sso_roles' => $userData['roles'] ?? [],
            'sso_permissions' => $userData['permissions'] ?? [],
            'sso_application' => $userData['application'] ?? null,
        ]);

        return $user;
    }

    protected function internalAuthUrl(): string
    {
        return rtrim((string) config('sso.internal_auth_url', config('sso.auth_url')), '/');
    }

    protected function exchangeCodeForToken(string $code, string $codeVerifier): string
    {
        $clientId = $this->resolveClientId();
        $clientSecret = $this->resolveClientSecret();

        if ($clientId === null || $clientSecret === null) {
            Log::error('SSO client belum dikonfigurasi', ['client_id' => $clientId]);

            throw new RuntimeException(
                'SSO client_id / client_secret belum dikonfigurasi (SSO_CLIENT_ID, SSO_CLIENT_SECRET).'
            );
        }

        $response = Http::asForm()
            ->acceptJson()
            ->post($this->internalAuthUrl() . '/oauth/token', [
                'grant_type' => 'authorization_code',
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                'redirect_uri' => config('sso.redirect_uri'),
                'code' => $code,
                'code_verifier' => $codeVerifier,
            ]);

        if ($response->failed()) {
            Log::error('SSO token exchange failed', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            throw new RuntimeException('SSO token exchange failed. HTTP ' . $response->status());
        }

        $token = $response->json('access_token');

        if (!$token) {
            throw new RuntimeException('SSO access token tidak ditemukan.');
        }

        return $token;
    }

    protected function fetchUserData(string $token): array
    {
        $response = Http::withToken($token)
            ->acceptJson()
            ->get($this->internalAuthUrl() . '/api/user');

        if ($response->failed()) {
            Log::error('SSO user fetch failed', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            throw new RuntimeException('Gagal mengambil data user dari SSO. HTTP ' . $response->status());
        }

        // Response: {status, message, data: {user, application, roles, permissions}}
        $payload = $response->json('data') ?? $response->json();

        if (!isset($payload['user'])) {
            throw new RuntimeException('Format response SSO tidak valid: data.user tidak ditemukan.');
        }

        return $payload;
    }

    /**
     * Sinkronisasi user SSO ke tabel users lokal SMK.
     *
     * Urutan pencarian: id (sama dengan id di auth) -> email -> buat baru
     * dengan id yang sama agar relasi (rbac_user_roles, dll) konsisten.
     * Kolom opsional (last_login_at, is_active, username) hanya diisi
     * bila memang ada di tabel users SMK.
     */
    protected function syncUser(array $data): User
    {
        $ssoUser = $data['user'];

        if (empty($ssoUser['id'])) {
            throw new RuntimeException('Data user SSO tidak memiliki id.');
        }

        $user = User::find($ssoUser['id']);

        if (!$user && !empty($ssoUser['email'])) {
            $user = User::where('email', $ssoUser['email'])->first();
        }

        if (!$user) {
            if (empty($ssoUser['email'])) {
                throw new RuntimeException('Data user SSO tidak memiliki email.');
            }

            $user = new User();
            $user->forceFill([
                'id' => $ssoUser['id'],
                'name' => $ssoUser['name'] ?? ($ssoUser['username'] ?? $ssoUser['email']),
                'email' => $ssoUser['email'],
                // Password tidak dipakai (login via SSO), isi acak.
                'password' => Str::random(64),
            ]);
        }

        $columns = Schema::getColumnListing($user->getTable());

        $extra = [];
        if (in_array('username', $columns, true) && !empty($ssoUser['username'])) {
            $extra['username'] = $ssoUser['username'];
        }
        if (in_array('last_login_at', $columns, true)) {
            $extra['last_login_at'] = now();
        }
        if (in_array('is_active', $columns, true)) {
            $extra['is_active'] = true;
        }

        $user->forceFill($extra)->save();

        return $user->refresh();
    }

    /**
     * Logout: revoke token di IdP (best-effort) dan bersihkan session SSO.
     */
    public function logout($user = null): void
    {
        try {
            if ($user && Schema::hasTable('login_logs')) {
                DB::table('login_logs')
                    ->where('user_id', $user->id)
                    ->whereNull('logout_at')
                    ->orderByDesc('id')
                    ->limit(1)
                    ->update(['logout_at' => now()]);
            }
        } catch (\Throwable $e) {
            Log::warning('Gagal update login_logs saat logout: ' . $e->getMessage());
        }

        $accessToken = session('sso_access_token');

        if ($accessToken) {
            try {
                Http::withToken($accessToken)
                    ->acceptJson()
                    ->post($this->internalAuthUrl() . '/api/logout');
            } catch (\Throwable $e) {
                Log::warning('Gagal revoke token SSO saat logout: ' . $e->getMessage());
            }
        }

        session()->forget([
            'sso_access_token',
            'sso_roles',
            'sso_permissions',
            'sso_application',
        ]);
    }
}
