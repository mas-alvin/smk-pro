<?php

namespace Tests\Feature;

use App\Models\AcademicSchedule;
use App\Models\Major;
use App\Models\Subject;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SubjectCrudTest extends TestCase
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

    public function test_mapel_page_renders_inertia_component(): void
    {
        $this->get(route('akademik.mapel'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Akademik/Mapel'));
    }

    public function test_records_endpoint_paginates_and_projects_only_required_columns(): void
    {
        AcademicSchedule::query()->delete();
        Subject::query()->delete();

        $major = Major::query()->where('code', 'PPLG')->first() ?? Major::factory()->create(['code' => 'PPLG']);

        Subject::factory()->create([
            'subject_code' => 'PPLG-301',
            'subject_name' => 'Pemrograman Web & Mobile',
            'major_id' => $major->id,
            'description' => 'Deskripsi panjang tidak boleh ikut di list',
        ]);

        Subject::factory()->count(9)->create();

        $response = $this->getJson(route('akademik.mapel.records', [
            'page' => 1,
            'per_page' => 10,
        ]));

        $response->assertOk()
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 10)
            ->assertJsonPath('meta.last_page', 1)
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.selected_columns', Subject::LIST_COLUMNS);

        $firstRow = $response->json('data.0');
        $this->assertArrayHasKey('subject_code', $firstRow);
        $this->assertArrayHasKey('subject_name', $firstRow);
        $this->assertArrayNotHasKey('description', $firstRow);
        $this->assertArrayNotHasKey('created_at', $firstRow);
    }

    public function test_can_create_lazy_show_update_and_delete_subject(): void
    {
        AcademicSchedule::query()->delete();
        Subject::query()->delete();

        $major = Major::query()->where('code', 'TBS')->first() ?? Major::factory()->create(['code' => 'TBS']);

        $createResponse = $this->postJson(route('akademik.mapel.store'), [
            'subject_code' => 'TBS-301',
            'subject_name' => 'Produksi Busana Industri',
            'major_id' => $major->id,
            'subject_type' => 'Kejuruan Produktif',
            'weekly_hours' => 6,
            'lead_teacher_name' => 'Dewi Sartika, S.Sn.',
            'status' => 'ACTIVE',
            'description' => 'Produksi massal garmen dan QC.',
        ]);

        $createResponse->assertCreated()
            ->assertJsonPath('data.subject_code', 'TBS-301')
            ->assertJsonPath('data.major_code', 'TBS');

        $id = $createResponse->json('data.id');

        // Lazy delta fetch: ONLY id & description
        $showResponse = $this->getJson(route('akademik.mapel.show', $id))
            ->assertOk()
            ->assertJsonPath('data.id', $id)
            ->assertJsonPath('data.description', 'Produksi massal garmen dan QC.')
            ->assertJsonPath('selected_columns', Subject::LAZY_DETAIL_COLUMNS);

        $showData = $showResponse->json('data');
        $this->assertArrayNotHasKey('subject_code', $showData);
        $this->assertArrayNotHasKey('subject_name', $showData);

        $this->putJson(route('akademik.mapel.update', $id), [
            'subject_code' => 'TBS-301',
            'subject_name' => 'Produksi Busana Industri Lanjut',
            'major_id' => $major->id,
            'subject_type' => 'Kejuruan Produktif',
            'weekly_hours' => 8,
            'lead_teacher_name' => 'Dewi Sartika, S.Sn.',
            'status' => 'ACTIVE',
            'description' => 'Deskripsi terbaru.',
        ])->assertOk()
            ->assertJsonPath('data.subject_name', 'Produksi Busana Industri Lanjut')
            ->assertJsonPath('data.weekly_hours', 8);

        $this->deleteJson(route('akademik.mapel.destroy', $id))
            ->assertOk();

        $this->assertDatabaseMissing('subjects', ['id' => $id]);
    }
}
