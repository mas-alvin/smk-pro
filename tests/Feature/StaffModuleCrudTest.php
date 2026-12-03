<?php

namespace Tests\Feature;

use App\Models\Person;
use App\Models\StaffProfile;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StaffModuleCrudTest extends TestCase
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

    public function test_staf_page_renders_inertia_component(): void
    {
        $this->get(route('civitas.staf.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Civitas/Staf/Index'));
    }

    public function test_staf_records_paginate_with_minimal_projection_and_crud_works(): void
    {
        StaffProfile::query()->delete();
        Person::query()->where('person_type', 'STAFF')->delete();

        foreach (range(1, 7) as $idx) {
            $staff = Person::factory()->state([
                'person_type' => 'STAFF',
                'full_name' => "Staf Uji {$idx}",
                'identity_number' => 'STF-TEST-00'.$idx,
                'notes' => 'Catatan rahasia staf tidak boleh ikut di list',
            ])->create();

            StaffProfile::query()->create([
                'person_id' => $staff->id,
                'position_title' => 'Operator Uji '.$idx,
                'work_unit' => 'Tata Usaha',
                'sso_role' => 'Admin Surat',
                'campus_location' => 'Kantor Pusat SMK',
                'duty_status' => 'Aktif',
                'phone' => '0812990011'.$idx,
            ]);
        }

        $res = $this->getJson(route('civitas.staf.records', ['page' => 1, 'per_page' => 10]));
        $res->assertOk()
            ->assertJsonPath('meta.total', 7)
            ->assertJsonCount(7, 'data')
            ->assertJsonPath('meta.selected_columns', Person::STAFF_LIST_COLUMNS);

        $firstRow = $res->json('data.0');
        $this->assertArrayHasKey('full_name', $firstRow);
        $this->assertArrayHasKey('position_title', $firstRow);
        $this->assertArrayNotHasKey('phone', $firstRow);
        $this->assertArrayNotHasKey('notes', $firstRow);

        // Create
        $createRes = $this->postJson(route('civitas.staf.store'), [
            'full_name' => 'Hendra Wijaya, S.E.',
            'position_title' => 'Bendahara Operasional',
            'work_unit' => 'Keuangan & TU',
            'sso_role' => 'Operator Keuangan',
            'campus_location' => 'Kantor Pusat SMK',
            'duty_status' => 'Aktif',
            'phone' => '081355667700',
            'rfid_uid' => 'ST-TEST-88',
            'notes' => 'Penanggung jawab laporan keuangan harian.',
        ])->assertCreated();

        $newId = $createRes->json('data.id');
        $this->assertDatabaseHas('people', ['id' => $newId, 'person_type' => 'STAFF']);

        // Lazy Detail Fetch
        $detailRes = $this->getJson(route('civitas.staf.show', $newId))
            ->assertOk()
            ->assertJsonPath('data.phone', '081355667700')
            ->assertJsonPath('data.notes', 'Penanggung jawab laporan keuangan harian.');
        $this->assertArrayNotHasKey('full_name', $detailRes->json('data'));

        // Update
        $this->putJson(route('civitas.staf.update', $newId), [
            'full_name' => 'Hendra Wijaya, S.E., M.M.',
            'position_title' => 'Koordinator Keuangan',
            'work_unit' => 'Keuangan & TU',
            'sso_role' => 'Operator Keuangan',
            'campus_location' => 'Unit SMK Putra & Putri',
            'duty_status' => 'Bertugas',
            'phone' => '081355667799',
        ])->assertOk()
            ->assertJsonPath('data.full_name', 'Hendra Wijaya, S.E., M.M.')
            ->assertJsonPath('data.duty_status', 'Bertugas');

        // Delete
        $this->deleteJson(route('civitas.staf.destroy', $newId))->assertOk();
        $this->assertDatabaseMissing('people', ['id' => $newId]);
    }
}
