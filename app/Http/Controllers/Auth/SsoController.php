<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\Auth\SsoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class SsoController extends Controller
{
    public function __construct(protected SsoService $ssoService) {}

    public function redirectToProvider(): RedirectResponse
    {
        if (Auth::check()) {
            return redirect()->intended(route('home'));
        }

        return redirect()->away($this->ssoService->buildAuthorizeUrl());
    }

    public function callback(Request $request): RedirectResponse|Response
    {
        if ($request->filled('error')) {
            return response()->view('errors.sso', [
                'message' => 'Login SSO dibatalkan atau ditolak oleh server otorisasi.',
            ], 403);
        }

        $expectedState = session()->pull('sso_state');
        $codeVerifier = session()->pull('sso_code_verifier');

        if (! $expectedState || ! hash_equals($expectedState, (string) $request->input('state'))) {
            return response()->view('errors.sso', [
                'message' => 'Sesi login SSO tidak valid atau sudah kedaluwarsa. Silakan coba login kembali.',
            ], 419);
        }

        if (! $request->filled('code') || ! $codeVerifier) {
            return response()->view('errors.sso', [
                'message' => 'Kode otorisasi SSO tidak ditemukan.',
            ], 400);
        }

        try {
            $user = $this->ssoService->authenticateCallback(
                (string) $request->input('code'),
                (string) $codeVerifier,
            );

            Auth::login($user, true);
            $request->session()->regenerate();

            return redirect()->intended(route('home'));
        } catch (Throwable $e) {
            Log::error('SMK Pro SSO callback gagal', [
                'message' => $e->getMessage(),
            ]);

            return response()->view('errors.sso', [
                'message' => 'Autentikasi SSO gagal atau sesi sudah tidak berlaku. Silakan coba login ulang.',
            ], 502);
        }
    }

    public function applications(Request $request): JsonResponse
    {
        $apps = session('sso_applications', []);
        $user = $request->user();

        if (empty($apps) && $user?->email) {
            try {
                $authBaseUrl = rtrim((string) config('sso.auth_url', 'http://localhost:5251'), '/');
                $apps = DB::connection('datacenter')
                    ->table('applications as a')
                    ->join('user_application_accesses as uaa', 'uaa.application_id', '=', 'a.id')
                    ->join('users as u', 'u.id', '=', 'uaa.user_id')
                    ->leftJoin('institutions as i', 'i.id', '=', 'a.institution_id')
                    ->whereRaw('LOWER(u.email) = ?', [strtolower(trim((string) $user->email))])
                    ->where('a.code', '!=', 'AUTH')
                    ->whereNull('a.deleted_at')
                    ->select([
                        'a.id',
                        'a.code',
                        'a.name',
                        'a.description',
                        'a.base_url',
                        'i.name as institution_name',
                    ])
                    ->orderBy('a.name')
                    ->get()
                    ->map(fn ($app): array => [
                        'id' => $app->id,
                        'code' => $app->code,
                        'name' => $app->name,
                        'description' => $app->description,
                        'base_url' => $app->base_url,
                        'launch_url' => $authBaseUrl.'/application/launch/'.$app->id,
                        'institution' => $app->institution_name ? ['name' => $app->institution_name] : null,
                        'roles' => [],
                    ])
                    ->values()
                    ->all();
            } catch (\Throwable) {
                $apps = [];
            }
        }

        if (app()->environment('production')) {
            $apps = array_values(array_filter(
                is_array($apps) ? $apps : [],
                fn (array $app): bool => ! str_contains((string) ($app['base_url'] ?? ''), 'localhost'),
            ));
        }

        return response()->json(['data' => $apps]);
    }

    public function logout(Request $request): RedirectResponse
    {
        $this->ssoService->logout();
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->away(rtrim((string) config('sso.auth_url'), '/').'/logout');
    }
}
