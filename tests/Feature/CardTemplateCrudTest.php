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

    protected function setUp(): void
    {
        parent::setUp();

        if (config('database.default') === 'sqlite') {
            $this->artisan('migrate');
        }
    }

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
            'photo' => ['label' => 'Foto Profil', 'x' => 10, 'y' => 20, 'width' => 35, 'height' => 55, 'layer' => 'behind', 'borderRadius' => 12, 'fontSize' => 12, 'color' => '#0f172a', 'visible' => true],
            'full_name' => ['label' => 'Nama Lengkap', 'x' => 35, 'y' => 30, 'fontSize' => 14, 'color' => '#0f172a', 'visible' => true],
            'major' => ['label' => 'Jurusan / Bidang', 'x' => 35, 'y' => 54, 'fontSize' => 10, 'color' => '#0f172a', 'visible' => true],
            'birth_place_date' => ['label' => 'Tempat, Tanggal Lahir', 'x' => 35, 'y' => 64, 'fontSize' => 10, 'color' => '#334155', 'visible' => true],
            'qr_code' => ['label' => 'QR Code', 'x' => 75, 'y' => 56, 'size' => 84, 'visible' => true],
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
            ->assertJsonPath('data.notes', 'Template uji portrait.')
            ->assertJsonPath('data.layout_config_json.photo.layer', 'behind')
            ->assertJsonPath('data.layout_config_json.photo.width', 35)
            ->assertJsonPath('data.layout_config_json.qr_code.size', 84)
            ->assertJsonPath('data.layout_config_json.major.visible', true)
            ->assertJsonPath('data.layout_config_json.birth_place_date.visible', true);

        $updatedLayout = $layout;
        $updatedLayout['full_name']['x'] = 42;
        $updatedLayout['photo']['x'] = 18;
        $updatedLayout['photo']['width'] = 42;
        $updatedLayout['photo']['layer'] = 'above';
        $updatedLayout['identity_number'] = [
            'label' => 'NISN / NIP',
            'x' => 42,
            'y' => 48,
            'fontSize' => 11,
            'color' => '#334155',
            'visible' => true,
        ];

        $this->actingAs($user)
            ->post("/pengaturan/kartu/{$templateId}", [
                'name' => 'Kartu Pelajar Uji Landscape',
                'orientation' => 'LANDSCAPE',
                'target_type' => 'STUDENT',
                'is_active' => false,
                'layout_config_json' => json_encode($updatedLayout),
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.orientation', 'LANDSCAPE')
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.layout_config_json.photo.x', 18)
            ->assertJsonPath('data.layout_config_json.identity_number.x', 42);

        $this->actingAs($user)
            ->getJson("/pengaturan/kartu/{$templateId}")
            ->assertOk()
            ->assertJsonPath('data.layout_config_json.photo.x', 18)
            ->assertJsonPath('data.layout_config_json.photo.width', 42)
            ->assertJsonPath('data.layout_config_json.photo.layer', 'above')
            ->assertJsonPath('data.layout_config_json.identity_number.x', 42)
            ->assertJsonPath('data.layout_config_json.identity_number.y', 48);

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
