<?php

namespace Tests\Feature;

use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SystemSettingsAndRbacCrudTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();

        if (config('database.default') === 'sqlite') {
            $this->artisan('migrate');
        }
    }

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

    public function test_lembaga_and_satelit_removed_and_branding_theme_maintenance_backup_work(): void
    {
        $admin = User::factory()->create();
        $regularUser = User::factory()->create();

        $superAdminRole = RbacRole::query()->firstOrCreate(
            ['role_code' => 'SUPER_ADMIN'],
            [
                'role_name' => 'Administrator Pusat',
                'scope_label' => 'Global Semua Unit',
                'permissions_json' => ['pengaturan.*'],
                'description' => 'Akses penuh sistem.',
            ],
        );

        RbacUserRole::query()->firstOrCreate(
            ['user_id' => $admin->id, 'rbac_role_id' => $superAdminRole->id],
            ['unit_scope' => 'Semua Unit', 'status' => 'ACTIVE'],
        );

        $this->actingAs($admin)->get('/pengaturan/lembaga')->assertNotFound();
        $this->actingAs($admin)->get('/pengaturan/satelit')->assertNotFound();

        $recordsRes = $this->actingAs($admin)
            ->getJson('/pengaturan/setting/records')
            ->assertOk()
            ->assertJsonStructure(['data', 'backup_history']);

        $keys = collect($recordsRes->json('data'))->pluck('setting_key')->all();
        $this->assertContains('app_name', $keys);
        $this->assertContains('app_subtitle', $keys);
        $this->assertContains('theme_mode', $keys);
        $this->assertContains('style_template', $keys);
        $this->assertContains('maintenance_mode', $keys);
        $this->assertContains('backup_drive_provider', $keys);
        $this->assertNotContains('academic_year_label', $keys);
        $this->assertNotContains('gate_open_time', $keys);

        $this->actingAs($admin)->putJson('/pengaturan/setting', [
            'settings' => [
                ['setting_key' => 'app_name', 'setting_value' => 'e-SMK MT Pro'],
                ['setting_key' => 'app_subtitle', 'setting_value' => 'Sistem Informasi Akademik Terpadu'],
                ['setting_key' => 'theme_mode', 'setting_value' => 'dark'],
                ['setting_key' => 'style_template', 'setting_value' => 'clean_neutral'],
                ['setting_key' => 'maintenance_mode', 'setting_value' => 'true'],
                ['setting_key' => 'maintenance_message', 'setting_value' => 'Sedang upgrade sistem.'],
            ],
        ])->assertOk();

        // Admin SUPER_ADMIN tetap bisa mengakses aplikasi dan menerima prop maintenance aktif
        $this->actingAs($admin)
            ->get('/admin/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page): Assert => $page
                ->where('institution.name', 'e-SMK MT Pro')
                ->where('institution.subtitle', 'Sistem Informasi Akademik Terpadu')
                ->where('ui.theme_default', 'dark')
                ->where('ui.style_template', 'clean_neutral')
                ->where('maintenance.active', true)
                ->where('maintenance.bypass', true)
            );

        // User non-admin tertahan halaman Maintenance (HTTP 503)
        $this->actingAs($regularUser)
            ->get('/admin/dashboard')
            ->assertStatus(503)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Maintenance')
                ->where('message', 'Sedang upgrade sistem.')
            );

        // User dengan role SSO smks.api.admin juga tetap bisa akses
        $this->actingAs($regularUser)
            ->withSession(['sso_roles' => [['name' => 'smks.api.admin']]])
            ->get('/admin/dashboard')
            ->assertOk();

        // Ekspor backup Drive menghasilkan file dan mencatat last_backup_at
        $backupRes = $this->actingAs($admin)
            ->postJson('/pengaturan/setting/backup-now')
            ->assertOk()
            ->assertJsonStructure(['message', 'data' => ['filename', 'size_bytes', 'created_at', 'download_url', 'history']]);

        $filename = $backupRes->json('data.filename');
        $this->assertNotEmpty($filename);

        $this->actingAs($admin)
            ->get('/pengaturan/setting/backup/download?file='.urlencode((string) $filename))
            ->assertOk();

        @unlink(storage_path('app/backups/'.basename((string) $filename)));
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

        $rbacRecords = $this->actingAs($admin)
            ->getJson('/pengaturan/rbac/records')
            ->assertOk()
            ->assertJsonStructure(['roles', 'assignments', 'user_options', 'permission_catalog', 'summary']);

        $catalogGroups = collect($rbacRecords->json('permission_catalog'))->pluck('group')->all();
        $this->assertSame([
            'Utama',
            'Civitas Sekolah',
            'Akademik & KBM',
            'Presensi & Kehadiran',
            'Kesiswaan & Disiplin',
            'Pengaturan Sistem',
        ], $catalogGroups);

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
