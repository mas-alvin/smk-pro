<?php

namespace Tests\Feature;

use App\Models\AttendancePermission;
use App\Models\AttendancePermissionPerson;
use App\Models\AttendancePermissionStatus;
use App\Models\PermissionType;
use App\Models\Person;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PermissionModuleCrudTest extends TestCase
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

    public function test_perizinan_pages_render_inertia_components(): void
    {
        $this->get(route('kesiswaan.perizinan'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Kesiswaan/Perizinan'));

        $this->get(route('kesiswaan.perizinan.jenis'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Kesiswaan/PerizinanJenis'));
    }

    public function test_permission_types_crud_and_lazy_description_work(): void
    {
        AttendancePermissionStatus::query()->delete();
        AttendancePermissionPerson::query()->delete();
        AttendancePermission::query()->delete();
        PermissionType::query()->delete();

        $type = PermissionType::factory()->create([
            'code' => 'PKL_INDUSTRI',
            'name' => 'Izin Kunjungan Industri',
            'description' => 'Deskripsi panjang tidak boleh ada di list.',
        ]);

        PermissionType::factory()->count(6)->create();

        $listRes = $this->getJson(route('kesiswaan.perizinan.jenis.records', ['page' => 1, 'per_page' => 10]));
        $listRes->assertOk()
            ->assertJsonPath('meta.total', 7)
            ->assertJsonCount(7, 'data')
            ->assertJsonPath('meta.selected_columns', PermissionType::LIST_COLUMNS);
        $this->assertArrayNotHasKey('description', $listRes->json('data.0'));

        $this->getJson(route('kesiswaan.perizinan.jenis.show', $type->id))
            ->assertOk()
            ->assertJsonPath('data.description', 'Deskripsi panjang tidak boleh ada di list.');

        $createRes = $this->postJson(route('kesiswaan.perizinan.jenis.store'), [
            'code' => 'BIMBINGAN_TA',
            'name' => 'Bimbingan Tugas Akhir',
            'attendance_impact' => 'Dispensasi Kelas (EXCUSED)',
            'requires_attachment' => false,
            'free_gate' => true,
            'description' => 'Dispensasi resmi lab.',
        ])->assertCreated();

        $newId = $createRes->json('data.id');
        $this->patchJson(route('kesiswaan.perizinan.jenis.toggle', $newId))
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->deleteJson(route('kesiswaan.perizinan.jenis.destroy', $newId))->assertOk();
        $this->assertDatabaseMissing('permission_types', ['id' => $newId]);
    }

    public function test_multi_person_permission_create_lazy_detail_and_approval_timeline(): void
    {
        AttendancePermissionStatus::query()->delete();
        AttendancePermissionPerson::query()->delete();
        AttendancePermission::query()->delete();

        $type = PermissionType::query()->first() ?? PermissionType::factory()->create();
        $studentA = Person::factory()->create(['full_name' => 'Peserta Izin A', 'status' => 'ACTIVE']);
        $studentB = Person::factory()->create(['full_name' => 'Peserta Izin B', 'status' => 'ACTIVE']);

        $createRes = $this->postJson(route('kesiswaan.perizinan.store'), [
            'permission_type_id' => $type->id,
            'person_ids' => [$studentA->id, $studentB->id],
            'title' => 'Delegasi Lomba Web',
            'start_at' => '2026-12-03 07:30:00',
            'end_at' => '2026-12-03 15:30:00',
            'scope_type' => 'FULL_DAY',
            'free_gate' => true,
            'reason' => 'Mengikuti lomba tingkat provinsi.',
        ])->assertCreated()
            ->assertJsonPath('data.persons_count', 2)
            ->assertJsonPath('data.status', 'SUBMITTED');

        $permissionId = $createRes->json('data.id');

        $listRes = $this->getJson(route('kesiswaan.perizinan.records', ['page' => 1, 'per_page' => 10]))
            ->assertOk()
            ->assertJsonCount(1, 'data');
        $this->assertArrayNotHasKey('reason', $listRes->json('data.0'));

        // Decide APPROVE -> appends second status row in timeline
        $this->patchJson(route('kesiswaan.perizinan.decide', $permissionId), [
            'status' => 'APPROVED',
            'free_gate' => true,
            'notes' => 'Disetujui Waka Kesiswaan.',
        ])->assertOk()
            ->assertJsonPath('data.status', 'APPROVED');

        $this->getJson(route('kesiswaan.perizinan.show', $permissionId))
            ->assertOk()
            ->assertJsonPath('data.reason', 'Mengikuti lomba tingkat provinsi.')
            ->assertJsonCount(2, 'data.persons')
            ->assertJsonCount(2, 'data.statuses');
    }
}
