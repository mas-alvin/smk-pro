<?php

namespace App\Http\Middleware;

use App\Services\SystemSettingService;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    public function __construct(private readonly SystemSettingService $settings) {}

    public function handle(Request $request, Closure $next): Response
    {
        if (
            $request->is('auth/*')
            || $request->is('up')
            || $request->is('api/health')
        ) {
            return $next($request);
        }

        $runtime = $this->settings->getRuntimeAppearanceConfig();
        if (! ($runtime['maintenance_mode'] ?? false)) {
            return $next($request);
        }

        if ($this->settings->userHasMaintenanceBypass($request->user())) {
            return $next($request);
        }

        $message = (string) ($runtime['maintenance_message'] ?? 'Sistem sedang dalam pemeliharaan berkala. Silakan coba beberapa saat lagi.');

        if ($request->is('api/*') || ($request->expectsJson() && ! $request->header('X-Inertia'))) {
            return response()->json([
                'message' => $message,
                'maintenance' => true,
            ], 503);
        }

        return Inertia::render('Maintenance', [
            'message' => $message,
        ])->toResponse($request)->setStatusCode(503);
    }
}
