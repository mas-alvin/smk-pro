<?php

namespace Tests\Feature;

use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SystemSettingsAndRbacCrudTest extends TestCase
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

    public function test_institution_units_and_satellite_apps_crud(): void
    {
        $user = User::factory()->create();

        $createUnit = $this->actingAs($user)->postJson('/pengaturan/lembaga', [
            'code' => 'UNIT-TEST-01',
            'kind' => 'CAMPUS',
            'name' => 'Kampus Uji Terpadu',
            'leader' => 'Ustadz Uji',
            'address' => 'Jl. Uji No. 1',
            'students_count' => 120,
        ]);

        $createUnit->assertCreated()->assertJsonPath('data.code', 'UNIT-TEST-01');
        $unitId = $createUnit->json('data.id');

        $this->actingAs($user)
            ->getJson('/pengaturan/lembaga/records')
            ->assertOk()
            ->assertJsonStructure(['campuses', 'units']);

        $this->actingAs($user)
            ->deleteJson("/pengaturan/lembaga/{$unitId}")
            ->assertOk()
            ->assertJsonPath('deleted_id', $unitId);

        $createSat = $this->actingAs($user)->postJson('/pengaturan/satelit', [
            'code' => 'sat_test_app',
            'name' => 'Aplikasi Uji Satelit',
            'client_id' => 'client-test-2026',
            'redirect_uri' => 'https://test.almujtama.sch.id/callback',
            'scope' => 'read:people',
        ]);

        $createSat->assertCreated()->assertJsonPath('data.code', 'sat_test_app');
        $satId = $createSat->json('data.id');

        $this->actingAs($user)
            ->getJson('/pengaturan/satelit/records?page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta']);

        $this->actingAs($user)
            ->patchJson("/pengaturan/satelit/{$satId}/toggle")
            ->assertOk()
            ->assertJsonPath('data.status', 'INACTIVE');
    }

    public function test_rbac_roles_assignment_and_system_settings_update(): void
    {
        $admin = User::factory()->create();
        $targetUser = User::factory()->create();

        $createRole = $this->actingAs($admin)->postJson('/pengaturan/rbac/roles', [
            'role_code' => 'ROLE_TEST_01',
            'role_name' => 'Petugas Uji',
            'scope_label' => 'Unit Putra',
            'permissions_json' => ['presensi.monitoring', 'kesiswaan.perizinan'],
            'description' => 'Role khusus pengujian sistem.',
        ]);

        $createRole->assertCreated()->assertJsonPath('data.role_code', 'ROLE_TEST_01');
        $roleId = $createRole->json('data.id');

        $this->actingAs($admin)
            ->getJson("/pengaturan/rbac/roles/{$roleId}")
            ->assertOk()
            ->assertJsonPath('data.description', 'Role khusus pengujian sistem.');

        $this->actingAs($admin)
            ->putJson("/pengaturan/rbac/roles/{$roleId}", [
                'role_name' => 'Petugas Uji Diperbarui',
                'scope_label' => 'Semua Unit',
                'permissions_json' => ['dashboard.view', 'civitas.siswa.manage', 'presensi.monitoring.view'],
                'description' => 'Deskripsi diperbarui untuk pengujian.',
            ])
            ->assertOk()
            ->assertJsonPath('data.role_name', 'Petugas Uji Diperbarui')
            ->assertJsonCount(3, 'data.permissions_json');

        $assignRes = $this->actingAs($admin)->postJson('/pengaturan/rbac/assign', [
            'user_id' => $targetUser->id,
            'rbac_role_id' => $roleId,
            'unit_scope' => 'Unit Putra',
        ]);

        $assignRes->assertCreated()->assertJsonPath('data.unit_scope', 'Unit Putra');
        $assignmentId = $assignRes->json('data.id');

        $this->actingAs($admin)
            ->getJson('/pengaturan/rbac/records')
            ->assertOk()
            ->assertJsonStructure(['roles', 'assignments', 'user_options', 'permission_catalog', 'summary']);

        $this->actingAs($admin)
            ->deleteJson("/pengaturan/rbac/assign/{$assignmentId}")
            ->assertOk()
            ->assertJsonPath('deleted_id', $assignmentId);

        SystemSetting::query()->firstOrCreate(
            ['setting_key' => 'test_setting_key'],
            ['setting_group' => 'GENERAL', 'label' => 'Test Setting', 'setting_value' => 'old', 'value_type' => 'string'],
        );

        $this->actingAs($admin)
            ->putJson('/pengaturan/setting', [
                'settings' => [
                    ['setting_key' => 'test_setting_key', 'setting_value' => 'new_value'],
                ],
            ])
            ->assertOk();

        $this->assertDatabaseHas('system_settings', [
            'setting_key' => 'test_setting_key',
            'setting_value' => 'new_value',
        ]);
    }
}
