<?php
// PATH: smk/app/Http/Middleware/SsoAuthenticate.php  (FILE BARU)

namespace App\Http\Middleware;

use App\Services\Auth\SsoService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class SsoAuthenticate
{
    public function __construct(
        protected SsoService $ssoService
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        if (Auth::check()) {
            return $next($request);
        }

        // Request AJAX/Inertia/JSON: kembalikan 401 / 409 agar frontend
        // melakukan full page redirect ke SSO, bukan fetch ke domain lain.
        if ($request->header('X-Inertia')) {
            session(['url.intended' => $request->header('Referer') ?: url('/')]);

            return response('', 409)->header('X-Inertia-Location', route('sso.login'));
        }

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (!$request->is('auth/*') && $request->isMethod('GET')) {
            session(['url.intended' => $request->fullUrl()]);
        }

        return redirect()->away($this->ssoService->buildAuthorizeUrl());
    }
}
