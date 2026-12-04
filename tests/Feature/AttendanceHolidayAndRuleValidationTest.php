<?php

namespace Tests\Feature;

use App\Models\AcademicCalendarEvent;
use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceDevice;
use App\Models\AttendancePermission;
use App\Models\AttendancePermissionPerson;
use App\Models\AttendanceRule;
use App\Models\ClassStudent;
use App\Models\Major;
use App\Models\PermissionType;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\SchoolClass;
use App\Models\Semester;
use App\Models\StudentProfile;
use App\Models\Subject;
use App\Models\SystemSetting;
use App\Models\TeacherProfile;
use App\Models\User;
use App\Services\AttendanceRuleService;
use Database\Seeders\CleanMasterSeeder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class AttendanceHolidayAndRuleValidationTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUpTraits(): array
    {
        if (! extension_loaded('pdo_sqlite')) {
            config([
                'database.default' => 'mysql',
                'database.connections.mysql.database' => 'belajar-laravel',
            ]);
        }

        return parent::setUpTraits();
    }

    /**
     * @return array{
     *     user: User,
     *     year: AcademicYear,
     *     majorPplg: Major,
     *     majorTbs: Major,
     *     classPplgX: SchoolClass,
     *     classTbsXI: SchoolClass,
     *     studentPplg: Person,
     *     studentTbs: Person,
     *     device: AttendanceDevice,
     *     schedulePplg: AcademicSchedule
     * }
     */
    private function seedScenarioContext(): array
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
                'auto_alpha_enabled' => true,
                'notify_guardian_on_alpha' => true,
            ],
        );

        $majorPplg = Major::query()->firstOrCreate(
            ['code' => 'UJI-PPLG'],
            ['name' => 'PPLG Uji', 'campus_scope' => 'Putra & Putri', 'head_name' => 'Kaprodi PPLG', 'status' => 'ACTIVE'],
        );

        $majorTbs = Major::query()->firstOrCreate(
            ['code' => 'UJI-TBS'],
            ['name' => 'TBS Uji', 'campus_scope' => 'Putri', 'head_name' => 'Kaprodi TBS', 'status' => 'ACTIVE'],
        );

        $classPplgX = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'UJI-PPLG-X'],
            [
                'academic_year_id' => $year->id,
                'major_id' => $majorPplg->id,
                'class_name' => 'X PPLG Uji',
                'grade_level' => 10,
                'campus_unit' => 'Putra',
                'homeroom_teacher_name' => 'Wali PPLG',
                'capacity' => 30,
                'status' => 'ACTIVE',
            ],
        );

        $classTbsXI = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'UJI-TBS-XI'],
            [
                'academic_year_id' => $year->id,
                'major_id' => $majorTbs->id,
                'class_name' => 'XI TBS Uji',
                'grade_level' => 11,
                'campus_unit' => 'Putri',
                'homeroom_teacher_name' => 'Wali TBS',
                'capacity' => 30,
                'status' => 'ACTIVE',
            ],
        );

        $subject = Subject::query()->firstOrCreate(
            ['subject_code' => 'UJI-MAPEL'],
            ['subject_name' => 'Mapel Uji', 'subject_type' => 'UMUM', 'weekly_hours' => 2, 'lead_teacher_name' => 'Guru Uji', 'status' => 'ACTIVE'],
        );

        // Hanya hari SENIN yang memiliki jadwal KBM; JUMAT tidak memiliki jadwal.
        $schedulePplg = AcademicSchedule::query()->firstOrCreate(
            [
                'academic_year_id' => $year->id,
                'class_id' => $classPplgX->id,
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
                'room_name' => 'R. PPLG X',
                'status' => 'ACTIVE',
            ],
        );

        AcademicSchedule::query()->firstOrCreate(
            [
                'academic_year_id' => $year->id,
                'class_id' => $classTbsXI->id,
                'subject_id' => $subject->id,
                'day_name' => 'SENIN',
                'jp_slot' => 'JP1',
            ],
            [
                'teacher_name' => 'Guru Uji 2',
                'campus_unit' => 'Putri',
                'time_range' => '07:30 - 08:40',
                'jp_count' => 2,
                'category' => 'UMUM',
                'room_name' => 'R. TBS XI',
                'status' => 'ACTIVE',
            ],
        );

        $studentPplg = Person::factory()->create([
            'person_type' => 'STUDENT',
            'full_name' => 'Siswa PPLG Uji',
            'unit_placement' => 'Putra',
            'status' => 'ACTIVE',
            'guardian_phone' => '081200001111',
        ]);
        ClassStudent::query()->create([
            'class_id' => $classPplgX->id,
            'person_id' => $studentPplg->id,
            'academic_year_id' => $year->id,
            'enrollment_status' => 'ACTIVE',
            'start_date' => '2026-07-13',
        ]);
        PersonCredential::query()->create([
            'person_id' => $studentPplg->id,
            'credential_type' => 'RFID',
            'credential_value' => 'RFID-UJI-PPLG-01',
            'status' => 'ACTIVE',
            'is_active' => true,
        ]);

        $studentTbs = Person::factory()->create([
            'person_type' => 'STUDENT',
            'full_name' => 'Siswi TBS Uji',
            'unit_placement' => 'Putri',
            'status' => 'ACTIVE',
            'guardian_phone' => '081200002222',
        ]);
        ClassStudent::query()->create([
            'class_id' => $classTbsXI->id,
            'person_id' => $studentTbs->id,
            'academic_year_id' => $year->id,
            'enrollment_status' => 'ACTIVE',
            'start_date' => '2026-07-13',
        ]);
        PersonCredential::query()->create([
            'person_id' => $studentTbs->id,
            'credential_type' => 'RFID',
            'credential_value' => 'RFID-UJI-TBS-01',
            'status' => 'ACTIVE',
            'is_active' => true,
        ]);

        $device = AttendanceDevice::query()->firstOrCreate(
            ['device_code' => 'GATE-UJI-01'],
            [
                'educational_unit_uuid' => $studentPplg->educational_unit_uuid,
                'device_name' => 'Gerbang Uji',
                'device_type' => 'RFID_GATE',
                'device_token_hash' => hash('sha256', 'GATE-UJI-01'),
                'location_description' => 'Putra',
                'status' => 'ACTIVE',
            ],
        );

        return compact(
            'user',
            'year',
            'majorPplg',
            'majorTbs',
            'classPplgX',
            'classTbsXI',
            'studentPplg',
            'studentTbs',
            'device',
            'schedulePplg',
        );
    }

    public function test_tap_on_friday_without_schedule_is_rejected(): void
    {
        $ctx = $this->seedScenarioContext();

        // Pastikan tidak ada jadwal hari JUMAT untuk kelas uji
        AcademicSchedule::query()->whereRaw('UPPER(day_name) = ?', ['JUMAT'])->delete();

        // Simulasikan Jumat, 2026-12-04 pukul 06:50 WIB
        $this->travelTo(Carbon::parse('2026-12-04 06:50:00'));

        $response = $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
            'source' => 'RFID',
        ]);

        $response->assertStatus(422);
        $this->assertStringContainsString('JUMAT', (string) $response->json('message'));

        $this->assertDatabaseHas('attendance_events', [
            'person_id' => $ctx['studentPplg']->id,
            'validation_status' => 'REJECTED',
        ]);
        $this->assertDatabaseMissing('attendances', [
            'person_id' => $ctx['studentPplg']->id,
            'attendance_date' => '2026-12-04',
        ]);
    }

    public function test_tap_on_academic_calendar_holiday_is_rejected_by_scope(): void
    {
        $ctx = $this->seedScenarioContext();

        // Senin, 2026-12-07 pukul 06:50 WIB (ada jadwal KBM Senin)
        $this->travelTo(Carbon::parse('2026-12-07 06:50:00'));

        // Libur khusus JURUSAN PPLG saja
        AcademicCalendarEvent::query()->create([
            'academic_year_id' => $ctx['year']->id,
            'title' => 'Libur Khusus Jurusan PPLG',
            'event_type' => 'HOLIDAY',
            'scope_type' => 'JURUSAN',
            'major_id' => $ctx['majorPplg']->id,
            'start_date' => '2026-12-07',
            'end_date' => '2026-12-07',
            'affects_attendance' => true,
            'attendance_impact_label' => 'Libur Jurusan',
        ]);

        // Siswa PPLG harus ditolak
        $pplgRes = $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
            'source' => 'RFID',
        ]);
        $pplgRes->assertStatus(422);
        $this->assertStringContainsString('Libur Khusus Jurusan PPLG', (string) $pplgRes->json('message'));

        // Siswi TBS (jurusan berbeda) harus tetap diterima
        $tbsRes = $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-TBS-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
            'source' => 'RFID',
        ]);
        $tbsRes->assertCreated()->assertJsonPath('event.validation_status', 'VALID');
    }

    public function test_tap_enforces_min_max_check_in_check_out_and_debounce(): void
    {
        $ctx = $this->seedScenarioContext();

        // 1. Terlalu pagi sebelum min_check_in (06:30:00) -> 06:00:00 ditolak
        $this->travelTo(Carbon::parse('2026-12-07 06:00:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ])->assertStatus(422);

        // 2. Lewat max_check_in (07:30:00) -> 07:45:00 ditolak
        $this->travelTo(Carbon::parse('2026-12-07 07:45:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ])->assertStatus(422);

        // 3. Valid check-in tepat waktu (06:50:00) -> diterima PRESENT
        $this->travelTo(Carbon::parse('2026-12-07 06:50:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ])->assertCreated()->assertJsonPath('event.validation_status', 'VALID');

        $this->assertDatabaseHas('attendances', [
            'person_id' => $ctx['studentPplg']->id,
            'attendance_date' => '2026-12-07',
            'attendance_status' => 'PRESENT',
        ]);

        // 4. Tap ulang dalam 5 detik (< debounce_seconds 15) -> ditolak
        $this->travelTo(Carbon::parse('2026-12-07 06:50:05'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ])->assertStatus(422);

        // 5. Check-out sebelum min_check_out (15:00:00) -> 14:00:00 ditolak
        $this->travelTo(Carbon::parse('2026-12-07 14:00:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_OUT',
        ])->assertStatus(422);

        // 6. Check-out lewat max_check_out (17:30:00) -> 18:00:00 ditolak
        $this->travelTo(Carbon::parse('2026-12-07 18:00:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_OUT',
        ])->assertStatus(422);

        // 7. Check-out valid di dalam jendela (15:30:00) -> diterima
        $this->travelTo(Carbon::parse('2026-12-07 15:30:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_OUT',
        ])->assertCreated()->assertJsonPath('event.validation_status', 'VALID');
    }

    public function test_manual_attendance_and_journal_and_cron_respect_holidays(): void
    {
        $ctx = $this->seedScenarioContext();
        AcademicSchedule::query()->whereRaw('UPPER(day_name) = ?', ['JUMAT'])->delete();

        // 1. Input manual di hari Jumat harus ditolak 422
        $this->actingAs($ctx['user'])->postJson('/presensi/harian', [
            'person_id' => $ctx['studentPplg']->id,
            'attendance_date' => '2026-12-04',
            'attendance_status' => 'PRESENT',
            'notes' => 'Coba input hari Jumat',
        ])->assertStatus(422);

        // 2. Cronjob auto-alpha di hari Jumat TIDAK boleh menandai siswa sebagai ABSENT
        $this->travelTo(Carbon::parse('2026-12-04 08:00:00'));
        app(AttendanceRuleService::class)->runCronJobs(null, true);

        $this->assertDatabaseMissing('attendances', [
            'person_id' => $ctx['studentPplg']->id,
            'attendance_date' => '2026-12-04',
            'attendance_status' => 'ABSENT',
        ]);

        // 3. Jurnal mapel pada tanggal libur kalender akademik harus ditolak 422
        AcademicCalendarEvent::query()->create([
            'academic_year_id' => $ctx['year']->id,
            'title' => 'Libur Nasional Simulasi',
            'event_type' => 'HOLIDAY',
            'scope_type' => 'ALL',
            'start_date' => '2026-12-07',
            'end_date' => '2026-12-07',
            'affects_attendance' => true,
            'attendance_impact_label' => 'Libur Nasional',
        ]);

        $this->actingAs($ctx['user'])->postJson('/presensi/mapel/UJI-MAPEL/pertemuan/1/simpan', [
            'schedule_id' => $ctx['schedulePplg']->id,
            'meeting_date' => '2026-12-07',
            'journal_topic' => 'Materi Uji Libur',
            'entries' => [
                ['person_id' => $ctx['studentPplg']->id, 'final_status' => 'HADIR'],
            ],
        ])->assertStatus(422);
    }

    public function test_clean_master_seeder_only_seeds_active_odd_year_with_complete_profiles(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        foreach ([
            'academic_schedules',
            'class_students',
            'homeroom_assignments',
            'classes',
            'student_profiles',
            'teacher_profiles',
            'staff_profiles',
            'person_credentials',
            'people',
            'semesters',
            'academic_years',
        ] as $table) {
            DB::table($table)->delete();
        }
        DB::statement('SET FOREIGN_KEY_CHECKS=1');

        $this->seed(CleanMasterSeeder::class);

        // Hanya 1 tahun ajaran (2026/2027), semester GANJIL aktif, GENAP tidak aktif
        $this->assertSame(1, AcademicYear::query()->count());
        $this->assertDatabaseHas('academic_years', ['name' => '2026/2027', 'is_active' => true]);
        $this->assertDatabaseHas('semesters', ['name' => 'GANJIL', 'is_active' => true]);
        $this->assertDatabaseHas('semesters', ['name' => 'GENAP', 'is_active' => false]);

        // Profil siswa & guru lengkap dengan tanggal lahir & alamat
        $studentProfile = StudentProfile::query()->first();
        $this->assertNotNull($studentProfile);
        $this->assertNotEmpty($studentProfile->birth_place);
        $this->assertNotEmpty($studentProfile->birth_date);
        $this->assertNotEmpty($studentProfile->address);
        $this->assertNotEmpty($studentProfile->phone);

        $teacherProfile = TeacherProfile::query()->first();
        $this->assertNotNull($teacherProfile);
        $this->assertNotEmpty($teacherProfile->birth_place);
        $this->assertNotEmpty($teacherProfile->birth_date);
        $this->assertNotEmpty($teacherProfile->address);
        $this->assertNotEmpty($teacherProfile->phone);
    }

    public function test_weekly_holiday_setting_can_switch_from_friday_to_sunday(): void
    {
        $ctx = $this->seedScenarioContext();

        // Tambahkan jadwal hari JUMAT untuk kelas PPLG
        $subject = Subject::query()->firstOrFail();
        AcademicSchedule::query()->create([
            'academic_year_id' => $ctx['year']->id,
            'class_id' => $ctx['classPplgX']->id,
            'subject_id' => $subject->id,
            'day_name' => 'JUMAT',
            'jp_slot' => 'JP1',
            'teacher_name' => 'Guru Uji',
            'campus_unit' => 'Putra',
            'time_range' => '07:30 - 08:40',
            'jp_count' => 2,
            'category' => 'UMUM',
            'room_name' => 'R. PPLG X',
            'status' => 'ACTIVE',
        ]);

        // Ubah hari libur mingguan menjadi AHAD (Minggu) sehingga Jumat masuk
        $this->actingAs($ctx['user'])
            ->postJson('/akademik/jadwal/hari-libur', ['weekly_holidays' => ['AHAD']])
            ->assertOk()
            ->assertJsonPath('weekly_holidays.0', 'AHAD');

        // Tap pada hari Jumat 2026-12-04 06:50 sekarang HARUS DITERIMA
        $this->travelTo(Carbon::parse('2026-12-04 06:50:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ])->assertCreated();

        // Tap pada hari Ahad 2026-12-06 06:50 sekarang HARUS DITOLAK
        $this->travelTo(Carbon::parse('2026-12-06 06:50:00'));
        $resSunday = $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ]);
        $resSunday->assertStatus(422);
        $this->assertStringContainsString('AHAD', (string) $resSunday->json('message'));
    }

    public function test_duplicate_check_in_or_check_out_on_same_day_is_rejected(): void
    {
        $ctx = $this->seedScenarioContext();

        // Check-In pertama jam 06:50 berhasil
        $this->travelTo(Carbon::parse('2026-12-07 06:50:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ])->assertCreated();

        // Check-In kedua jam 06:55 (lewat debounce) tetap ditolak karena sudah Check-In
        $this->travelTo(Carbon::parse('2026-12-07 06:55:00'));
        $dupIn = $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ]);
        $dupIn->assertStatus(422);
        $this->assertStringContainsString('Sudah melakukan Check-In', (string) $dupIn->json('message'));

        // Check-Out pertama jam 15:30 berhasil
        $this->travelTo(Carbon::parse('2026-12-07 15:30:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_OUT',
        ])->assertCreated();

        // Check-Out kedua jam 15:35 tetap ditolak
        $this->travelTo(Carbon::parse('2026-12-07 15:35:00'));
        $dupOut = $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_OUT',
        ]);
        $dupOut->assertStatus(422);
        $this->assertStringContainsString('Sudah melakukan Check-Out', (string) $dupOut->json('message'));
    }

    public function test_exam_calendar_event_enforces_custom_tap_hours(): void
    {
        $ctx = $this->seedScenarioContext();

        AcademicCalendarEvent::query()->create([
            'academic_year_id' => $ctx['year']->id,
            'title' => 'PAS Semester Ganjil',
            'event_type' => 'EXAM',
            'scope_type' => 'ALL',
            'start_date' => '2026-12-07',
            'end_date' => '2026-12-07',
            'affects_attendance' => true,
            'attendance_impact_label' => 'Jam Ujian Khusus',
            'custom_min_check_in' => '07:30:00',
            'custom_on_time_end' => '08:00:00',
            'custom_max_check_in' => '08:30:00',
            'custom_min_check_out' => '11:00:00',
            'custom_max_check_out' => '12:30:00',
        ]);

        // Jam 07:00 masih masuk aturan normal, tetapi ditolak aturan khusus ujian (min 07:30)
        $this->travelTo(Carbon::parse('2026-12-07 07:00:00'));
        $tooEarly = $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ]);
        $tooEarly->assertStatus(422);
        $this->assertStringContainsString('PAS Semester Ganjil', (string) $tooEarly->json('message'));

        // Jam 07:45 sesuai jam khusus ujian -> diterima PRESENT
        $this->travelTo(Carbon::parse('2026-12-07 07:45:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ])->assertCreated()->assertJsonPath('event.validation_status', 'VALID');
    }

    public function test_teacher_without_schedule_is_rejected_unless_bk_and_dual_role_taps_once(): void
    {
        $ctx = $this->seedScenarioContext();

        AttendanceRule::query()->updateOrCreate(
            ['rule_code' => 'RULE-TEACHER-DEFAULT'],
            [
                'person_type' => 'TEACHER',
                'min_check_in' => '06:15:00',
                'on_time_end' => '07:00:00',
                'max_check_in' => '08:00:00',
                'min_check_out' => '15:00:00',
                'max_check_out' => '18:00:00',
                'debounce_seconds' => 15,
                'status' => 'ACTIVE',
            ],
        );

        // Guru tanpa jadwal mengajar di hari Senin & bukan BK
        $noSchedTeacher = Person::factory()->create([
            'person_type' => 'TEACHER',
            'full_name' => 'Guru Tanpa Jadwal Senin',
            'unit_placement' => 'Putra',
            'status' => 'ACTIVE',
        ]);
        TeacherProfile::query()->create([
            'person_id' => $noSchedTeacher->id,
            'teacher_category' => 'GURU_TETAP',
            'main_subject' => 'Matematika',
            'role_title' => 'Guru Mapel',
        ]);
        PersonCredential::query()->create([
            'person_id' => $noSchedTeacher->id,
            'credential_type' => 'RFID',
            'credential_value' => 'RFID-GRU-NO-SCHED',
            'status' => 'ACTIVE',
            'is_active' => true,
        ]);

        // Guru BK + juga pengampu jadwal hari Senin (role ganda)
        $bkDualTeacher = Person::factory()->create([
            'person_type' => 'TEACHER',
            'full_name' => 'Guru Uji',
            'unit_placement' => 'Putra',
            'status' => 'ACTIVE',
        ]);
        TeacherProfile::query()->create([
            'person_id' => $bkDualTeacher->id,
            'teacher_category' => 'GURU_TETAP',
            'main_subject' => 'Bimbingan Konseling',
            'role_title' => 'Guru BK & Mapel',
        ]);
        PersonCredential::query()->create([
            'person_id' => $bkDualTeacher->id,
            'credential_type' => 'RFID',
            'credential_value' => 'RFID-GRU-BK-DUAL',
            'status' => 'ACTIVE',
            'is_active' => true,
        ]);

        $this->travelTo(Carbon::parse('2026-12-07 06:50:00'));

        // Guru reguler tanpa jadwal Senin di SMK Putra ditolak
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-GRU-NO-SCHED',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ])->assertStatus(422);

        // Guru BK / role ganda cukup tap 1x dan berhasil
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-GRU-BK-DUAL',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ])->assertCreated();

        // Tap kedua kalinya untuk role ganda di hari yang sama tidak perlu (ditolak)
        $this->travelTo(Carbon::parse('2026-12-07 06:55:00'));
        $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-GRU-BK-DUAL',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ])->assertStatus(422);
    }

    public function test_sick_permitted_student_is_rejected_at_gate_and_past_alpha_can_be_corrected_to_sick(): void
    {
        $ctx = $this->seedScenarioContext();

        $sickType = PermissionType::query()->firstOrCreate(
            ['code' => 'IZIN-SAKIT'],
            ['name' => 'Izin Sakit', 'attendance_impact' => 'SICK', 'requires_attachment' => true, 'is_active' => true],
        );

        $perm = AttendancePermission::query()->create([
            'permission_uuid' => (string) Str::uuid(),
            'permission_code' => 'PRM-UJI-'.Str::upper(Str::random(5)),
            'title' => 'Izin Sakit Uji',
            'permission_type_id' => $sickType->id,
            'academic_year_id' => $ctx['year']->id,
            'educational_unit_uuid' => $ctx['studentPplg']->educational_unit_uuid,
            'scope_type' => 'FULL_DAY',
            'start_at' => '2026-12-07 00:00:00',
            'end_at' => '2026-12-07 23:59:59',
            'reason' => 'Demam tinggi',
            'status' => 'APPROVED',
        ]);
        AttendancePermissionPerson::query()->create([
            'permission_id' => $perm->id,
            'person_id' => $ctx['studentPplg']->id,
        ]);

        // Siswa yang sedang izin sakit tidak boleh tap di gerbang
        $this->travelTo(Carbon::parse('2026-12-07 06:50:00'));
        $sickTap = $this->actingAs($ctx['user'])->postJson('/presensi/gate/tap', [
            'card_uid' => 'RFID-UJI-PPLG-01',
            'device_id' => $ctx['device']->id,
            'event_type' => 'CHECK_IN',
        ]);
        $sickTap->assertStatus(422);
        $this->assertStringContainsString('SAKIT', (string) $sickTap->json('message'));

        // Simulasikan ada record ALPA dari seminggu lalu (Senin, 2026-11-30)
        Attendance::query()->create([
            'attendance_uuid' => (string) Str::uuid(),
            'person_id' => $ctx['studentTbs']->id,
            'academic_year_id' => $ctx['year']->id,
            'semester_id' => Semester::query()->where('academic_year_id', $ctx['year']->id)->value('id'),
            'educational_unit_uuid' => $ctx['studentTbs']->educational_unit_uuid,
            'attendance_date' => '2026-11-30',
            'attendance_status' => 'ABSENT',
            'verification_status' => 'AUTO_CUTOFF',
        ]);

        // Filter rentang tanggal 1 minggu mengembalikan record tersebut
        $this->actingAs($ctx['user'])
            ->getJson('/presensi/harian/records?person_type=STUDENT&date_from=2026-11-29&date_to=2026-12-07&status=ABSENT&search=Siswi+TBS+Uji&per_page=50')
            ->assertOk()
            ->assertJsonFragment(['person_id' => $ctx['studentTbs']->id, 'attendance_date' => '2026-11-30']);

        // Koreksi status ALPA -> SICK (Sakit)
        $this->actingAs($ctx['user'])
            ->postJson('/presensi/harian', [
                'person_id' => $ctx['studentTbs']->id,
                'attendance_date' => '2026-11-30',
                'attendance_status' => 'SICK',
                'notes' => 'Surat keterangan dokter menyusul',
            ])
            ->assertCreated()
            ->assertJsonPath('data.attendance_status', 'SICK');

        $this->assertDatabaseHas('attendances', [
            'person_id' => $ctx['studentTbs']->id,
            'attendance_date' => '2026-11-30',
            'attendance_status' => 'SICK',
        ]);
    }

    public function test_app_timezone_is_asia_jakarta_and_kelola_jp_supports_putra_putri_separately(): void
    {
        $this->assertSame('Asia/Jakarta', config('app.timezone'));

        $ctx = $this->seedScenarioContext();
        $subject = Subject::query()->firstOrFail();

        // Atur slot JP Putra berbeda dengan Putri (termasuk menambah JP4)
        $this->actingAs($ctx['user'])
            ->postJson('/akademik/jadwal/kelola-jp', [
                'campus' => 'Putra',
                'slots' => [
                    ['key' => 'JP1', 'label' => 'JP 1 Putra', 'start_time' => '07:00', 'end_time' => '08:15', 'type' => 'lesson', 'note' => ''],
                    ['key' => 'BREAK', 'label' => 'ISTIRAHAT', 'start_time' => '08:15', 'end_time' => '08:35', 'type' => 'break', 'note' => 'Istirahat Putra'],
                    ['key' => 'JP4', 'label' => 'JP 4 Putra', 'start_time' => '11:30', 'end_time' => '12:30', 'type' => 'lesson', 'note' => ''],
                ],
            ])
            ->assertOk();

        $this->actingAs($ctx['user'])
            ->postJson('/akademik/jadwal/kelola-jp', [
                'campus' => 'Putri',
                'slots' => [
                    ['key' => 'JP1', 'label' => 'JP 1 Putri', 'start_time' => '07:45', 'end_time' => '09:00', 'type' => 'lesson', 'note' => ''],
                ],
            ])
            ->assertOk();

        // Simpan jadwal JP4 untuk Putra dan JP1 untuk Putri -> time_range harus mengikuti setting kampus masing-masing
        $this->actingAs($ctx['user'])
            ->postJson('/akademik/jadwal', [
                'academic_year_id' => $ctx['year']->id,
                'class_id' => $ctx['classPplgX']->id,
                'subject_id' => $subject->id,
                'teacher_name' => 'Guru Putra JP4',
                'campus_unit' => 'Putra',
                'day_name' => 'SELASA',
                'jp_slot' => 'JP4',
                'jp_count' => 2,
                'category' => 'ADAPTIF',
                'room_name' => 'R. Putra 4',
            ])
            ->assertCreated()
            ->assertJsonPath('data.time_range', '11:30 - 12:30');

        $this->actingAs($ctx['user'])
            ->postJson('/akademik/jadwal', [
                'academic_year_id' => $ctx['year']->id,
                'class_id' => $ctx['classTbsXI']->id,
                'subject_id' => $subject->id,
                'teacher_name' => 'Guru Putri JP1',
                'campus_unit' => 'Putri',
                'day_name' => 'SELASA',
                'jp_slot' => 'JP1',
                'jp_count' => 2,
                'category' => 'ADAPTIF',
                'room_name' => 'R. Putri 1',
            ])
            ->assertCreated()
            ->assertJsonPath('data.time_range', '07:45 - 09:00');
    }

    public function test_lesson_journal_matrix_and_meeting_detail_respect_schedule_id_per_class(): void
    {
        $ctx = $this->seedScenarioContext();

        $scheduleTbs = AcademicSchedule::query()
            ->where('class_id', $ctx['classTbsXI']->id)
            ->firstOrFail();

        // Matriks untuk schedule PPLG harus menampilkan Siswa PPLG Uji
        $pplgMatrix = $this->actingAs($ctx['user'])
            ->getJson("/presensi/mapel/UJI-MAPEL/matrix?schedule_id={$ctx['schedulePplg']->id}")
            ->assertOk()
            ->assertJsonPath('subject_info.className', 'X PPLG Uji')
            ->assertJsonFragment(['person_id' => $ctx['studentPplg']->id]);
        $this->assertStringNotContainsString('SISWI TBS UJI', (string) $pplgMatrix->getContent());

        // Matriks untuk schedule TBS harus menampilkan Siswi TBS Uji (bukan PPLG)
        $tbsMatrix = $this->actingAs($ctx['user'])
            ->getJson("/presensi/mapel/UJI-MAPEL/matrix?schedule_id={$scheduleTbs->id}")
            ->assertOk()
            ->assertJsonPath('subject_info.className', 'XI TBS Uji')
            ->assertJsonFragment(['person_id' => $ctx['studentTbs']->id]);
        $this->assertStringNotContainsString('SISWA PPLG UJI', (string) $tbsMatrix->getContent());

        // Detail pertemuan 1 untuk schedule TBS harus menampilkan Siswi TBS Uji
        $this->actingAs($ctx['user'])
            ->getJson("/presensi/mapel/UJI-MAPEL/pertemuan/1/detail?schedule_id={$scheduleTbs->id}")
            ->assertOk()
            ->assertJsonPath('meeting.class_name', 'XI TBS Uji')
            ->assertJsonFragment(['person_id' => $ctx['studentTbs']->id]);
    }

    public function test_student_rfid_pairing_and_unified_rekap_endpoints_work(): void
    {
        $ctx = $this->seedScenarioContext();

        // Pairing RFID langsung dari Data Siswa
        $this->actingAs($ctx['user'])
            ->postJson("/civitas/siswa/{$ctx['studentPplg']->id}/rfid", [
                'rfid_uid' => '9988776655',
            ])
            ->assertOk()
            ->assertJsonPath('data.rfid_uid', '9988776655');

        $this->assertDatabaseHas('person_credentials', [
            'person_id' => $ctx['studentPplg']->id,
            'credential_value' => '9988776655',
            'is_active' => true,
        ]);

        // Rekap BK terpadu dengan filter rombel & follow_up_status
        $this->actingAs($ctx['user'])
            ->getJson("/presensi/rekap/records?class_id={$ctx['classPplgX']->id}&follow_up_status=all")
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary', 'student_options', 'class_options'])
            ->assertJsonFragment(['student_person_id' => $ctx['studentPplg']->id]);

        // Rekap Absensi Siswa dengan filter rombel & rentang tanggal
        $this->actingAs($ctx['user'])
            ->getJson("/presensi/rekap/siswa/records?class_id={$ctx['classPplgX']->id}&date_from=2026-12-01&date_to=2026-12-07")
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary', 'class_options'])
            ->assertJsonFragment(['person_id' => $ctx['studentPplg']->id]);

        // Rekap Absensi Guru dengan filter rombel & rentang tanggal
        $this->actingAs($ctx['user'])
            ->getJson('/presensi/rekap/guru/records?date_from=2026-12-01&date_to=2026-12-07')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary', 'class_options']);
    }

    public function test_bk_rekap_no_data_status_and_bk_violation_approval_flow(): void
    {
        $ctx = $this->seedScenarioContext();

        // Siswa tanpa data absensi sama sekali -> status NO_DATA, bukan SAFE
        $this->actingAs($ctx['user'])
            ->getJson("/presensi/rekap/records?class_id={$ctx['classTbsXI']->id}&follow_up_status=NO_DATA")
            ->assertOk()
            ->assertJsonFragment([
                'student_person_id' => $ctx['studentTbs']->id,
                'risk_level' => 'NO_DATA',
                'follow_up_status' => 'NO_DATA',
            ]);

        // Halaman Persetujuan BK dapat dirender
        $this->actingAs($ctx['user'])
            ->get('/kesiswaan/persetujuan-bk')
            ->assertOk();

        // Catat pelanggaran baru -> status Menunggu BK, belum masuk histori detail siswa
        $txRes = $this->actingAs($ctx['user'])
            ->postJson('/kesiswaan/poin', [
                'kind' => 'PELANGGARAN',
                'person_id' => $ctx['studentPplg']->id,
                'title' => 'Tidak Membawa Buku Paket',
                'points' => 10,
                'recorded_at' => '2026-12-07',
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'Menunggu BK');

        $txId = $txRes->json('data.id');

        $detailBefore = $this->actingAs($ctx['user'])
            ->getJson("/civitas/siswa/{$ctx['studentPplg']->id}/detail?include_base=1")
            ->assertOk();
        $this->assertStringNotContainsString('Tidak Membawa Buku Paket', (string) $detailBefore->getContent());

        // Approve oleh BK -> masuk ke histori siswa & poin bertambah
        $this->actingAs($ctx['user'])
            ->patchJson("/kesiswaan/poin/{$txId}/decision", [
                'decision' => 'APPROVE',
                'notes' => 'Pembinaan wali kelas & BK.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'Disetujui BK');

        $detailAfter = $this->actingAs($ctx['user'])
            ->getJson("/civitas/siswa/{$ctx['studentPplg']->id}/detail?include_base=1")
            ->assertOk();
        $this->assertStringContainsString('Tidak Membawa Buku Paket', (string) $detailAfter->getContent());
    }
}
