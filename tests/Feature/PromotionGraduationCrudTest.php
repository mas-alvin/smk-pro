<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\ClassPromotion;
use App\Models\ClassStudent;
use App\Models\GraduationBatch;
use App\Models\GraduationBatchStudent;
use App\Models\Major;
use App\Models\Person;
use App\Models\SchoolClass;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PromotionGraduationCrudTest extends TestCase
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

    public function test_kenaikan_page_renders_inertia_component(): void
    {
        $this->get(route('akademik.kenaikan'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Akademik/KenaikanKelulusan'));
    }

    public function test_candidates_endpoint_paginates_and_projects_minimal_columns(): void
    {
        GraduationBatchStudent::query()->delete();
        GraduationBatch::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        Person::query()->delete();

        $year = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::factory()->create(['is_active' => true, 'status' => 'ACTIVE']);
        $major = Major::query()->first() ?? Major::factory()->create(['status' => 'ACTIVE']);
        $classX = SchoolClass::factory()->create([
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'grade_level' => 'X',
            'class_name' => 'X PPLG Uji',
            'status' => 'ACTIVE',
        ]);

        foreach (range(1, 8) as $idx) {
            $person = Person::factory()->create([
                'full_name' => "Siswa Uji {$idx}",
                'notes' => 'Catatan rahasia tidak boleh di list',
                'guardian_phone' => '08129999000'.$idx,
            ]);
            ClassStudent::query()->create([
                'academic_year_id' => $year->id,
                'class_id' => $classX->id,
                'person_id' => $person->id,
                'start_date' => '2026-07-13',
                'enrollment_status' => 'ACTIVE',
            ]);
        }

        $response = $this->getJson(route('akademik.kenaikan.candidates', [
            'tab' => 'promotion',
            'page' => 1,
            'per_page' => 10,
        ]));

        $response->assertOk()
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 8)
            ->assertJsonCount(8, 'data')
            ->assertJsonPath('meta.selected_columns', Person::PROMOTION_LIST_COLUMNS);

        $firstRow = $response->json('data.0');
        $this->assertArrayHasKey('full_name', $firstRow);
        $this->assertArrayHasKey('identity_number', $firstRow);
        $this->assertArrayNotHasKey('notes', $firstRow);
        $this->assertArrayNotHasKey('guardian_phone', $firstRow);
    }

    public function test_can_promote_students_atomically_and_fetch_lazy_history_detail(): void
    {
        GraduationBatchStudent::query()->delete();
        GraduationBatch::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        Person::query()->delete();

        $year = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::factory()->create(['is_active' => true, 'status' => 'ACTIVE']);
        $major = Major::query()->first() ?? Major::factory()->create(['status' => 'ACTIVE']);

        $fromClass = SchoolClass::factory()->create([
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'grade_level' => 'X',
            'class_name' => 'X PPLG Asal',
            'students_count' => 2,
            'status' => 'ACTIVE',
        ]);
        $toClass = SchoolClass::factory()->create([
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'grade_level' => 'XI',
            'class_name' => 'XI PPLG Tujuan',
            'students_count' => 0,
            'status' => 'ACTIVE',
        ]);

        $studentA = Person::factory()->create(['status' => 'ACTIVE']);
        $studentB = Person::factory()->create(['status' => 'ACTIVE']);

        foreach ([$studentA, $studentB] as $student) {
            ClassStudent::query()->create([
                'academic_year_id' => $year->id,
                'class_id' => $fromClass->id,
                'person_id' => $student->id,
                'start_date' => '2026-07-13',
                'enrollment_status' => 'ACTIVE',
            ]);
        }

        $promoteRes = $this->postJson(route('akademik.kenaikan.promote'), [
            'person_ids' => [$studentA->id, $studentB->id],
            'to_class_id' => $toClass->id,
            'notes' => 'Berita acara kenaikan kelas rapat dewan guru.',
        ]);

        $promoteRes->assertCreated()
            ->assertJsonPath('promoted_total', 2)
            ->assertJsonPath('to_class_name', 'XI PPLG Tujuan');

        $this->assertDatabaseHas('class_students', [
            'person_id' => $studentA->id,
            'class_id' => $fromClass->id,
            'enrollment_status' => 'PROMOTED',
        ]);
        $this->assertDatabaseHas('class_students', [
            'person_id' => $studentA->id,
            'class_id' => $toClass->id,
            'enrollment_status' => 'ACTIVE',
        ]);
        $this->assertDatabaseHas('class_promotions', [
            'from_class_id' => $fromClass->id,
            'to_class_id' => $toClass->id,
            'promoted_count' => 2,
        ]);

        $promotionId = ClassPromotion::query()->latest('id')->value('id');

        $historyRes = $this->getJson(route('akademik.kenaikan.history', ['type' => 'promotion']))
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->assertArrayNotHasKey('notes', $historyRes->json('data.0'));

        $this->getJson(route('akademik.kenaikan.history.show', ['id' => $promotionId, 'type' => 'promotion']))
            ->assertOk()
            ->assertJsonPath('data.notes', 'Berita acara kenaikan kelas rapat dewan guru.')
            ->assertJsonPath('selected_columns', ClassPromotion::LAZY_DETAIL_COLUMNS);
    }

    public function test_can_graduate_grade12_students_across_majors_and_view_batch_detail(): void
    {
        GraduationBatchStudent::query()->delete();
        GraduationBatch::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        Person::query()->delete();

        $year = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::factory()->create(['is_active' => true, 'status' => 'ACTIVE']);
        $major = Major::query()->first() ?? Major::factory()->create(['status' => 'ACTIVE']);

        $classXii = SchoolClass::factory()->create([
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'grade_level' => 'XII',
            'class_name' => 'XII PPLG Lulus',
            'students_count' => 2,
            'status' => 'ACTIVE',
        ]);

        $grad1 = Person::factory()->create(['full_name' => 'Kandidat XII Satu', 'status' => 'ACTIVE']);
        $grad2 = Person::factory()->create(['full_name' => 'Kandidat XII Dua', 'status' => 'ACTIVE']);

        foreach ([$grad1, $grad2] as $student) {
            ClassStudent::query()->create([
                'academic_year_id' => $year->id,
                'class_id' => $classXii->id,
                'person_id' => $student->id,
                'start_date' => '2026-07-13',
                'enrollment_status' => 'ACTIVE',
            ]);
        }

        $res = $this->postJson(route('akademik.kenaikan.graduate'), [
            'select_all_grade12' => true,
            'generation_label' => 'Angkatan 2026 Uji',
            'notes' => 'SK Penetapan Kelulusan Nomor 045/2026',
        ]);

        $res->assertCreated()
            ->assertJsonPath('total_graduated', 2)
            ->assertJsonPath('data.generation_label', 'Angkatan 2026 Uji');

        $batchId = $res->json('data.id');

        $this->assertDatabaseHas('people', ['id' => $grad1->id, 'status' => 'GRADUATED']);
        $this->assertDatabaseHas('class_students', ['person_id' => $grad1->id, 'enrollment_status' => 'GRADUATED']);
        $this->assertDatabaseHas('graduation_batch_students', ['graduation_batch_id' => $batchId, 'person_id' => $grad2->id]);

        $this->getJson(route('akademik.kenaikan.history.show', ['id' => $batchId, 'type' => 'graduation']))
            ->assertOk()
            ->assertJsonPath('data.notes', 'SK Penetapan Kelulusan Nomor 045/2026')
            ->assertJsonCount(2, 'data.students');
    }
}
