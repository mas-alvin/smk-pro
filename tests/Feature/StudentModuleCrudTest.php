<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\AttendanceDevice;
use App\Models\ClassPromotion;
use App\Models\ClassStudent;
use App\Models\GraduationBatch;
use App\Models\GraduationBatchStudent;
use App\Models\Major;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\SchoolClass;
use App\Models\StudentMutation;
use App\Models\StudentMutationStatus;
use App\Models\StudentProfile;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StudentModuleCrudTest extends TestCase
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

    private function resetStudentTables(): void
    {
        StudentMutationStatus::query()->delete();
        StudentMutation::query()->delete();
        DB::table('person_credential_devices')->delete();
        PersonCredential::query()->delete();
        StudentProfile::query()->delete();
        GraduationBatchStudent::query()->delete();
        GraduationBatch::query()->delete();
        ClassPromotion::query()->delete();
        ClassStudent::query()->delete();
        Person::query()->where('person_type', 'STUDENT')->delete();
    }

    public function test_siswa_pages_render_inertia_components(): void
    {
        $this->get(route('civitas.siswa.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Civitas/Siswa/Index'));

        $this->get(route('civitas.siswa.rfid'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Civitas/Siswa/Rfid'));

        $this->get(route('civitas.siswa.mutasi'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Civitas/Siswa/Mutasi'));
    }

    public function test_siswa_records_paginate_with_minimal_projection_and_crud_works(): void
    {
        $this->resetStudentTables();

        $year = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::factory()->create(['is_active' => true, 'status' => 'ACTIVE']);
        $major = Major::query()->first() ?? Major::factory()->create(['status' => 'ACTIVE']);
        $schoolClass = SchoolClass::factory()->create([
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'class_name' => 'X PPLG Uji',
            'status' => 'ACTIVE',
        ]);

        foreach (range(1, 7) as $idx) {
            $student = Person::factory()->create([
                'full_name' => "Siswa Uji {$idx}",
                'identity_number' => '00998877'.$idx,
                'guardian_phone' => '0812345600'.$idx,
                'notes' => 'Rahasia profil tidak boleh di list',
            ]);
            StudentProfile::query()->create([
                'person_id' => $student->id,
                'address' => 'Jl. Pegantenan No '.$idx,
                'sso_account' => "siswa{$idx}@almujtama.sch.id",
            ]);
            ClassStudent::query()->create([
                'academic_year_id' => $year->id,
                'class_id' => $schoolClass->id,
                'person_id' => $student->id,
                'start_date' => '2026-07-13',
                'enrollment_status' => 'ACTIVE',
            ]);
        }

        $res = $this->getJson(route('civitas.siswa.records', ['page' => 1, 'per_page' => 10]));
        $res->assertOk()
            ->assertJsonPath('meta.total', 7)
            ->assertJsonCount(7, 'data')
            ->assertJsonPath('meta.selected_columns', Person::STUDENT_LIST_COLUMNS);

        $firstRow = $res->json('data.0');
        $this->assertArrayHasKey('full_name', $firstRow);
        $this->assertArrayHasKey('class_name', $firstRow);
        $this->assertArrayNotHasKey('notes', $firstRow);
        $this->assertArrayNotHasKey('guardian_phone', $firstRow);
        $this->assertArrayNotHasKey('address', $firstRow);

        // Create
        $createRes = $this->postJson(route('civitas.siswa.store'), [
            'full_name' => 'Siswa Baru Terintegrasi',
            'identity_number' => '0088112299',
            'gender' => 'L',
            'unit_placement' => 'Putra',
            'class_id' => $schoolClass->id,
            'status' => 'ACTIVE',
            'rfid_uid' => 'AA:BB:CC:11',
            'birth_place' => 'Pamekasan',
            'guardian_name' => 'H. Mansyur',
        ])->assertCreated();

        $newId = $createRes->json('data.id');
        $this->assertDatabaseHas('people', ['id' => $newId, 'identity_number' => '0088112299']);
        $this->assertDatabaseHas('person_credentials', ['person_id' => $newId, 'credential_value' => 'AA:BB:CC:11']);

        // Lazy Detail Delta Fetch (without include_base)
        $detailRes = $this->getJson(route('civitas.siswa.detail', ['student' => $newId]))
            ->assertOk()
            ->assertJsonPath('data.birth_place', 'Pamekasan')
            ->assertJsonPath('data.guardian_name', 'H. Mansyur');
        $this->assertArrayNotHasKey('full_name', $detailRes->json('data'));

        // Update
        $this->putJson(route('civitas.siswa.update', $newId), [
            'full_name' => 'Siswa Baru Diperbarui',
            'identity_number' => '0088112299',
            'gender' => 'L',
            'unit_placement' => 'Putra',
            'class_id' => $schoolClass->id,
            'status' => 'ACTIVE',
            'birth_place' => 'Surabaya',
        ])->assertOk()
            ->assertJsonPath('data.full_name', 'Siswa Baru Diperbarui');

        // Delete
        $this->deleteJson(route('civitas.siswa.destroy', $newId))->assertOk();
        $this->assertDatabaseMissing('people', ['id' => $newId]);
    }

    public function test_rfid_credentials_crud_and_block_toggle(): void
    {
        $this->resetStudentTables();

        $student = Person::factory()->create(['full_name' => 'Pemilik Kartu', 'status' => 'ACTIVE']);
        $device = AttendanceDevice::query()->first();

        $createRes = $this->postJson(route('civitas.siswa.rfid.store'), [
            'credential_value' => 'DE:AD:BE:01',
            'person_id' => $student->id,
            'device_ids' => $device ? [$device->id] : [],
        ])->assertCreated()
            ->assertJsonPath('data.status', 'ACTIVE');

        $cardId = $createRes->json('data.id');

        $listRes = $this->getJson(route('civitas.siswa.rfid.records', ['page' => 1, 'per_page' => 10]))
            ->assertOk()
            ->assertJsonCount(1, 'data');
        $this->assertArrayNotHasKey('block_reason', $listRes->json('data.0'));

        // Toggle Block
        $this->patchJson(route('civitas.siswa.rfid.toggle-block', $cardId), [
            'block_reason' => 'Kartu hilang di halaman.',
        ])->assertOk()
            ->assertJsonPath('data.status', 'BLOCKED');

        // Lazy Detail Fetch
        $this->getJson(route('civitas.siswa.rfid.show', $cardId))
            ->assertOk()
            ->assertJsonPath('data.block_reason', 'Kartu hilang di halaman.');

        // Unlink
        $this->patchJson(route('civitas.siswa.rfid.unlink', $cardId))
            ->assertOk()
            ->assertJsonPath('data.status', 'UNLINKED');
    }

    public function test_student_mutation_creates_timeline_status_and_updates_enrollment(): void
    {
        $this->resetStudentTables();

        $year = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::factory()->create(['is_active' => true, 'status' => 'ACTIVE']);
        $major = Major::query()->first() ?? Major::factory()->create(['status' => 'ACTIVE']);
        $targetClass = SchoolClass::factory()->create([
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'class_name' => 'XI PPLG Mutasi',
            'campus_unit' => 'Putra',
            'status' => 'ACTIVE',
        ]);

        $res = $this->postJson(route('civitas.siswa.mutasi.store'), [
            'mutation_type' => 'MUTATION_IN',
            'full_name' => 'Santri Pindahan Baru',
            'identity_number' => '0091230011',
            'unit_placement' => 'Putra',
            'target_class_id' => $targetClass->id,
            'external_school_name' => 'SMK Telkom Malang',
            'certificate_number' => 'SK-01/MUT/2026',
            'effective_date' => '2026-12-03',
            'verification_status' => 'VERIFIED',
            'reason' => 'Kepindahan domisili orang tua.',
        ])->assertCreated()
            ->assertJsonPath('data.full_name', 'Santri Pindahan Baru')
            ->assertJsonPath('data.target_class_name', 'XI PPLG Mutasi');

        $mutationId = $res->json('data.id');

        $listRes = $this->getJson(route('civitas.siswa.mutasi.records', ['page' => 1, 'per_page' => 10]))
            ->assertOk()
            ->assertJsonCount(1, 'data');
        $this->assertArrayNotHasKey('reason', $listRes->json('data.0'));

        $this->getJson(route('civitas.siswa.mutasi.show', $mutationId))
            ->assertOk()
            ->assertJsonPath('data.reason', 'Kepindahan domisili orang tua.')
            ->assertJsonCount(1, 'data.statuses');
    }

    public function test_siswa_pagination_bounds_10_to_200_and_status_filter_work(): void
    {
        $this->resetStudentTables();

        Person::factory()->count(8)->create(['person_type' => 'STUDENT', 'status' => 'ACTIVE', 'unit_placement' => 'Putra']);
        Person::factory()->count(5)->create(['person_type' => 'STUDENT', 'status' => 'GRADUATED', 'unit_placement' => 'Putri']);

        // Below minimum (5) clamps up to 10
        $this->getJson(route('civitas.siswa.records', ['per_page' => 5]))
            ->assertOk()
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 13)
            ->assertJsonCount(10, 'data');

        // Exact 200 accepted
        $this->getJson(route('civitas.siswa.records', ['per_page' => 200]))
            ->assertOk()
            ->assertJsonPath('meta.per_page', 200)
            ->assertJsonCount(13, 'data');

        // Above maximum (500) clamps down to 200
        $this->getJson(route('civitas.siswa.records', ['per_page' => 500]))
            ->assertOk()
            ->assertJsonPath('meta.per_page', 200);

        // Status filters
        $this->getJson(route('civitas.siswa.records', ['status' => 'ACTIVE', 'per_page' => 10]))
            ->assertOk()
            ->assertJsonPath('meta.total', 8)
            ->assertJsonCount(8, 'data');

        $this->getJson(route('civitas.siswa.records', ['status' => 'GRADUATED', 'per_page' => 10]))
            ->assertOk()
            ->assertJsonPath('meta.total', 5)
            ->assertJsonCount(5, 'data');
    }
}
