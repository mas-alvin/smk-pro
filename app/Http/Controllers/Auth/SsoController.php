<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\Auth\SsoService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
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

    public function logout(Request $request): RedirectResponse
    {
        $this->ssoService->logout();
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->away(rtrim((string) config('sso.auth_url'), '/').'/logout');
    }
}
