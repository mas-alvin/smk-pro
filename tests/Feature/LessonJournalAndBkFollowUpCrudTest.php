<?php

namespace Tests\Feature;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\ClassStudent;
use App\Models\Major;
use App\Models\Person;
use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\SchoolClass;
use App\Models\Semester;
use App\Models\Subject;
use App\Models\TeacherProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class LessonJournalAndBkFollowUpCrudTest extends TestCase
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

    public function test_lesson_journal_meeting_and_attendance_flow(): void
    {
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
        $major = Major::query()->firstOrCreate(
            ['code' => 'PPLG-TEST'],
            ['uuid' => (string) Str::uuid(), 'name' => 'Pengembangan Perangkat Lunak', 'campus_scope' => 'Putra', 'head_name' => 'Kaprog Test', 'status' => 'ACTIVE'],
        );
        $class = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'XII-PPLG-TEST'],
            ['class_uuid' => (string) Str::uuid(), 'class_name' => 'XII PPLG TEST', 'academic_year_id' => $year->id, 'major_id' => $major->id, 'grade_level' => '12', 'campus_unit' => 'Putra', 'homeroom_teacher_name' => 'Wali Kelas Test'],
        );
        $subject = Subject::query()->firstOrCreate(
            ['subject_code' => 'PPLG-TEST-01'],
            ['subject_name' => 'Pemrograman Web Test', 'major_id' => $major->id, 'subject_type' => 'KEJURUAN', 'weekly_hours' => 4, 'lead_teacher_name' => 'Guru Pengampu Test'],
        );

        Person::factory()->create(['person_type' => 'TEACHER', 'status' => 'ACTIVE']);
        $student = Person::factory()->create(['person_type' => 'STUDENT', 'status' => 'ACTIVE']);

        ClassStudent::query()->firstOrCreate(
            ['class_id' => $class->id, 'person_id' => $student->id],
            ['academic_year_id' => $year->id, 'enrollment_status' => 'ACTIVE', 'start_date' => now()->toDateString()],
        );

        $schedule = AcademicSchedule::query()->create([
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'teacher_name' => 'Guru Test',
            'campus_unit' => 'Putra',
            'day_name' => 'Senin',
            'jp_slot' => '1-2',
            'time_range' => '07:30 - 09:00',
            'jp_count' => 2,
            'category' => 'KEJURUAN',
            'room_name' => 'Lab 1',
        ]);

        $this->actingAs($user)
            ->getJson('/presensi/mapel/records?page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary']);

        $createRes = $this->actingAs($user)->postJson('/presensi/mapel/pertemuan', [
            'schedule_id' => $schedule->id,
            'meeting_number' => 1,
            'meeting_date' => now()->toDateString(),
            'journal_topic' => 'Testing Laravel Service Layer',
        ]);

        $createRes->assertCreated()->assertJsonPath('data.meeting_number', 1);
        $meetingId = $createRes->json('data.id');

        $this->actingAs($user)
            ->getJson('/presensi/mapel/PPLG-TEST-01/records')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'schedules', 'summary']);

        $this->actingAs($user)
            ->getJson('/presensi/mapel/PPLG-TEST-01/pertemuan/1/detail')
            ->assertOk()
            ->assertJsonStructure(['meeting', 'entries']);

        $this->actingAs($user)
            ->postJson("/presensi/mapel/pertemuan/{$meetingId}/absensi", [
                'entries' => [
                    ['person_id' => $student->id, 'final_status' => 'HADIR'],
                ],
                'finalize' => true,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'FINALIZED');
    }

    public function test_lesson_journal_detail_populates_students_before_meeting_exists_and_saves_atomically(): void
    {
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
        $major = Major::query()->firstOrCreate(
            ['code' => 'PPLG-DRAFT'],
            ['uuid' => (string) Str::uuid(), 'name' => 'PPLG Draft Test', 'campus_scope' => 'Putra', 'head_name' => 'Kaprog Draft', 'status' => 'ACTIVE'],
        );
        $class = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'X-PPLG-DRAFT'],
            ['class_uuid' => (string) Str::uuid(), 'class_name' => 'X PPLG DRAFT', 'academic_year_id' => $year->id, 'major_id' => $major->id, 'grade_level' => '10', 'campus_unit' => 'Putra', 'homeroom_teacher_name' => 'Wali Draft'],
        );
        $subject = Subject::query()->firstOrCreate(
            ['subject_code' => 'PPLG-DRAFT-01'],
            ['subject_name' => 'Dasar Pemrograman Draft', 'major_id' => $major->id, 'subject_type' => 'KEJURUAN', 'weekly_hours' => 4, 'lead_teacher_name' => 'Guru Draft'],
        );

        Person::factory()->create(['person_type' => 'TEACHER', 'status' => 'ACTIVE']);
        $student = Person::factory()->create(['person_type' => 'STUDENT', 'status' => 'ACTIVE']);

        ClassStudent::query()->firstOrCreate(
            ['class_id' => $class->id, 'person_id' => $student->id],
            ['academic_year_id' => $year->id, 'enrollment_status' => 'ACTIVE', 'start_date' => now()->toDateString()],
        );

        $schedule = AcademicSchedule::query()->create([
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'teacher_name' => 'Guru Draft',
            'campus_unit' => 'Putra',
            'day_name' => 'SENIN',
            'jp_slot' => 'JP1',
            'time_range' => '07:15 - 09:00',
            'jp_count' => 2,
            'category' => 'KEJURUAN',
            'room_name' => 'Lab Draft',
        ]);

        $this->actingAs($user)
            ->getJson('/presensi/mapel/PPLG-DRAFT-01/pertemuan/1/detail')
            ->assertOk()
            ->assertJsonPath('meeting.id', null)
            ->assertJsonPath('meeting.schedule_id', $schedule->id)
            ->assertJsonPath('meeting.meeting_number', 1)
            ->assertJsonCount(1, 'entries')
            ->assertJsonPath('entries.0.person_id', $student->id);

        $saveRes = $this->actingAs($user)
            ->postJson('/presensi/mapel/PPLG-DRAFT-01/pertemuan/1/simpan', [
                'schedule_id' => $schedule->id,
                'meeting_date' => now()->toDateString(),
                'journal_topic' => 'Pengenalan Algoritma',
                'learning_objective' => 'Siswa memahami alur dasar algoritma',
                'entries' => [
                    ['person_id' => $student->id, 'final_status' => 'HADIR'],
                ],
                'finalize' => true,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'FINALIZED');

        $createdMeetingId = $saveRes->json('meeting_id');
        $this->assertNotNull($createdMeetingId);
        $this->assertDatabaseHas('lesson_meetings', [
            'id' => $createdMeetingId,
            'schedule_id' => $schedule->id,
            'meeting_number' => 1,
            'journal_topic' => 'Pengenalan Algoritma',
        ]);
        $this->assertDatabaseHas('journal_attendance', [
            'lesson_meeting_id' => $createdMeetingId,
            'person_id' => $student->id,
            'final_status' => 'HADIR',
        ]);
    }

    public function test_bk_follow_up_crud_and_lazy_notes(): void
    {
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
            ['academic_year_id' => $year->id, 'name' => 'Ganjil'],
            ['start_date' => '2026-07-13', 'end_date' => '2026-12-20', 'is_active' => true],
        );
        $major = Major::query()->firstOrCreate(
            ['code' => 'PPLG-BK'],
            ['uuid' => (string) Str::uuid(), 'name' => 'PPLG BK Test', 'campus_scope' => 'Putra', 'head_name' => 'Kaprog BK Test', 'status' => 'ACTIVE'],
        );
        $class = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'XI-PPLG-BK'],
            ['class_uuid' => (string) Str::uuid(), 'class_name' => 'XI PPLG BK', 'academic_year_id' => $year->id, 'major_id' => $major->id, 'grade_level' => '11', 'campus_unit' => 'Putra', 'homeroom_teacher_name' => 'Wali Kelas BK Test'],
        );

        Person::factory()->create(['person_type' => 'TEACHER', 'status' => 'ACTIVE']);
        $student = Person::factory()->create(['person_type' => 'STUDENT', 'status' => 'ACTIVE']);

        $createRes = $this->actingAs($user)->postJson('/presensi/rekap', [
            'student_person_id' => $student->id,
            'class_id' => $class->id,
            'risk_level' => 'CRITICAL',
            'action_type' => 'Panggilan Orang Tua / Wali',
            'alpha_count' => 5,
            'consecutive_alpha' => 3,
            'late_count' => 2,
            'notes' => 'Wali siswa dijadwalkan hadir hari Jumat.',
        ]);

        $createRes->assertCreated()->assertJsonPath('data.risk_level', 'CRITICAL');
        $followUpId = $createRes->json('data.id');

        $this->actingAs($user)
            ->getJson('/presensi/rekap/records?page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary', 'student_options']);

        $this->actingAs($user)
            ->getJson("/presensi/rekap/{$followUpId}")
            ->assertOk()
            ->assertJsonPath('data.notes', 'Wali siswa dijadwalkan hadir hari Jumat.');

        $this->actingAs($user)
            ->deleteJson("/presensi/rekap/{$followUpId}")
            ->assertOk()
            ->assertJsonPath('deleted_id', $followUpId);

        $this->assertDatabaseMissing('bk_follow_ups', ['id' => $followUpId]);
    }

    public function test_future_meetings_follow_schedule_day_and_do_not_copy_today_attendance(): void
    {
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
        $semester = Semester::query()->firstOrCreate(
            ['academic_year_id' => $year->id, 'name' => 'Ganjil'],
            ['start_date' => '2026-07-13', 'end_date' => '2026-12-20', 'is_active' => true],
        );
        $major = Major::query()->firstOrCreate(
            ['code' => 'PPLG-SCH'],
            ['uuid' => (string) Str::uuid(), 'name' => 'PPLG Schedule Test', 'campus_scope' => 'Putra', 'head_name' => 'Kaprog Schedule', 'status' => 'ACTIVE'],
        );
        $class = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'XI-PPLG-SCH'],
            ['class_uuid' => (string) Str::uuid(), 'class_name' => 'XI PPLG SCH', 'academic_year_id' => $year->id, 'major_id' => $major->id, 'grade_level' => '11', 'campus_unit' => 'Putra', 'homeroom_teacher_name' => 'Wali Schedule'],
        );
        $subject = Subject::query()->firstOrCreate(
            ['subject_code' => 'PPLG-SCH-01'],
            ['subject_name' => 'Basis Data Terjadwal', 'major_id' => $major->id, 'subject_type' => 'KEJURUAN', 'weekly_hours' => 4, 'lead_teacher_name' => 'Guru Schedule'],
        );

        $student = Person::factory()->create(['person_type' => 'STUDENT', 'status' => 'ACTIVE']);
        ClassStudent::query()->firstOrCreate(
            ['class_id' => $class->id, 'person_id' => $student->id],
            ['academic_year_id' => $year->id, 'enrollment_status' => 'ACTIVE', 'start_date' => now()->toDateString()],
        );

        $today = now()->startOfDay();
        $todayDayName = match ($today->dayOfWeek) {
            0 => 'AHAD',
            1 => 'SENIN',
            2 => 'SELASA',
            3 => 'RABU',
            4 => 'KAMIS',
            5 => 'JUMAT',
            6 => 'SABTU',
        };

        Attendance::query()->create([
            'attendance_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'semester_id' => $semester->id,
            'educational_unit_uuid' => (string) Str::uuid(),
            'person_id' => $student->id,
            'attendance_date' => $today->toDateString(),
            'attendance_status' => 'PRESENT',
            'verification_status' => 'VERIFIED',
        ]);

        $schedule = AcademicSchedule::query()->create([
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'teacher_name' => 'Guru Schedule',
            'campus_unit' => 'Putra',
            'day_name' => $todayDayName,
            'jp_slot' => '1-2',
            'time_range' => '07:30 - 09:00',
            'jp_count' => 2,
            'category' => 'KEJURUAN',
            'room_name' => 'Lab Schedule',
        ]);

        // Pertemuan ke-1 hari ini membaca absensi gerbang hari ini
        $this->actingAs($user)
            ->getJson("/presensi/mapel/PPLG-SCH-01/pertemuan/1/detail?schedule_id={$schedule->id}")
            ->assertOk()
            ->assertJsonPath('meeting.meeting_date', $today->toDateString())
            ->assertJsonPath('meeting.is_future', false)
            ->assertJsonPath('entries.0.recommended_status', 'PRESENT')
            ->assertJsonPath('entries.0.final_status', 'HADIR');

        // Pertemuan ke-2 minggu depan tidak menyalin status hadir pertemuan ke-1
        $expectedMeetingTwoDate = $today->copy()->addWeek()->toDateString();
        $this->actingAs($user)
            ->getJson("/presensi/mapel/PPLG-SCH-01/pertemuan/2/detail?schedule_id={$schedule->id}")
            ->assertOk()
            ->assertJsonPath('meeting.meeting_date', $expectedMeetingTwoDate)
            ->assertJsonPath('meeting.is_future', true)
            ->assertJsonPath('entries.0.recommended_status', 'BELUM')
            ->assertJsonPath('entries.0.final_status', null);

        // Matrix memuat 16 tanggal terjadwal berdasar hari mapel
        $this->actingAs($user)
            ->getJson("/presensi/mapel/PPLG-SCH-01/matrix?schedule_id={$schedule->id}")
            ->assertOk()
            ->assertJsonCount(16, 'scheduled_meetings')
            ->assertJsonPath('scheduled_meetings.0.isoDate', $today->toDateString())
            ->assertJsonPath('scheduled_meetings.1.isoDate', $expectedMeetingTwoDate);
    }

    public function test_schedule_list_scopes_teacher_to_own_today_schedules_and_allows_admin_all(): void
    {
        $adminUser = User::factory()->create(['name' => 'Admin Kurikulum', 'email' => 'admin.scope@smk.test']);
        $teacherUser = User::factory()->create(['name' => 'Ustadz Ahmad Scope', 'email' => 'ahmad.scope@smk.test']);

        $adminRole = RbacRole::query()->firstOrCreate(
            ['role_code' => 'SUPER_ADMIN'],
            ['role_name' => 'Super Admin', 'scope_label' => 'Semua Unit', 'permissions_json' => ['*']],
        );
        $teacherRole = RbacRole::query()->firstOrCreate(
            ['role_code' => 'GURU_PENGAMPU'],
            ['role_name' => 'Guru Pengampu', 'scope_label' => 'Terbatas', 'permissions_json' => ['presensi.mapel']],
        );

        RbacUserRole::query()->create([
            'user_id' => $adminUser->id,
            'rbac_role_id' => $adminRole->id,
            'unit_scope' => 'Semua Unit',
            'status' => 'ACTIVE',
        ]);
        RbacUserRole::query()->create([
            'user_id' => $teacherUser->id,
            'rbac_role_id' => $teacherRole->id,
            'unit_scope' => 'Putra',
            'status' => 'ACTIVE',
        ]);

        $teacherPerson = Person::factory()->create([
            'person_type' => 'TEACHER',
            'full_name' => 'Ustadz Ahmad Scope, S.Pd.',
            'status' => 'ACTIVE',
        ]);
        TeacherProfile::query()->create([
            'person_id' => $teacherPerson->id,
            'teacher_category' => 'Guru Produktif',
            'main_subject' => 'Pemrograman Web',
            'role_title' => 'Guru Pengampu',
            'sso_account' => 'ahmad.scope@smk.test',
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
        $major = Major::query()->firstOrCreate(
            ['code' => 'PPLG-SCP'],
            ['uuid' => (string) Str::uuid(), 'name' => 'PPLG Scope', 'campus_scope' => 'Putra', 'head_name' => 'Kaprog', 'status' => 'ACTIVE'],
        );
        $class = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'X-PPLG-SCP'],
            ['class_uuid' => (string) Str::uuid(), 'class_name' => 'X PPLG SCP', 'academic_year_id' => $year->id, 'major_id' => $major->id, 'grade_level' => '10', 'campus_unit' => 'Putra', 'homeroom_teacher_name' => 'Wali'],
        );

        $subToday = Subject::query()->firstOrCreate(
            ['subject_code' => 'SCP-TODAY'],
            ['subject_name' => 'Pemrograman Hari Ini', 'major_id' => $major->id, 'subject_type' => 'KEJURUAN', 'weekly_hours' => 4, 'lead_teacher_name' => 'Ustadz Ahmad Scope, S.Pd.'],
        );
        $subOtherDay = Subject::query()->firstOrCreate(
            ['subject_code' => 'SCP-OTHERDAY'],
            ['subject_name' => 'Pemrograman Hari Lain', 'major_id' => $major->id, 'subject_type' => 'KEJURUAN', 'weekly_hours' => 2, 'lead_teacher_name' => 'Ustadz Ahmad Scope, S.Pd.'],
        );
        $subOtherTeacher = Subject::query()->firstOrCreate(
            ['subject_code' => 'SCP-OTHERTEACHER'],
            ['subject_name' => 'Mapel Guru Lain', 'major_id' => $major->id, 'subject_type' => 'KEJURUAN', 'weekly_hours' => 2, 'lead_teacher_name' => 'Guru Lain'],
        );

        $nowJakarta = now('Asia/Jakarta');
        $todayDayName = match ($nowJakarta->dayOfWeek) {
            0 => 'Ahad',
            1 => 'Senin',
            2 => 'Selasa',
            3 => 'Rabu',
            4 => 'Kamis',
            5 => 'Jumat',
            6 => 'Sabtu',
        };
        $otherDayName = $todayDayName === 'Senin' ? 'Selasa' : 'Senin';

        $todaySchedule = AcademicSchedule::query()->create([
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'class_id' => $class->id,
            'subject_id' => $subToday->id,
            'teacher_name' => 'Ustadz Ahmad Scope, S.Pd.',
            'campus_unit' => 'Putra',
            'day_name' => $todayDayName,
            'jp_slot' => '1-2',
            'time_range' => '07:30 - 09:00',
            'jp_count' => 2,
            'category' => 'KEJURUAN',
            'room_name' => 'Lab 1',
        ]);

        $otherDaySchedule = AcademicSchedule::query()->create([
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'class_id' => $class->id,
            'subject_id' => $subOtherDay->id,
            'teacher_name' => 'Ustadz Ahmad Scope, S.Pd.',
            'campus_unit' => 'Putra',
            'day_name' => $otherDayName,
            'jp_slot' => '3-4',
            'time_range' => '09:30 - 11:00',
            'jp_count' => 2,
            'category' => 'KEJURUAN',
            'room_name' => 'Lab 2',
        ]);

        $otherTeacherSchedule = AcademicSchedule::query()->create([
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'class_id' => $class->id,
            'subject_id' => $subOtherTeacher->id,
            'teacher_name' => 'Guru Lain',
            'campus_unit' => 'Putra',
            'day_name' => $todayDayName,
            'jp_slot' => '5-6',
            'time_range' => '11:00 - 12:30',
            'jp_count' => 2,
            'category' => 'KEJURUAN',
            'room_name' => 'Lab 3',
        ]);

        // Guru melihat semua jadwal miliknya pada semua hari (hari ini + hari lain), tidak melihat guru lain
        $teacherRes = $this->actingAs($teacherUser)
            ->getJson('/presensi/mapel/records?per_page=50')
            ->assertOk()
            ->assertJsonPath('scope.mode', 'TEACHER_OWN')
            ->assertJsonPath('summary.total_schedules', 2);

        $teacherIds = collect($teacherRes->json('data'))->pluck('id')->all();
        $this->assertContains($todaySchedule->id, $teacherIds);
        $this->assertContains($otherDaySchedule->id, $teacherIds);
        $this->assertNotContains($otherTeacherSchedule->id, $teacherIds);

        // Guru bisa mengakses matrix jadwal miliknya di hari lain, tetapi tidak bisa mengakses jadwal guru lain
        $this->actingAs($teacherUser)
            ->getJson("/presensi/mapel/SCP-OTHERDAY/matrix?schedule_id={$otherDaySchedule->id}")
            ->assertOk()
            ->assertJsonPath('subject_info.scheduleId', $otherDaySchedule->id);

        $this->actingAs($teacherUser)
            ->getJson("/presensi/mapel/SCP-OTHERTEACHER/matrix?schedule_id={$otherTeacherSchedule->id}")
            ->assertOk()
            ->assertJsonPath('subject_info.scheduleId', null);

        // Admin tetap melihat semua jadwal
        $adminRes = $this->actingAs($adminUser)
            ->getJson('/presensi/mapel/records?per_page=50')
            ->assertOk()
            ->assertJsonPath('scope.mode', 'ALL');

        $adminIds = collect($adminRes->json('data'))->pluck('id')->all();
        $this->assertContains($todaySchedule->id, $adminIds);
        $this->assertContains($otherDaySchedule->id, $adminIds);
        $this->assertContains($otherTeacherSchedule->id, $adminIds);
    }
}
