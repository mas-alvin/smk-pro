<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\HomeroomAssignment;
use App\Models\Major;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\TeacherProfile;
use App\Models\TeacherUnitAssignment;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TeacherModuleCrudTest extends TestCase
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

    private function resetTeacherTables(): void
    {
        HomeroomAssignment::query()->delete();
        TeacherUnitAssignment::query()->delete();
        TeacherProfile::query()->delete();
        Person::query()->where('person_type', 'TEACHER')->delete();
    }

    public function test_guru_pages_render_inertia_components(): void
    {
        $this->get(route('civitas.guru.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Civitas/Guru/Index'));

        $this->get(route('civitas.guru.penugasan'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Civitas/Guru/Penugasan'));

        $this->get(route('civitas.guru.wali-bk'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Civitas/Guru/WaliBk'));
    }

    public function test_guru_records_paginate_with_minimal_projection_and_crud_works(): void
    {
        $this->resetTeacherTables();

        foreach (range(1, 7) as $idx) {
            $teacher = Person::factory()->state([
                'person_type' => 'TEACHER',
                'full_name' => "Guru Uji {$idx}, S.Pd.",
                'identity_number' => '19900101000'.$idx,
                'unit_placement' => 'Putra',
                'notes' => 'Catatan kepegawaian rahasia',
            ])->create();

            TeacherProfile::query()->create([
                'person_id' => $teacher->id,
                'teacher_category' => 'Guru Produktif Kejuruan',
                'main_subject' => 'Pemrograman '.$idx,
                'address' => 'Komplek Pendidik Blok '.$idx,
                'education' => 'S1 Teknik',
            ]);
        }

        $res = $this->getJson(route('civitas.guru.records', ['page' => 1, 'per_page' => 10]));
        $res->assertOk()
            ->assertJsonPath('meta.total', 7)
            ->assertJsonCount(7, 'data')
            ->assertJsonPath('meta.selected_columns', Person::TEACHER_LIST_COLUMNS);

        $firstRow = $res->json('data.0');
        $this->assertArrayHasKey('full_name', $firstRow);
        $this->assertArrayHasKey('main_subject', $firstRow);
        $this->assertArrayNotHasKey('address', $firstRow);
        $this->assertArrayNotHasKey('education', $firstRow);
        $this->assertArrayNotHasKey('notes', $firstRow);

        // Create
        $createRes = $this->postJson(route('civitas.guru.store'), [
            'full_name' => 'Drs. Hasan Basri, M.Pd.',
            'identity_number' => '197805152010011009',
            'gender' => 'L',
            'unit_placement' => 'Lintas Unit Pa/Pi',
            'status' => 'ACTIVE',
            'teacher_category' => 'Guru Muatan Khusus / Agama',
            'main_subject' => 'Pendidikan Karakter & Akhlak',
            'address' => 'Pegantenan Pamekasan',
            'rfid_uid' => 'GR-TEST-99',
        ])->assertCreated();

        $newId = $createRes->json('data.id');
        $this->assertDatabaseHas('people', ['id' => $newId, 'person_type' => 'TEACHER']);

        // Lazy Detail Fetch
        $detailRes = $this->getJson(route('civitas.guru.detail', ['teacher' => $newId]))
            ->assertOk()
            ->assertJsonPath('data.address', 'Pegantenan Pamekasan')
            ->assertJsonPath('data.rfid_uid', 'GR-TEST-99');
        $this->assertArrayNotHasKey('full_name', $detailRes->json('data'));

        // Update
        $this->putJson(route('civitas.guru.update', $newId), [
            'full_name' => 'Drs. Hasan Basri, M.Pd.I.',
            'identity_number' => '197805152010011009',
            'gender' => 'L',
            'unit_placement' => 'Lintas Unit Pa/Pi',
            'status' => 'ACTIVE',
            'teacher_category' => 'Guru Muatan Khusus / Agama',
            'main_subject' => 'Akhlak & Kepemimpinan',
        ])->assertOk()
            ->assertJsonPath('data.full_name', 'Drs. Hasan Basri, M.Pd.I.');

        // Delete
        $this->deleteJson(route('civitas.guru.destroy', $newId))->assertOk();
        $this->assertDatabaseMissing('people', ['id' => $newId]);
    }

    public function test_penugasan_unit_prefill_and_save_work(): void
    {
        $this->resetTeacherTables();

        $teacher = Person::factory()->state([
            'person_type' => 'TEACHER',
            'full_name' => 'Ahmad Fauzi Uji, M.T.',
            'unit_placement' => 'Lintas Unit Pa/Pi',
        ])->create();
        TeacherProfile::query()->create([
            'person_id' => $teacher->id,
            'teacher_category' => 'Guru Produktif Kejuruan',
            'main_subject' => 'Rekayasa Perangkat Lunak',
        ]);

        $this->getJson(route('civitas.guru.penugasan.prefill', ['person_id' => $teacher->id]))
            ->assertOk()
            ->assertJsonPath('data.placement_label', 'Lintas Unit Pa/Pi');

        $saveRes = $this->postJson(route('civitas.guru.penugasan.store'), [
            'person_id' => $teacher->id,
            'placement_label' => 'Lintas Unit Pa/Pi',
            'morning_unit' => 'Unit SMK Putra',
            'morning_time' => '07:30 - 09:45 WIB',
            'morning_subject' => 'Pemrograman Web (XII PPLG 1)',
            'morning_room' => 'Lab PPLG 1',
            'afternoon_unit' => 'Unit SMK Putri',
            'afternoon_time' => '10:30 - 12:30 WIB',
            'afternoon_subject' => 'Basis Data (XII PPLG 2)',
            'afternoon_room' => 'Lab Putri',
            'notes' => 'Aturan tap terpisah Pa/Pi.',
        ])->assertCreated()
            ->assertJsonPath('data.teacher_name', 'Ahmad Fauzi Uji, M.T.');

        $assignmentId = $saveRes->json('data.id');
        $this->getJson(route('civitas.guru.penugasan.show', $assignmentId))
            ->assertOk()
            ->assertJsonPath('data.notes', 'Aturan tap terpisah Pa/Pi.');
    }

    public function test_homeroom_plotting_creates_updates_and_deletes_atomically(): void
    {
        $this->resetTeacherTables();

        $year = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::factory()->create(['is_active' => true, 'status' => 'ACTIVE']);
        $major = Major::query()->first() ?? Major::factory()->create(['status' => 'ACTIVE']);
        $schoolClass = SchoolClass::factory()->create([
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'class_name' => 'XI PPLG Plotting',
            'status' => 'ACTIVE',
        ]);

        $wali = Person::factory()->state(['person_type' => 'TEACHER', 'full_name' => 'Wali Uji'])->create();
        $bk = Person::factory()->state(['person_type' => 'TEACHER', 'full_name' => 'Konselor Uji'])->create();

        $createRes = $this->postJson(route('civitas.guru.wali-bk.store'), [
            'class_id' => $schoolClass->id,
            'academic_year_id' => $year->id,
            'homeroom_person_id' => $wali->id,
            'counselor_person_id' => $bk->id,
            'sk_number' => 'SK/WK/2026/099',
            'start_date' => '2026-07-13',
            'notes' => 'SK penetapan semester ganjil.',
        ])->assertCreated()
            ->assertJsonPath('data.homeroom_name', 'Wali Uji')
            ->assertJsonPath('data.counselor_name', 'Konselor Uji');

        $plottingId = $createRes->json('data.id');
        $this->assertDatabaseHas('classes', [
            'id' => $schoolClass->id,
            'homeroom_teacher_name' => 'Wali Uji',
        ]);

        $this->getJson(route('civitas.guru.wali-bk.show', $plottingId))
            ->assertOk()
            ->assertJsonPath('data.notes', 'SK penetapan semester ganjil.');

        $this->deleteJson(route('civitas.guru.wali-bk.destroy', $plottingId))->assertOk();
        $this->assertDatabaseMissing('homeroom_assignments', ['id' => $plottingId]);
    }
}
