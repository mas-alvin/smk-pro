<?php

namespace Database\Seeders;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\BkFollowUp;
use App\Models\ClassStudent;
use App\Models\JournalAttendance;
use App\Models\LessonMeeting;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\Semester;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class LessonJournalAndBkSeeder extends Seeder
{
    public function run(): void
    {
        $year = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::query()->first();

        if (! $year) {
            return;
        }

        $semester = Semester::query()->where('academic_year_id', $year->id)->where('is_active', true)->first()
            ?? Semester::query()->firstOrCreate(
                ['academic_year_id' => $year->id, 'name' => 'GANJIL'],
                ['start_date' => '2026-07-13', 'end_date' => '2026-12-19', 'is_active' => true],
            );

        $schedules = AcademicSchedule::query()->limit(3)->get();
        $teacher = Person::query()->where('person_type', 'TEACHER')->where('status', 'ACTIVE')->first();

        if (LessonMeeting::query()->count() === 0 && $teacher) {
            foreach ($schedules as $schedule) {
                $meeting = LessonMeeting::query()->create([
                    'meeting_uuid' => (string) Str::uuid(),
                    'schedule_id' => $schedule->id,
                    'class_id' => $schedule->class_id,
                    'subject_id' => $schedule->subject_id,
                    'teacher_person_id' => $schedule->teacher_person_id ?? $teacher->id,
                    'meeting_number' => 1,
                    'meeting_date' => now()->toDateString(),
                    'journal_topic' => 'Pengenalan Materi & Kontrak Belajar Semester Ganjil',
                    'learning_objective' => 'Siswa memahami capaian pembelajaran dan alur praktikum.',
                    'status' => 'FINALIZED',
                ]);

                $students = ClassStudent::query()
                    ->where('class_id', $schedule->class_id)
                    ->limit(8)
                    ->get();

                foreach ($students as $cs) {
                    JournalAttendance::query()->create([
                        'lesson_meeting_id' => $meeting->id,
                        'person_id' => $cs->person_id,
                        'recommended_status' => 'PRESENT',
                        'final_status' => 'HADIR',
                        'is_overridden' => false,
                        'verified_by_person_id' => $teacher->id,
                        'verified_at' => now(),
                    ]);
                }
            }
        }

        if (BkFollowUp::query()->count() === 0 && $teacher) {
            $students = Person::query()->where('person_type', 'STUDENT')->where('status', 'ACTIVE')->limit(3)->get();
            $defaultClass = SchoolClass::query()->first();

            foreach ($students as $idx => $student) {
                $classId = ClassStudent::query()->where('person_id', $student->id)->value('class_id') ?? $defaultClass?->id;
                if (! $classId) {
                    continue;
                }

                BkFollowUp::query()->create([
                    'follow_up_uuid' => (string) Str::uuid(),
                    'student_person_id' => $student->id,
                    'counselor_person_id' => $teacher->id,
                    'class_id' => $classId,
                    'academic_year_id' => $year->id,
                    'semester_id' => $semester->id,
                    'risk_level' => $idx === 0 ? 'CRITICAL' : ($idx === 1 ? 'WARNING' : 'SAFE'),
                    'action_type' => $idx === 0 ? 'Panggilan Orang Tua / Wali' : 'Konseling Individu',
                    'alpha_count' => $idx === 0 ? 4 : 1,
                    'consecutive_alpha' => $idx === 0 ? 2 : 0,
                    'late_count' => $idx + 1,
                    'notes' => 'Tindak lanjut presensi dan kedisiplinan bersama wali kelas.',
                    'followed_up_at' => now(),
                ]);
            }
        }
    }
}
