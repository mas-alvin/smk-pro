<?php

namespace App\Services\Auth;

use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use RuntimeException;

class SsoService
{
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
            'client_id' => config('sso.client_id'),
            'redirect_uri' => config('sso.redirect_uri'),
            'response_type' => 'code',
            'scope' => '',
            'state' => $state,
            'code_challenge' => $codeChallenge,
            'code_challenge_method' => 'S256',
        ]);

        return $authorizeUrl.'?'.$query;
    }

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
            'sso_applications' => $userData['applications'] ?? [],
            'sso_profile_url' => $userData['profile_url'] ?? (rtrim((string) config('sso.auth_url'), '/').'/profile'),
        ]);

        return $user;
    }

    public function logout(): void
    {
        $accessToken = session('sso_access_token');

        if ($accessToken) {
            try {
                Http::timeout(5)
                    ->withToken($accessToken)
                    ->acceptJson()
                    ->post($this->internalAuthUrl().'/api/logout');
            } catch (\Throwable $e) {
                Log::warning('Gagal revoke token SSO saat logout SMK Pro: '.$e->getMessage());
            }
        }

        session()->forget([
            'sso_access_token',
            'sso_roles',
            'sso_permissions',
            'sso_application',
            'sso_applications',
            'sso_profile_url',
        ]);
    }

    protected function internalAuthUrl(): string
    {
        return rtrim((string) config('sso.internal_auth_url', config('sso.auth_url')), '/');
    }

    protected function exchangeCodeForToken(string $code, string $codeVerifier): string
    {
        $clientSecret = config('sso.client_secret');
        if (empty($clientSecret)) {
            throw new RuntimeException('SSO client_secret belum dikonfigurasi (SSO_CLIENT_SECRET).');
        }

        $response = Http::asForm()
            ->acceptJson()
            ->post($this->internalAuthUrl().'/oauth/token', [
                'grant_type' => 'authorization_code',
                'client_id' => config('sso.client_id'),
                'client_secret' => $clientSecret,
                'redirect_uri' => config('sso.redirect_uri'),
                'code' => $code,
                'code_verifier' => $codeVerifier,
            ]);

        if ($response->failed()) {
            Log::error('SMK Pro SSO token exchange failed', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            throw new RuntimeException('SSO token exchange failed. HTTP '.$response->status());
        }

        $token = $response->json('access_token');
        if (! $token) {
            throw new RuntimeException('SSO access token tidak ditemukan.');
        }

        return $token;
    }

    protected function fetchUserData(string $token): array
    {
        $response = Http::withToken($token)
            ->acceptJson()
            ->get($this->internalAuthUrl().'/api/user');

        if ($response->failed()) {
            Log::error('SMK Pro SSO user fetch failed', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            throw new RuntimeException('Gagal mengambil data user dari SSO. HTTP '.$response->status());
        }

        $payload = $response->json('data') ?? $response->json();
        if (! isset($payload['user'])) {
            throw new RuntimeException('Format response SSO tidak valid: data.user tidak ditemukan.');
        }

        return $payload;
    }

    protected function syncUser(array $data): User
    {
        $ssoUser = $data['user'];
        $email = trim((string) ($ssoUser['email'] ?? ''));
        $name = trim((string) ($ssoUser['person']['full_name'] ?? $ssoUser['name'] ?? $ssoUser['username'] ?? 'Pengguna SSO'));

        if ($email === '') {
            throw new RuntimeException('Email user SSO kosong.');
        }

        $user = User::query()->where('email', $email)->first();
        if (! $user) {
            $user = User::query()->create([
                'name' => $name,
                'email' => $email,
                'password' => Hash::make(Str::random(32)),
            ]);
        } elseif ($user->name !== $name) {
            $user->update(['name' => $name]);
        }

        $hasRole = RbacUserRole::query()->where('user_id', $user->id)->where('status', 'ACTIVE')->exists();
        if (! $hasRole) {
            $ssoRoleNames = collect($data['roles'] ?? [])->pluck('name')->map(fn ($v) => strtolower((string) $v));
            $targetCode = $ssoRoleNames->contains(fn ($r) => str_contains($r, 'admin') || str_contains($r, 'operator'))
                ? 'SUPER_ADMIN'
                : 'GURU_PENGAMPU';

            $rbacRole = RbacRole::query()->where('role_code', $targetCode)->first()
                ?? RbacRole::query()->first();

            if ($rbacRole) {
                RbacUserRole::query()->firstOrCreate(
                    ['user_id' => $user->id, 'rbac_role_id' => $rbacRole->id],
                    ['unit_scope' => 'Semua Unit', 'status' => 'ACTIVE'],
                );
            }
        }

        return $user->refresh();
    }
}
