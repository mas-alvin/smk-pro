<?php

namespace App\Http\Controllers;

use App\Services\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsDashboardController extends Controller
{
    public function __construct(private readonly DashboardService $service) {}

    public function index(): Response
    {
        return Inertia::render('Dashboard/Index');
    }

    public function summary(Request $request): JsonResponse
    {
        $period = $request->string('period', '1m')->toString();

        return response()->json($this->service->getSummary($period));
    }
}
