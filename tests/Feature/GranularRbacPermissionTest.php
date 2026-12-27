<?php

namespace Tests\Feature;

use App\Models\AcademicCalendarEvent;
use App\Models\AcademicYear;
use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\User;
use App\Services\RbacService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class GranularRbacPermissionTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();

        if (config('database.default') === 'sqlite') {
            $this->artisan('migrate');
        }
    }

    public function test_teacher_with_calendar_view_only_cannot_create_update_or_delete_calendar_events(): void
    {
        $teacher = User::factory()->create(['email' => 'guru.kalender@smk.test']);
        $admin = User::factory()->create(['email' => 'admin.kalender@smk.test']);

        $teacherRole = RbacRole::query()->create([
            'role_code' => 'GURU_KALENDER_VIEW',
            'role_name' => 'Guru (Lihat Kalender)',
            'scope_label' => 'Terbatas',
            'permissions_json' => ['dashboard.view', 'akademik.kalender.view'],
        ]);

        $adminRole = RbacRole::query()->create([
            'role_code' => 'SUPER_ADMIN',
            'role_name' => 'Super Admin',
            'scope_label' => 'Semua Unit',
            'permissions_json' => ['*'],
        ]);

        RbacUserRole::query()->create([
            'user_id' => $teacher->id,
            'rbac_role_id' => $teacherRole->id,
            'unit_scope' => 'Putra',
            'status' => 'ACTIVE',
        ]);

        RbacUserRole::query()->create([
            'user_id' => $admin->id,
            'rbac_role_id' => $adminRole->id,
            'unit_scope' => 'Semua Unit',
            'status' => 'ACTIVE',
        ]);

        $year = AcademicYear::query()->firstOrCreate(
            ['is_active' => true],
            [
                'uuid' => (string) Str::uuid(),
                'name' => '2026/2027',
                'start_date' => '2026-07-13',
                'end_date' => '2027-06-19',
                'is_active' => true,
                'status' => 'ACTIVE',
            ],
        );

        $event = AcademicCalendarEvent::query()->create([
            'event_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'title' => 'Ujian Akhir Semester',
            'event_type' => 'EXAM',
            'scope_type' => 'ALL',
            'start_date' => '2026-12-21',
            'end_date' => '2026-12-24',
            'is_holiday' => false,
            'is_auto_attendance' => false,
        ]);

        // Guru bisa melihat daftar kalender
        $this->actingAs($teacher)
            ->getJson('/akademik/kalender/records')
            ->assertOk();

        // Guru ditolak saat mencoba tambah, edit, atau hapus agenda
        $this->actingAs($teacher)
            ->postJson('/akademik/kalender', [
                'title' => 'Agenda Ilegal Guru',
                'event_type' => 'EVENT',
                'scope_type' => 'ALL',
                'start_date' => '2026-12-25',
                'end_date' => '2026-12-25',
                'affects_attendance' => false,
                'attendance_impact_label' => 'KBM Normal',
            ])
            ->assertForbidden();

        $this->actingAs($teacher)
            ->putJson("/akademik/kalender/{$event->id}", [
                'title' => 'Edit Ilegal',
                'event_type' => 'EXAM',
                'scope_type' => 'ALL',
                'start_date' => '2026-12-21',
                'end_date' => '2026-12-24',
                'affects_attendance' => false,
                'attendance_impact_label' => 'KBM Normal',
            ])
            ->assertForbidden();

        $this->actingAs($teacher)
            ->deleteJson("/akademik/kalender/{$event->id}")
            ->assertForbidden();

        // Admin tetap bisa membuat dan menghapus agenda
        $createRes = $this->actingAs($admin)
            ->postJson('/akademik/kalender', [
                'title' => 'Rapat Kurikulum',
                'event_type' => 'EVENT',
                'scope_type' => 'ALL',
                'start_date' => '2026-12-26',
                'end_date' => '2026-12-26',
                'affects_attendance' => false,
                'attendance_impact_label' => 'KBM Normal',
            ])
            ->assertCreated();

        $createdId = $createRes->json('data.id');
        $this->actingAs($admin)
            ->deleteJson("/akademik/kalender/{$createdId}")
            ->assertOk();
    }

    public function test_legacy_manage_permission_remains_compatible_and_catalog_has_grouped_menus(): void
    {
        $catalog = RbacService::getPermissionCatalog();
        $this->assertNotEmpty($catalog);
        $this->assertArrayHasKey('menus', $catalog[0]);
        $this->assertArrayHasKey('features', $catalog[0]['menus'][0]);
        $this->assertArrayHasKey('permissions', $catalog[0]);

        $operator = User::factory()->create(['email' => 'operator.legacy@smk.test']);
        $legacyRole = RbacRole::query()->create([
            'role_code' => 'LEGACY_OPERATOR',
            'role_name' => 'Operator Legacy',
            'scope_label' => 'Semua Unit',
            'permissions_json' => ['akademik.kalender.manage'],
        ]);

        RbacUserRole::query()->create([
            'user_id' => $operator->id,
            'rbac_role_id' => $legacyRole->id,
            'unit_scope' => 'Semua Unit',
            'status' => 'ACTIVE',
        ]);

        $this->actingAs($operator)
            ->postJson('/akademik/kalender', [
                'title' => 'Agenda Legacy Operator',
                'event_type' => 'EVENT',
                'scope_type' => 'ALL',
                'start_date' => '2026-12-28',
                'end_date' => '2026-12-28',
                'affects_attendance' => false,
                'attendance_impact_label' => 'KBM Normal',
            ])
            ->assertCreated();
    }
}
