<?php

namespace Tests\Feature;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\ClassStudent;
use App\Models\Major;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class LessonJournalAndBkFollowUpCrudTest extends TestCase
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

    public function test_lesson_journal_meeting_and_attendance_flow(): void
    {
        $user = User::factory()->create();
        $year = AcademicYear::query()->firstOrCreate(
            ['is_active' => true],
            ['name' => '2026/2027', 'is_active' => true],
        );
        $major = Major::query()->firstOrCreate(
            ['code' => 'PPLG-TEST'],
            ['name' => 'Pengembangan Perangkat Lunak', 'campus_scope' => 'Putra', 'head_name' => 'Kaprog Test', 'is_active' => true],
        );
        $class = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'XII-PPLG-TEST'],
            ['class_name' => 'XII PPLG TEST', 'academic_year_id' => $year->id, 'major_id' => $major->id, 'grade_level' => 12, 'campus_unit' => 'Putra', 'homeroom_teacher_name' => 'Wali Kelas Test'],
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
            ['name' => '2026/2027', 'is_active' => true],
        );
        $major = Major::query()->firstOrCreate(
            ['code' => 'PPLG-DRAFT'],
            ['name' => 'PPLG Draft Test', 'campus_scope' => 'Putra', 'head_name' => 'Kaprog Draft', 'is_active' => true],
        );
        $class = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'X-PPLG-DRAFT'],
            ['class_name' => 'X PPLG DRAFT', 'academic_year_id' => $year->id, 'major_id' => $major->id, 'grade_level' => 10, 'campus_unit' => 'Putra', 'homeroom_teacher_name' => 'Wali Draft'],
        );
        $subject = Subject::query()->firstOrCreate(
            ['subject_code' => 'PPLG-DRAFT-01'],
            ['subject_name' => 'Dasar Pemrograman Draft', 'major_id' => $major->id, 'subject_type' => 'KEJURUAN', 'weekly_hours' => 4, 'lead_teacher_name' => 'Guru Draft'],
        );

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
            ['name' => '2026/2027', 'is_active' => true],
        );
        $major = Major::query()->firstOrCreate(
            ['code' => 'PPLG-BK'],
            ['name' => 'PPLG BK Test', 'campus_scope' => 'Putra', 'head_name' => 'Kaprog BK Test', 'is_active' => true],
        );
        $class = SchoolClass::query()->firstOrCreate(
            ['class_code' => 'XI-PPLG-BK'],
            ['class_name' => 'XI PPLG BK', 'academic_year_id' => $year->id, 'major_id' => $major->id, 'grade_level' => 11, 'campus_unit' => 'Putra', 'homeroom_teacher_name' => 'Wali Kelas BK Test'],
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
}
