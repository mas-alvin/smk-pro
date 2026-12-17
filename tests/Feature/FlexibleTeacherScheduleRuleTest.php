<?php

namespace Tests\Feature;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceDevice;
use App\Models\AttendanceRule;
use App\Models\Major;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\SchoolClass;
use App\Models\Semester;
use App\Models\Subject;
use App\Models\SystemSetting;
use App\Models\TeacherProfile;
use App\Models\User;
use App\Services\AttendanceRuleService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class FlexibleTeacherScheduleRuleTest extends TestCase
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

    public function test_flexible_teacher_rule_rejects_too_early_allows_tolerance_and_respects_last_class_checkout(): void
    {
        SystemSetting::query()->updateOrCreate(
            ['setting_key' => 'school_weekly_holiday'],
            [
                'setting_group' => 'PRESENSI',
                'label' => 'Hari Libur Mingguan Sekolah',
                'setting_value' => 'JUMAT',
                'value_type' => 'STRING',
            ],
        );

        $user = User::factory()->create();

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

        Semester::query()->firstOrCreate(
            ['academic_year_id' => $year->id, 'name' => 'GANJIL'],
            ['start_date' => '2026-07-13', 'end_date' => '2026-12-20', 'is_active' => true],
        );

        AttendanceRule::query()->updateOrCreate(
            ['rule_code' => 'RULE-TEACHER-DEFAULT'],
            [
                'person_type' => 'TEACHER',
                'schedule_mode' => 'SCHEDULE_BASED',
                'early_check_in_minutes' => 30,
                'late_tolerance_minutes' => 15,
                'max_late_minutes' => 60,
                'min_check_in' => '06:15:00',
                'on_time_end' => '07:00:00',
                'tolerance_end' => '07:15:00',
                'max_check_in' => '08:00:00',
                'min_check_out' => '15:00:00',
                'max_check_out' => '18:00:00',
                'debounce_seconds' => 15,
                'status' => 'ACTIVE',
                'auto_alpha_enabled' => true,
            ],
        );

        $major = Major::query()->firstOrCreate(
            ['code' => 'PPLG'],
            [
                'uuid' => (string) Str::uuid(),
                'name' => 'PPLG',
                'head_name' => 'Ketua Jurusan PPLG',
                'status' => 'ACTIVE',
            ],
        );
        $schoolClass = SchoolClass::query()->create([
            'class_uuid' => (string) Str::uuid(),
            'class_code' => 'X-PPLG-FLX',
            'class_name' => 'X PPLG Flex',
            'major_id' => $major->id,
            'academic_year_id' => $year->id,
            'grade_level' => 10,
            'campus_unit' => 'Putra',
            'homeroom_teacher_name' => 'Wali Kelas Flex',
            'status' => 'ACTIVE',
        ]);
        $subject = Subject::query()->firstOrCreate(
            ['subject_code' => 'PPLG-FLX-01'],
            [
                'subject_name' => 'Pemrograman Web Flex',
                'subject_type' => 'KEJURUAN',
                'weekly_hours' => 4,
                'lead_teacher_name' => 'Koordinator RPL',
            ],
        );
        $device = AttendanceDevice::query()->create([
            'educational_unit_uuid' => '11111111-1111-4111-8111-111111111101',
            'device_code' => 'GATE-FLX-01',
            'device_name' => 'Gate Flex Uji',
            'device_type' => 'RFID_GATE',
            'device_token_hash' => hash('sha256', 'GATE-FLX-01'),
            'location_description' => 'Kampus Putra',
            'status' => 'ACTIVE',
        ]);

        $createTeacher = function (string $name, string $uid): Person {
            $t = Person::factory()->create([
                'person_type' => 'TEACHER',
                'full_name' => $name,
                'unit_placement' => 'Putra',
                'status' => 'ACTIVE',
            ]);
            TeacherProfile::query()->create([
                'person_id' => $t->id,
                'teacher_category' => 'GURU_TETAP',
                'main_subject' => 'RPL',
                'role_title' => 'Guru Mapel',
            ]);
            PersonCredential::query()->create([
                'person_id' => $t->id,
                'credential_type' => 'RFID',
                'credential_value' => $uid,
                'status' => 'ACTIVE',
                'is_active' => true,
            ]);

            return $t;
        };

        $teacherA = $createTeacher('Guru Jam Ketiga A', 'RFID-FLX-A');
        $teacherB = $createTeacher('Guru Jam Ketiga B', 'RFID-FLX-B');
        $teacherNoSchedule = $createTeacher('Guru Libur Jadwal Senin', 'RFID-FLX-OFF');

        // Senin: Guru A mengajar 08:30 - 09:50 dan 10:10 - 11:15
        AcademicSchedule::query()->create([
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'class_id' => $schoolClass->id,
            'subject_id' => $subject->id,
            'teacher_name' => $teacherA->full_name,
            'campus_unit' => 'Putra',
            'day_name' => 'SENIN',
            'jp_slot' => 'JP3',
            'time_range' => '08:30 - 09:50',
            'jp_count' => 2,
            'category' => 'PRODUKTIF',
            'room_name' => 'Lab 1',
            'status' => 'ACTIVE',
        ]);
        AcademicSchedule::query()->create([
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'class_id' => $schoolClass->id,
            'subject_id' => $subject->id,
            'teacher_name' => $teacherA->full_name,
            'campus_unit' => 'Putra',
            'day_name' => 'SENIN',
            'jp_slot' => 'JP4',
            'time_range' => '10:10 - 11:15',
            'jp_count' => 2,
            'category' => 'PRODUKTIF',
            'room_name' => 'Lab 1',
            'status' => 'ACTIVE',
        ]);

        // Senin: Guru B mengajar 08:30 - 09:50 di slot lain (JP5 untuk uji di class sama)
        AcademicSchedule::query()->create([
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'class_id' => $schoolClass->id,
            'subject_id' => $subject->id,
            'teacher_name' => $teacherB->full_name,
            'campus_unit' => 'Putra',
            'day_name' => 'SENIN',
            'jp_slot' => 'JP5',
            'time_range' => '08:30 - 09:50',
            'jp_count' => 2,
            'category' => 'PRODUKTIF',
            'room_name' => 'Lab 2',
            'status' => 'ACTIVE',
        ]);

        // 1) Guru A datang 07:00 (lebih awal > 30 menit sebelum 08:30) -> DITOLAK
        $this->travelTo(Carbon::parse('2026-12-07 07:00:00'));
        $this->actingAs($user)->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-FLX-A',
            'device_id' => $device->id,
            'event_type' => 'CHECK_IN',
        ])->assertStatus(422);

        // 2) Guru A tap 08:15 (dalam jendela awal 08:00..08:45) -> PRESENT (Tepat Waktu)
        $this->travelTo(Carbon::parse('2026-12-07 08:15:00'));
        $this->actingAs($user)->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-FLX-A',
            'device_id' => $device->id,
            'event_type' => 'CHECK_IN',
        ])->assertCreated()
            ->assertJsonPath('attendance.attendance_status', 'PRESENT');

        // 3) Guru B tap 08:40 (masih dalam toleransi 15 menit setelah 08:30) -> PRESENT
        $this->travelTo(Carbon::parse('2026-12-07 08:40:00'));
        $this->actingAs($user)->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-FLX-B',
            'device_id' => $device->id,
            'event_type' => 'CHECK_IN',
        ])->assertCreated()
            ->assertJsonPath('attendance.attendance_status', 'PRESENT');

        // 4) Guru A check-out 10:30 (sebelum kelas terakhir selesai 11:15) -> DITOLAK
        $this->travelTo(Carbon::parse('2026-12-07 10:30:00'));
        $this->actingAs($user)->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-FLX-A',
            'device_id' => $device->id,
            'event_type' => 'CHECK_OUT',
        ])->assertStatus(422);

        // 5) Guru A check-out 11:20 (setelah kelas terakhir 11:15) -> VALID
        $this->travelTo(Carbon::parse('2026-12-07 11:20:00'));
        $this->actingAs($user)->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-FLX-A',
            'device_id' => $device->id,
            'event_type' => 'CHECK_OUT',
        ])->assertCreated()
            ->assertJsonPath('event.validation_status', 'VALID');

        // 6) Guru tanpa jadwal mengajar hari Senin tidak ditandai ALPA oleh cronjob
        app(AttendanceRuleService::class)->runCronJobs(null, true);
        $this->assertFalse(
            Attendance::query()
                ->where('person_id', $teacherNoSchedule->id)
                ->whereDate('attendance_date', '2026-12-07')
                ->where('attendance_status', 'ABSENT')
                ->exists(),
        );
    }
}
