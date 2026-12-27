<?php

namespace App\Services;

use App\Models\CardTemplate;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class CardTemplateService
{
    /**
     * @return array<string, mixed>
     */
    public function getPaginated(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $orientation = (string) ($filters['orientation'] ?? 'all');

        $paginator = CardTemplate::query()
            ->select([
                'id',
                'name',
                'orientation',
                'target_type',
                'background_image_path',
                'is_active',
                'updated_at',
            ])
            ->when($orientation !== 'all', fn ($q) => $q->where('orientation', $orientation))
            ->when($search !== '', fn ($q) => $q->where('name', 'like', "%{$search}%"))
            ->orderByDesc('is_active')
            ->orderByDesc('id')
            ->paginate($perPage);

        return [
            'paginator' => $paginator,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<int, CardTemplate>
     */
    public function getForPrinting(string $targetType = 'STUDENT'): array
    {
        $normalized = in_array(strtoupper($targetType), ['STUDENT', 'TEACHER', 'STAFF'], true)
            ? strtoupper($targetType)
            : 'STUDENT';

        return CardTemplate::query()
            ->whereIn('target_type', [$normalized, 'ALL'])
            ->orderByDesc('is_active')
            ->orderByDesc('id')
            ->get()
            ->all();
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        return [
            'total_templates' => CardTemplate::query()->count(),
            'active_templates' => CardTemplate::query()->where('is_active', true)->count(),
            'portrait_count' => CardTemplate::query()->where('orientation', 'PORTRAIT')->count(),
            'landscape_count' => CardTemplate::query()->where('orientation', 'LANDSCAPE')->count(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getLazyDetail(CardTemplate $template): array
    {
        return [
            'id' => $template->id,
            'layout_config_json' => $template->layout_config_json,
            'notes' => $template->notes,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function create(array $data, ?UploadedFile $image = null): array
    {
        $layout = is_string($data['layout_config_json'])
            ? json_decode($data['layout_config_json'], true)
            : $data['layout_config_json'];

        $imagePath = $image ? $image->store('card-templates', 'public') : null;

        $created = DB::transaction(function () use ($data, $layout, $imagePath): CardTemplate {
            $isActive = filter_var($data['is_active'] ?? false, FILTER_VALIDATE_BOOLEAN);
            if ($isActive) {
                CardTemplate::query()
                    ->where('target_type', $data['target_type'])
                    ->update(['is_active' => false]);
            }

            return CardTemplate::query()->create([
                'name' => $data['name'],
                'orientation' => $data['orientation'],
                'target_type' => $data['target_type'],
                'background_image_path' => $imagePath ? '/storage/'.$imagePath : null,
                'layout_config_json' => is_array($layout) ? $layout : [],
                'is_active' => $isActive,
                'notes' => $data['notes'] ?? null,
            ]);
        });

        return [
            'record' => $created,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function updateLayout(CardTemplate $template, array $data, ?UploadedFile $image = null): array
    {
        $layout = is_string($data['layout_config_json'])
            ? json_decode($data['layout_config_json'], true)
            : $data['layout_config_json'];

        $newImagePath = $template->background_image_path;
        if ($image) {
            if ($template->background_image_path && str_starts_with($template->background_image_path, '/storage/')) {
                $oldRel = str_replace('/storage/', '', $template->background_image_path);
                Storage::disk('public')->delete($oldRel);
            }
            $stored = $image->store('card-templates', 'public');
            $newImagePath = '/storage/'.$stored;
        }

        $updated = DB::transaction(function () use ($template, $data, $layout, $newImagePath): CardTemplate {
            $hasActiveFlag = array_key_exists('is_active', $data);
            $isActive = $hasActiveFlag ? filter_var($data['is_active'], FILTER_VALIDATE_BOOLEAN) : $template->is_active;

            if ($hasActiveFlag && $isActive) {
                CardTemplate::query()
                    ->where('target_type', $data['target_type'])
                    ->where('id', '!=', $template->id)
                    ->where('is_active', true)
                    ->update(['is_active' => false]);
            }

            $template->update([
                'name' => $data['name'],
                'orientation' => $data['orientation'],
                'target_type' => $data['target_type'],
                'background_image_path' => $newImagePath,
                'layout_config_json' => is_array($layout) ? $layout : $template->layout_config_json,
                'is_active' => $isActive,
                'notes' => $data['notes'] ?? $template->notes,
            ]);

            return $template->fresh();
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function activate(CardTemplate $template): array
    {
        $updated = DB::transaction(function () use ($template): CardTemplate {
            CardTemplate::query()
                ->where('target_type', $template->target_type)
                ->update(['is_active' => false]);

            CardTemplate::query()
                ->where('id', $template->id)
                ->update(['is_active' => true]);

            return $template->fresh();
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function delete(CardTemplate $template): array
    {
        $id = $template->id;
        if ($template->background_image_path && str_starts_with($template->background_image_path, '/storage/')) {
            $oldRel = str_replace('/storage/', '', $template->background_image_path);
            Storage::disk('public')->delete($oldRel);
        }
        DB::transaction(fn () => $template->delete());

        return [
            'deleted_id' => $id,
            'summary' => $this->getSummary(),
        ];
    }
}
