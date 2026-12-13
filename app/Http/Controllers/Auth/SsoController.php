<?php
// PATH: smk/app/Http/Controllers/Auth/SsoController.php  (FILE BARU, buat folder Auth jika belum ada)

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\Auth\SsoService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Throwable;

class SsoController extends Controller
{
    public function __construct(
        protected SsoService $ssoService
    ) {}

    /**
     * Dipanggil auth lewat /application/launch/{id} -> {base_url}/auth/login
     */
    public function redirectToProvider(Request $request)
    {
        $intended = $request->query('redirect', session('url.intended'));
        if ($intended) {
            session(['url.intended' => $intended]);
        }

        return redirect()->away($this->ssoService->buildAuthorizeUrl());
    }

    /**
     * Callback dari auth: {base_url}/auth/callback?code=...&state=...
     */
    public function callback(Request $request)
    {
        // Auth mengembalikan error (mis. access_denied) lewat query.
        if ($request->filled('error')) {
            Log::warning('SSO callback menerima error dari IdP', [
                'error' => $request->query('error'),
                'description' => $request->query('error_description'),
            ]);

            return $this->failed('Login SSO ditolak: ' . $request->query('error'));
        }

        $request->validate([
            'code'  => ['required', 'string'],
            'state' => ['nullable', 'string'],
        ]);

        $expectedState = $request->session()->pull('sso_state');
        $codeVerifier = $request->session()->pull('sso_code_verifier');

        if (!$expectedState || !$codeVerifier || !hash_equals($expectedState, $request->string('state')->toString())) {
            return $this->failed('Sesi SSO tidak valid atau sudah kedaluwarsa.');
        }

        try {
            $user = $this->ssoService->authenticateCallback(
                code: $request->string('code')->toString(),
                codeVerifier: $codeVerifier,
            );

            Auth::login($user);
            $request->session()->regenerate();

            return redirect()->intended(route('home'));
        } catch (Throwable $e) {
            Log::error('SSO callback gagal', [
                'message' => $e->getMessage(),
                'trace'   => $e->getTraceAsString(),
            ]);

            return $this->failed('Autentikasi SSO gagal atau kode sudah tidak berlaku.');
        }
    }

    public function logout(Request $request)
    {
        $user = Auth::user();

        if ($user) {
            $this->ssoService->logout($user);
        }

        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        $logoutUrl = config('sso.logout_url');
        if (!empty($logoutUrl)) {
            return redirect()->away($logoutUrl);
        }

        return redirect()->route('sso.login');
    }

    /**
     * Hindari redirect loop: tampilkan pesan error sederhana, bukan
     * langsung melempar ke /auth/login lagi.
     */
    protected function failed(string $message)
    {
        return response()->view('auth.sso-error', ['message' => $message], 401);
    }
}
