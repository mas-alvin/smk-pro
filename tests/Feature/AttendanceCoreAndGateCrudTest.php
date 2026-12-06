<?php

namespace Tests\Feature;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\AttendanceDevice;
use App\Models\AttendanceRule;
use App\Models\Major;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\SchoolClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AttendanceCoreAndGateCrudTest extends TestCase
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

    public function test_attendance_rules_crud(): void
    {
        $user = User::factory()->create();

        $createRes = $this->actingAs($user)->postJson('/presensi/jadwal', [
            'rule_code' => 'RULE-TEST-01',
            'person_type' => 'STUDENT',
            'min_check_in' => '06:30',
            'on_time_end' => '07:00',
            'max_check_in' => '07:30',
            'min_check_out' => '15:00',
            'max_check_out' => '17:30',
            'debounce_seconds' => 15,
            'status' => 'ACTIVE',
        ]);

        $createRes->assertCreated()->assertJsonPath('data.rule_code', 'RULE-TEST-01');
        $ruleId = $createRes->json('data.id');

        $this->actingAs($user)
            ->getJson('/presensi/jadwal/records?page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary']);

        $this->actingAs($user)
            ->putJson("/presensi/jadwal/{$ruleId}", [
                'rule_code' => 'RULE-TEST-01',
                'person_type' => 'STUDENT',
                'min_check_in' => '06:15',
                'on_time_end' => '07:00',
                'max_check_in' => '07:30',
                'min_check_out' => '15:00',
                'max_check_out' => '17:30',
                'debounce_seconds' => 20,
                'status' => 'ACTIVE',
            ])
            ->assertOk()
            ->assertJsonPath('data.debounce_seconds', 20);

        $this->actingAs($user)
            ->deleteJson("/presensi/jadwal/{$ruleId}")
            ->assertOk()
            ->assertJsonPath('deleted_id', $ruleId);

        $this->assertDatabaseMissing('attendance_rules', ['id' => $ruleId]);
    }

    public function test_automatic_attendance_rules_crud_and_lazy_detail(): void
    {
        $user = User::factory()->create();
        $person = Person::factory()->create(['person_type' => 'STUDENT', 'status' => 'ACTIVE']);

        $createRes = $this->actingAs($user)->postJson('/presensi/otomatis', [
            'activity' => 'Piket Kebersihan Uji',
            'days_json' => ['Senin', 'Rabu'],
            'is_forever' => true,
            'status_effect' => 'AUTO',
            'person_ids' => [$person->id],
            'notes' => 'Catatan piket uji.',
        ]);

        $createRes->assertCreated()->assertJsonPath('data.activity', 'Piket Kebersihan Uji');
        $autoId = $createRes->json('data.id');

        $this->actingAs($user)
            ->getJson('/presensi/otomatis/records?page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary', 'person_options']);

        $this->actingAs($user)
            ->getJson("/presensi/otomatis/{$autoId}")
            ->assertOk()
            ->assertJsonPath('data.notes', 'Catatan piket uji.');

        $this->actingAs($user)
            ->patchJson("/presensi/otomatis/{$autoId}/toggle")
            ->assertOk()
            ->assertJsonPath('data.active', false);

        $this->actingAs($user)
            ->deleteJson("/presensi/otomatis/{$autoId}")
            ->assertOk()
            ->assertJsonPath('deleted_id', $autoId);
    }

    public function test_gate_tap_creates_event_attendance_and_notification(): void
    {
        $user = User::factory()->create();
        $this->travelTo(Carbon::parse('2026-12-07 06:50:00'));

        $year = AcademicYear::query()->firstOrCreate(
            ['is_active' => true],
            ['name' => '2026/2027', 'is_active' => true],
        );

        $major = Major::query()->firstOrCreate(
            ['code' => 'PPLG-TEST'],
            ['name' => 'PPLG Test', 'campus_scope' => 'Putra & Putri', 'head_name' => 'Kepala Uji', 'status' => 'ACTIVE'],
        );
        $schoolClass = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'TEST-SENIN-01'],
            [
                'academic_year_id' => $year->id,
                'major_id' => $major->id,
                'class_name' => 'X Test Senin',
                'grade_level' => 10,
                'campus_unit' => 'Putra',
                'homeroom_teacher_name' => 'Wali Uji',
                'capacity' => 30,
                'status' => 'ACTIVE',
            ],
        );
        $subject = Subject::query()->firstOrCreate(
            ['subject_code' => 'TEST-SUBJ-01'],
            ['subject_name' => 'Mapel Uji', 'subject_type' => 'UMUM', 'weekly_hours' => 2, 'lead_teacher_name' => 'Guru Uji', 'status' => 'ACTIVE'],
        );
        AcademicSchedule::query()->firstOrCreate(
            [
                'academic_year_id' => $year->id,
                'class_id' => $schoolClass->id,
                'subject_id' => $subject->id,
                'day_name' => 'SENIN',
                'jp_slot' => 'JP1',
            ],
            [
                'teacher_name' => 'Guru Uji',
                'campus_unit' => 'Putra',
                'time_range' => '07:30 - 08:40',
                'jp_count' => 2,
                'category' => 'UMUM',
                'room_name' => 'R. Uji',
                'status' => 'ACTIVE',
            ],
        );

        AttendanceRule::query()->updateOrCreate(
            ['rule_code' => 'RULE-STUDENT-DEFAULT'],
            [
                'person_type' => 'STUDENT',
                'min_check_in' => '06:30:00',
                'on_time_end' => '07:00:00',
                'max_check_in' => '07:30:00',
                'min_check_out' => '15:00:00',
                'max_check_out' => '17:30:00',
                'debounce_seconds' => 15,
                'status' => 'ACTIVE',
            ],
        );

        $student = Person::factory()->create([
            'person_type' => 'STUDENT',
            'full_name' => 'Santri Uji Gate',
            'status' => 'ACTIVE',
            'guardian_phone' => '081234567899',
        ]);

        PersonCredential::query()->create([
            'person_id' => $student->id,
            'credential_type' => 'RFID',
            'credential_value' => 'RFID-TEST-888',
            'status' => 'ACTIVE',
            'is_active' => true,
        ]);

        $device = AttendanceDevice::query()->firstOrCreate(
            ['device_code' => 'GATE-TEST-01'],
            [
                'educational_unit_uuid' => $student->educational_unit_uuid,
                'device_name' => 'Gerbang Uji',
                'device_type' => 'RFID_GATE',
                'device_token_hash' => hash('sha256', 'GATE-TEST-01'),
                'location_description' => 'Putra',
                'status' => 'ACTIVE',
            ],
        );

        $tapRes = $this->actingAs($user)->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-TEST-888',
            'device_id' => $device->id,
            'event_type' => 'CHECK_IN',
            'source' => 'RFID',
        ]);

        $tapRes->assertCreated()->assertJsonPath('event.validation_status', 'VALID');

        $this->assertDatabaseHas('attendances', [
            'person_id' => $student->id,
            'attendance_date' => now()->toDateString(),
        ]);

        $this->assertDatabaseHas('notification_logs', [
            'person_id' => $student->id,
            'recipient_phone' => '081234567899',
        ]);

        $this->actingAs($user)
            ->getJson('/presensi/harian/records?person_type=STUDENT&page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary']);

        $this->actingAs($user)
            ->getJson('/presensi/notifikasi/records?page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary']);
    }
}
