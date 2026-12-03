<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\AttendanceRule;
use App\Models\Person;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProfileAndAttendanceCronTest extends TestCase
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

    public function test_logged_in_user_can_view_and_update_profile_and_password(): void
    {
        Storage::fake('public');
        $user = User::factory()->create([
            'name' => 'Operator Uji',
            'email' => 'operator.uji@smkpro.sch.id',
            'password' => Hash::make('oldpassword123'),
        ]);

        $this->actingAs($user)
            ->get('/profil')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Profil/Index')
                ->where('profile.email', 'operator.uji@smkpro.sch.id'),
            );

        $avatar = UploadedFile::fake()->createWithContent('avatar.png', 'fake-png-content');

        $updateRes = $this->actingAs($user)
            ->post('/profil', [
                'name' => 'Operator Utama',
                'email' => 'operator.uji@smkpro.sch.id',
                'phone' => '081234567890',
                'bio' => 'Admin sistem presensi.',
                'avatar' => $avatar,
            ], ['Accept' => 'application/json']);

        $updateRes->assertOk()
            ->assertJsonPath('data.name', 'Operator Utama')
            ->assertJsonPath('data.phone', '081234567890');
        $this->assertNotEmpty($updateRes->json('data.avatar_url'));

        $this->actingAs($user)
            ->post('/profil', [
                'name' => 'Operator Utama',
                'email' => 'operator.uji@smkpro.sch.id',
                'remove_avatar' => 1,
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.avatar_url', null);

        $this->actingAs($user)
            ->putJson('/profil/password', [
                'current_password' => 'oldpassword123',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ])
            ->assertOk();

        $this->assertTrue(Hash::check('newpassword123', $user->fresh()->password));
    }

    public function test_attendance_rule_cronjob_configuration_and_execution(): void
    {
        $admin = User::factory()->create();
        AcademicYear::query()->firstOrCreate(
            ['is_active' => true],
            ['name' => '2026/2027', 'start_date' => '2026-07-13', 'end_date' => '2027-06-19', 'is_active' => true, 'status' => 'ACTIVE'],
        );

        Person::factory()->create([
            'person_type' => 'STUDENT',
            'status' => 'ACTIVE',
            'guardian_phone' => '081299887766',
        ]);

        $createRes = $this->actingAs($admin)->postJson('/presensi/jadwal', [
            'rule_code' => 'CRON-TEST-STUDENT',
            'person_type' => 'STUDENT',
            'min_check_in' => '06:30',
            'on_time_end' => '07:00',
            'max_check_in' => '07:30',
            'min_check_out' => '15:00',
            'max_check_out' => '17:30',
            'night_curfew' => '21:00',
            'debounce_seconds' => 15,
            'status' => 'ACTIVE',
            'auto_alpha_enabled' => true,
            'auto_alpha_cron' => '45 7 * * 1-6',
            'curfew_check_enabled' => true,
            'curfew_cron' => '15 21 * * *',
            'notify_guardian_on_alpha' => true,
        ]);

        $createRes->assertCreated()
            ->assertJsonPath('data.auto_alpha_enabled', true)
            ->assertJsonPath('data.auto_alpha_cron', '45 7 * * 1-6')
            ->assertJsonPath('data.curfew_check_enabled', true);

        $ruleId = $createRes->json('data.id');

        $runRes = $this->actingAs($admin)
            ->postJson("/presensi/jadwal/{$ruleId}/run-cron", ['force' => true])
            ->assertOk();

        $this->assertGreaterThanOrEqual(1, $runRes->json('result.processed_rules'));

        $rule = AttendanceRule::query()->findOrFail($ruleId);
        $this->assertNotNull($rule->last_cron_run_at);
        $this->assertNotEmpty($rule->last_cron_summary);

        $this->artisan('presensi:run-cron', ['--rule' => 'CRON-TEST-STUDENT', '--force' => true])
            ->assertExitCode(0);
    }
}
