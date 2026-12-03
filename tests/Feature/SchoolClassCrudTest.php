<?php

namespace Tests\Feature;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\ClassPromotion;
use App\Models\ClassStudent;
use App\Models\GraduationBatchStudent;
use App\Models\Major;
use App\Models\SchoolClass;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SchoolClassCrudTest extends TestCase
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

    public function test_rombel_page_renders_inertia_component(): void
    {
        $this->get(route('akademik.rombel'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Akademik/Rombel'));
    }

    public function test_records_endpoint_paginates_and_projects_only_required_columns(): void
    {
        GraduationBatchStudent::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        AcademicSchedule::query()->delete();
        SchoolClass::query()->delete();

        $year = AcademicYear::factory()->active()->create(['name' => '2035/2036']);
        $major = Major::query()->where('code', 'PPLG')->first() ?? Major::factory()->create(['code' => 'PPLG']);

        SchoolClass::factory()->create([
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'class_code' => 'X-PPLG-TEST',
            'class_name' => 'X PPLG Test',
            'notes' => 'Catatan kelas tidak boleh ikut di list',
        ]);

        SchoolClass::factory()->count(8)->create([
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
        ]);

        $response = $this->getJson(route('akademik.rombel.records', [
            'page' => 1,
            'per_page' => 10,
        ]));

        $response->assertOk()
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 9)
            ->assertJsonPath('meta.last_page', 1)
            ->assertJsonCount(9, 'data')
            ->assertJsonPath('meta.selected_columns', SchoolClass::LIST_COLUMNS);

        $firstRow = $response->json('data.0');
        $this->assertArrayHasKey('class_code', $firstRow);
        $this->assertArrayHasKey('class_name', $firstRow);
        $this->assertArrayNotHasKey('notes', $firstRow);
        $this->assertArrayNotHasKey('created_at', $firstRow);
    }

    public function test_can_create_lazy_show_update_and_delete_school_class(): void
    {
        GraduationBatchStudent::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        AcademicSchedule::query()->delete();
        SchoolClass::query()->delete();

        $year = AcademicYear::factory()->active()->create(['name' => '2036/2037']);
        $major = Major::query()->where('code', 'TBS')->first() ?? Major::factory()->create(['code' => 'TBS']);

        $createResponse = $this->postJson(route('akademik.rombel.store'), [
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'class_code' => 'XI-TBS-2',
            'class_name' => 'XI TBS 2',
            'grade_level' => 'XI',
            'campus_unit' => 'Putri',
            'homeroom_teacher_name' => 'Fatimah Zahra, M.Pd.',
            'capacity' => 32,
            'students_count' => 26,
            'status' => 'ACTIVE',
            'notes' => 'Ruang Studio Garmen Lt. 2.',
        ]);

        $createResponse->assertCreated()
            ->assertJsonPath('data.class_code', 'XI-TBS-2')
            ->assertJsonPath('data.major_code', 'TBS');

        $id = $createResponse->json('data.id');

        // Lazy delta fetch: ONLY id & notes
        $showResponse = $this->getJson(route('akademik.rombel.show', $id))
            ->assertOk()
            ->assertJsonPath('data.id', $id)
            ->assertJsonPath('data.notes', 'Ruang Studio Garmen Lt. 2.')
            ->assertJsonPath('selected_columns', SchoolClass::LAZY_DETAIL_COLUMNS);

        $showData = $showResponse->json('data');
        $this->assertArrayNotHasKey('class_code', $showData);
        $this->assertArrayNotHasKey('class_name', $showData);

        $this->putJson(route('akademik.rombel.update', $id), [
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'class_code' => 'XI-TBS-2',
            'class_name' => 'XI TBS 2 Unggulan',
            'grade_level' => 'XI',
            'campus_unit' => 'Putri',
            'homeroom_teacher_name' => 'Fatimah Zahra, M.Pd.',
            'capacity' => 34,
            'students_count' => 28,
            'status' => 'ACTIVE',
            'notes' => 'Catatan diperbarui.',
        ])->assertOk()
            ->assertJsonPath('data.class_name', 'XI TBS 2 Unggulan')
            ->assertJsonPath('data.students_count', 28);

        $this->deleteJson(route('akademik.rombel.destroy', $id))
            ->assertOk();

        $this->assertDatabaseMissing('classes', ['id' => $id]);
    }
}
