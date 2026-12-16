<?php

namespace App\Http\Middleware;

use App\Services\Auth\SsoService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class SsoAuthenticate
{
    public function __construct(protected SsoService $ssoService) {}

    public function handle(Request $request, Closure $next): Response
    {
        if (app()->runningUnitTests() || ! config('sso.enabled', true)) {
            return $next($request);
        }

        if (! Auth::check()) {
            if ($request->isMethod('GET') && ! $request->is('auth/*') && ! $request->expectsJson()) {
                session(['url.intended' => $request->fullUrl()]);
            }

            $authorizeUrl = $this->ssoService->buildAuthorizeUrl();

            if ($request->header('X-Inertia')) {
                return Inertia::location($authorizeUrl);
            }

            if ($request->expectsJson()) {
                return response()->json(['message' => 'Unauthenticated.', 'redirect' => $authorizeUrl], 401);
            }

            return redirect()->away($authorizeUrl);
        }

        return $next($request);
    }
}
