<?php

namespace Tests\Feature;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\ClassPromotion;
use App\Models\ClassStudent;
use App\Models\GraduationBatchStudent;
use App\Models\SchoolClass;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AcademicYearCrudTest extends TestCase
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

    public function test_academic_year_page_renders_inertia_component(): void
    {
        $response = $this->get(route('akademik.tahun-ajaran'));

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Akademik/TahunAjaran'));
    }

    public function test_records_endpoint_paginates_and_projects_only_required_columns(): void
    {
        GraduationBatchStudent::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        AcademicSchedule::query()->delete();
        SchoolClass::query()->delete();
        AcademicYear::query()->delete();

        AcademicYear::factory()->active()->create([
            'name' => '2026/2027',
            'start_date' => '2026-07-13',
            'end_date' => '2027-06-19',
            'notes' => 'Catatan rahasia internal tidak boleh ikut list',
        ]);

        AcademicYear::factory()->archived()->count(11)->create();

        $response = $this->getJson(route('akademik.tahun-ajaran.records', [
            'page' => 1,
            'per_page' => 10,
        ]));

        $response->assertOk()
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 12)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.selected_columns', AcademicYear::LIST_COLUMNS)
            ->assertJsonPath('summary.active_year.name', '2026/2027');

        $firstRow = $response->json('data.0');
        $this->assertArrayHasKey('id', $firstRow);
        $this->assertArrayHasKey('uuid', $firstRow);
        $this->assertArrayHasKey('name', $firstRow);
        $this->assertArrayHasKey('start_date', $firstRow);
        $this->assertArrayHasKey('end_date', $firstRow);
        $this->assertArrayHasKey('is_active', $firstRow);
        $this->assertArrayHasKey('status', $firstRow);
        $this->assertArrayNotHasKey('notes', $firstRow);
        $this->assertArrayNotHasKey('created_at', $firstRow);
        $this->assertArrayNotHasKey('updated_at', $firstRow);
    }

    public function test_records_endpoint_filters_by_status_and_search(): void
    {
        GraduationBatchStudent::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        AcademicSchedule::query()->delete();
        SchoolClass::query()->delete();
        AcademicYear::query()->delete();

        AcademicYear::factory()->active()->create(['name' => '2026/2027']);
        AcademicYear::factory()->create(['name' => '2027/2028', 'status' => 'SCHEDULED']);
        AcademicYear::factory()->archived()->create(['name' => '2025/2026']);

        $this->getJson(route('akademik.tahun-ajaran.records', ['status' => 'SCHEDULED']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', '2027/2028');

        $this->getJson(route('akademik.tahun-ajaran.records', ['search' => '2025']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', '2025/2026');
    }

    public function test_can_create_show_update_activate_and_delete_academic_year(): void
    {
        GraduationBatchStudent::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        AcademicSchedule::query()->delete();
        SchoolClass::query()->delete();
        AcademicYear::query()->delete();

        $existingActive = AcademicYear::factory()->active()->create([
            'name' => '2026/2027',
            'start_date' => '2026-07-13',
            'end_date' => '2027-06-19',
        ]);

        // Create
        $createResponse = $this->postJson(route('akademik.tahun-ajaran.store'), [
            'name' => '2027/2028',
            'start_date' => '2027-07-12',
            'end_date' => '2028-06-17',
            'status' => 'SCHEDULED',
            'notes' => 'Rencana tahun ajaran baru',
        ]);

        $createResponse->assertCreated()
            ->assertJsonPath('data.name', '2027/2028')
            ->assertJsonPath('data.is_active', false);

        $createdId = $createResponse->json('data.id');

        // Show detail (delta lazy-load: ONLY id & notes, never re-sending fields already in state)
        $showResponse = $this->getJson(route('akademik.tahun-ajaran.show', $createdId))
            ->assertOk()
            ->assertJsonPath('data.id', $createdId)
            ->assertJsonPath('data.notes', 'Rencana tahun ajaran baru')
            ->assertJsonPath('selected_columns', AcademicYear::LAZY_DETAIL_COLUMNS);

        $showData = $showResponse->json('data');
        $this->assertArrayNotHasKey('name', $showData);
        $this->assertArrayNotHasKey('start_date', $showData);
        $this->assertArrayNotHasKey('end_date', $showData);
        $this->assertArrayNotHasKey('status', $showData);
        $this->assertArrayNotHasKey('uuid', $showData);

        // Update
        $this->putJson(route('akademik.tahun-ajaran.update', $createdId), [
            'name' => '2027/2028-REV',
            'start_date' => '2027-07-13',
            'end_date' => '2028-06-18',
            'status' => 'SCHEDULED',
            'notes' => 'Catatan diperbarui',
        ])->assertOk()
            ->assertJsonPath('data.name', '2027/2028-REV');

        // Activate atomically
        $this->patchJson(route('akademik.tahun-ajaran.activate', $createdId))
            ->assertOk()
            ->assertJsonPath('data.is_active', true)
            ->assertJsonPath('data.status', 'ACTIVE');

        $this->assertDatabaseHas('academic_years', [
            'id' => $existingActive->id,
            'is_active' => false,
            'status' => 'ARCHIVED',
        ]);

        // Prevent deleting active year
        $this->deleteJson(route('akademik.tahun-ajaran.destroy', $createdId))
            ->assertStatus(422);

        // Allow deleting archived non-active year
        $this->deleteJson(route('akademik.tahun-ajaran.destroy', $existingActive->id))
            ->assertOk();

        $this->assertDatabaseMissing('academic_years', ['id' => $existingActive->id]);
    }
}
