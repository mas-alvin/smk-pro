<?php

namespace Tests\Feature;

use App\Models\AcademicSchedule;
use App\Models\ClassPromotion;
use App\Models\ClassStudent;
use App\Models\GraduationBatchStudent;
use App\Models\Major;
use App\Models\SchoolClass;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MajorCrudTest extends TestCase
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

    public function test_jurusan_page_renders_inertia_component(): void
    {
        $this->get(route('akademik.jurusan'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Akademik/Jurusan'));
    }

    public function test_records_endpoint_paginates_and_projects_only_required_columns(): void
    {
        GraduationBatchStudent::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        AcademicSchedule::query()->delete();
        SchoolClass::query()->delete();
        Major::query()->delete();

        Major::factory()->create([
            'code' => 'PPLG',
            'name' => 'Pengembangan Perangkat Lunak dan Gim',
            'description' => 'Deskripsi panjang tidak boleh ikut ke payload tabel utama',
        ]);

        Major::factory()->count(6)->create();

        $response = $this->getJson(route('akademik.jurusan.records', [
            'page' => 1,
            'per_page' => 10,
        ]));

        $response->assertOk()
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 7)
            ->assertJsonPath('meta.last_page', 1)
            ->assertJsonCount(7, 'data')
            ->assertJsonPath('meta.selected_columns', Major::LIST_COLUMNS);

        $firstRow = $response->json('data.0');
        $this->assertArrayHasKey('code', $firstRow);
        $this->assertArrayHasKey('name', $firstRow);
        $this->assertArrayNotHasKey('description', $firstRow);
        $this->assertArrayNotHasKey('created_at', $firstRow);
    }

    public function test_can_create_lazy_show_update_and_delete_major(): void
    {
        GraduationBatchStudent::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        AcademicSchedule::query()->delete();
        SchoolClass::query()->delete();
        Major::query()->delete();

        $createResponse = $this->postJson(route('akademik.jurusan.store'), [
            'code' => 'PPLG',
            'name' => 'Pengembangan Perangkat Lunak dan Gim',
            'field' => 'Teknologi Informasi',
            'campus_scope' => 'Putra & Putri',
            'head_name' => 'Ahmad Fauzi, S.Kom., M.T.',
            'accreditation' => 'A (Unggul)',
            'spmb_quota' => 120,
            'status' => 'ACTIVE',
            'description' => 'Fokus rekayasa web & mobile.',
        ]);

        $createResponse->assertCreated()
            ->assertJsonPath('data.code', 'PPLG')
            ->assertJsonPath('data.description', 'Fokus rekayasa web & mobile.');

        $id = $createResponse->json('data.id');

        // Lazy delta fetch: ONLY id & description
        $showResponse = $this->getJson(route('akademik.jurusan.show', $id))
            ->assertOk()
            ->assertJsonPath('data.id', $id)
            ->assertJsonPath('data.description', 'Fokus rekayasa web & mobile.')
            ->assertJsonPath('selected_columns', Major::LAZY_DETAIL_COLUMNS);

        $showData = $showResponse->json('data');
        $this->assertArrayNotHasKey('name', $showData);
        $this->assertArrayNotHasKey('code', $showData);

        $this->putJson(route('akademik.jurusan.update', $id), [
            'code' => 'PPLG',
            'name' => 'PPLG Terpadu',
            'field' => 'Teknologi Informasi',
            'campus_scope' => 'Putra & Putri',
            'head_name' => 'Ahmad Fauzi, S.Kom., M.T.',
            'accreditation' => 'A (Unggul)',
            'spmb_quota' => 140,
            'status' => 'ACTIVE',
            'description' => 'Deskripsi terbaru.',
        ])->assertOk()
            ->assertJsonPath('data.name', 'PPLG Terpadu')
            ->assertJsonPath('data.spmb_quota', 140);

        $this->deleteJson(route('akademik.jurusan.destroy', $id))
            ->assertOk();

        $this->assertDatabaseMissing('majors', ['id' => $id]);
    }
}
