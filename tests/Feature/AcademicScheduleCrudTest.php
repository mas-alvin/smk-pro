<?php

namespace Tests\Feature;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\SchoolClass;
use App\Models\Subject;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AcademicScheduleCrudTest extends TestCase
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

    public function test_jadwal_page_renders_inertia_component(): void
    {
        $this->get(route('akademik.jadwal'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Akademik/Jadwal'));
    }

    public function test_matrix_and_records_endpoints_project_only_required_columns(): void
    {
        AcademicSchedule::query()->delete();

        $year = AcademicYear::factory()->active()->create(['name' => '2039/2040']);
        $major = Major::query()->where('code', 'PPLG')->first() ?? Major::factory()->create(['code' => 'PPLG']);
        $class = SchoolClass::factory()->create(['academic_year_id' => $year->id, 'major_id' => $major->id]);
        $subject = Subject::factory()->create(['major_id' => $major->id]);

        AcademicSchedule::factory()->count(6)->create([
            'academic_year_id' => $year->id,
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'notes' => 'Catatan lab rahasia tidak boleh masuk list',
        ]);

        $matrixResp = $this->getJson(route('akademik.jadwal.matrix', [
            'academic_year_id' => $year->id,
            'class_id' => $class->id,
        ]))
            ->assertOk()
            ->assertJsonCount(6, 'data')
            ->assertJsonPath('selected_columns', AcademicSchedule::LIST_COLUMNS);

        $this->assertArrayNotHasKey('notes', $matrixResp->json('data.0'));

        $this->getJson(route('akademik.jadwal.records', [
            'academic_year_id' => $year->id,
            'class_id' => $class->id,
            'page' => 1,
            'per_page' => 10,
        ]))
            ->assertOk()
            ->assertJsonPath('meta.total', 6)
            ->assertJsonCount(6, 'data');
    }

    public function test_enforces_conflict_detection_lazy_show_update_and_delete(): void
    {
        AcademicSchedule::query()->delete();

        $year = AcademicYear::factory()->active()->create(['name' => '2040/2041']);
        $major = Major::query()->where('code', 'PPLG')->first() ?? Major::factory()->create(['code' => 'PPLG']);
        $classA = SchoolClass::factory()->create(['academic_year_id' => $year->id, 'major_id' => $major->id, 'class_name' => 'X PPLG A']);
        $classB = SchoolClass::factory()->create(['academic_year_id' => $year->id, 'major_id' => $major->id, 'class_name' => 'X PPLG B']);
        $subject = Subject::factory()->create(['major_id' => $major->id]);

        $createResponse = $this->postJson(route('akademik.jadwal.store'), [
            'academic_year_id' => $year->id,
            'class_id' => $classA->id,
            'subject_id' => $subject->id,
            'teacher_name' => 'Ahmad Fauzi, S.Kom.',
            'campus_unit' => 'Putra',
            'day_name' => 'SENIN',
            'jp_slot' => 'JP1',
            'jp_count' => 2,
            'category' => 'PRODUKTIF',
            'room_name' => 'Lab PPLG Putra 1',
            'notes' => 'Bawa laptop masing-masing.',
        ])->assertCreated();

        $scheduleId = $createResponse->json('data.id');

        // Conflict check: same teacher at SENIN JP1 in another class fails with 422
        $this->postJson(route('akademik.jadwal.store'), [
            'academic_year_id' => $year->id,
            'class_id' => $classB->id,
            'subject_id' => $subject->id,
            'teacher_name' => 'Ahmad Fauzi, S.Kom.',
            'campus_unit' => 'Putra',
            'day_name' => 'SENIN',
            'jp_slot' => 'JP1',
            'jp_count' => 2,
            'category' => 'PRODUKTIF',
            'room_name' => 'Ruang Teori B',
        ])->assertStatus(422);

        // Lazy delta fetch: ONLY id & notes
        $showResponse = $this->getJson(route('akademik.jadwal.show', $scheduleId))
            ->assertOk()
            ->assertJsonPath('data.id', $scheduleId)
            ->assertJsonPath('data.notes', 'Bawa laptop masing-masing.')
            ->assertJsonPath('selected_columns', AcademicSchedule::LAZY_DETAIL_COLUMNS);

        $this->assertArrayNotHasKey('teacher_name', $showResponse->json('data'));

        $this->putJson(route('akademik.jadwal.update', $scheduleId), [
            'academic_year_id' => $year->id,
            'class_id' => $classA->id,
            'subject_id' => $subject->id,
            'teacher_name' => 'Ahmad Fauzi, S.Kom.',
            'campus_unit' => 'Putra',
            'day_name' => 'SELASA',
            'jp_slot' => 'JP2',
            'jp_count' => 2,
            'category' => 'PRODUKTIF',
            'room_name' => 'Lab PPLG Putra 1',
            'notes' => 'Catatan diperbarui.',
        ])->assertOk()
            ->assertJsonPath('data.day_name', 'SELASA');

        $this->deleteJson(route('akademik.jadwal.destroy', $scheduleId))->assertOk();
        $this->assertDatabaseMissing('academic_schedules', ['id' => $scheduleId]);
    }
}
