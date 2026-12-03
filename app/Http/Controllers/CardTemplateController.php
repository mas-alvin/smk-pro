<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCardTemplateRequest;
use App\Models\CardTemplate;
use App\Services\CardTemplateService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CardTemplateController extends Controller
{
    public function __construct(private readonly CardTemplateService $service) {}

    public function index(): Response
    {
        return Inertia::render('Pengaturan/Kartu');
    }

    public function records(Request $request): JsonResponse
    {
        $result = $this->service->getPaginated($request->only(['per_page', 'search', 'orientation']));
        $paginator = $result['paginator'];

        return response()->json([
            'data' => $paginator->items(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'summary' => $result['summary'],
        ]);
    }

    public function show(CardTemplate $template): JsonResponse
    {
        return response()->json([
            'data' => $this->service->getLazyDetail($template),
        ]);
    }

    public function activeTemplates(Request $request): JsonResponse
    {
        $targetType = $request->string('target_type', 'STUDENT')->toString();

        return response()->json([
            'data' => $this->service->getForPrinting($targetType),
        ]);
    }

    public function store(StoreCardTemplateRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated(), $request->file('background_image'));

        return response()->json([
            'message' => "Template kartu \"{$result['record']->name}\" berhasil disimpan.",
            'data' => $result['record'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function update(StoreCardTemplateRequest $request, CardTemplate $template): JsonResponse
    {
        $result = $this->service->updateLayout($template, $request->validated(), $request->file('background_image'));

        return response()->json([
            'message' => "Template kartu \"{$result['record']->name}\" berhasil diperbarui.",
            'data' => $result['record'],
            'summary' => $result['summary'],
        ]);
    }

    public function activate(CardTemplate $template): JsonResponse
    {
        $result = $this->service->activate($template);

        return response()->json([
            'message' => "Template \"{$result['record']->name}\" diaktifkan.",
            'data' => $result['record'],
            'summary' => $result['summary'],
        ]);
    }

    public function destroy(CardTemplate $template): JsonResponse
    {
        $result = $this->service->delete($template);

        return response()->json([
            'message' => 'Template kartu dihapus.',
            'deleted_id' => $result['deleted_id'],
            'summary' => $result['summary'],
        ]);
    }
}
