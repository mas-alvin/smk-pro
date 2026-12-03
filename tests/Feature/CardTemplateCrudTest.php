<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CardTemplateCrudTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUpTraits(): array
    {
        if (! extension_loaded('pdo_sqlite')) {
            config([
                'database.default' => 'mysql',
                'database.connections.mysql.database' => 'belajar-laravel',
            ]);
            DB::purge('mysql');
        }

        return parent::setUpTraits();
    }

    public function test_admin_can_upload_and_manage_portrait_and_landscape_card_templates(): void
    {
        Storage::fake('public');
        $user = User::factory()->create();

        $layout = [
            'photo' => ['label' => 'Foto Profil', 'x' => 10, 'y' => 20, 'fontSize' => 12, 'color' => '#0f172a', 'visible' => true],
            'full_name' => ['label' => 'Nama Lengkap', 'x' => 35, 'y' => 30, 'fontSize' => 14, 'color' => '#0f172a', 'visible' => true],
        ];

        $tinyPng = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');

        $createRes = $this->actingAs($user)->post('/pengaturan/kartu', [
            'name' => 'Kartu Pelajar Uji Portrait',
            'orientation' => 'PORTRAIT',
            'target_type' => 'STUDENT',
            'background_image' => UploadedFile::fake()->createWithContent('template.png', $tinyPng),
            'layout_config_json' => json_encode($layout),
            'is_active' => true,
            'notes' => 'Template uji portrait.',
        ], ['Accept' => 'application/json']);

        $createRes->assertCreated()
            ->assertJsonPath('data.name', 'Kartu Pelajar Uji Portrait')
            ->assertJsonPath('data.orientation', 'PORTRAIT');

        $templateId = $createRes->json('data.id');

        $this->actingAs($user)
            ->getJson('/pengaturan/kartu/records?orientation=PORTRAIT&page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary']);

        $this->actingAs($user)
            ->getJson("/pengaturan/kartu/{$templateId}")
            ->assertOk()
            ->assertJsonPath('data.notes', 'Template uji portrait.');

        $updatedLayout = $layout;
        $updatedLayout['full_name']['x'] = 42;

        $this->actingAs($user)
            ->post("/pengaturan/kartu/{$templateId}", [
                'name' => 'Kartu Pelajar Uji Landscape',
                'orientation' => 'LANDSCAPE',
                'target_type' => 'STUDENT',
                'layout_config_json' => json_encode($updatedLayout),
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.orientation', 'LANDSCAPE');

        $this->actingAs($user)
            ->patchJson("/pengaturan/kartu/{$templateId}/activate")
            ->assertOk()
            ->assertJsonPath('data.is_active', true);

        $this->actingAs($user)
            ->getJson('/pengaturan/kartu/aktif?target_type=STUDENT')
            ->assertOk()
            ->assertJsonStructure(['data']);

        $this->actingAs($user)
            ->deleteJson("/pengaturan/kartu/{$templateId}")
            ->assertOk()
            ->assertJsonPath('deleted_id', $templateId);

        $this->assertDatabaseMissing('card_templates', ['id' => $templateId]);
    }
}
