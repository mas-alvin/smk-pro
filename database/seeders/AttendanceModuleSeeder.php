<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceDevice;
use App\Models\AttendanceEvent;
use App\Models\AttendanceRule;
use App\Models\AutomaticAttendanceRule;
use App\Models\AutomaticAttendanceRulePerson;
use App\Models\NotificationLog;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\Semester;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AttendanceModuleSeeder extends Seeder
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

        $studentRule = AttendanceRule::query()->firstOrCreate(
            ['rule_code' => 'RULE-STUDENT-DEFAULT'],
            [
                'educational_unit_uuid' => null,
                'person_type' => 'STUDENT',
                'min_check_in' => '06:30:00',
                'on_time_end' => '07:00:00',
                'tolerance_end' => '07:15:00',
                'max_check_in' => '07:30:00',
                'min_check_out' => '15:00:00',
                'max_check_out' => '17:30:00',
                'night_curfew' => null,
                'debounce_seconds' => 15,
                'status' => 'ACTIVE',
            ],
        );

        AttendanceRule::query()->firstOrCreate(
            ['rule_code' => 'RULE-TEACHER-DEFAULT'],
            [
                'educational_unit_uuid' => null,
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
                'night_curfew' => null,
                'debounce_seconds' => 15,
                'status' => 'ACTIVE',
            ],
        );

        $students = Person::query()->where('person_type', 'STUDENT')->where('status', 'ACTIVE')->limit(6)->get();
        $teachers = Person::query()->where('person_type', 'TEACHER')->where('status', 'ACTIVE')->limit(3)->get();

        if (AutomaticAttendanceRule::query()->count() === 0 && $students->isNotEmpty()) {
            $autoRule1 = AutomaticAttendanceRule::query()->create([
                'activity' => 'Piket Tata Laksana Lab RPL & Bengkel Pagi',
                'days_json' => ['Senin', 'Rabu', 'Jumat'],
                'start_date' => now()->startOfMonth()->toDateString(),
                'end_date' => null,
                'is_forever' => true,
                'status_effect' => 'AUTO',
                'active' => true,
                'notes' => 'Petugas piket pagi otomatis tercatat hadir oleh sistem.',
            ]);

            foreach ($students->take(2) as $student) {
                AutomaticAttendanceRulePerson::query()->firstOrCreate([
                    'auto_rule_id' => $autoRule1->id,
                    'person_id' => $student->id,
                ]);
            }

            $autoRule2 = AutomaticAttendanceRule::query()->create([
                'activity' => 'Piket Gerbang & Kebersihan Asrama',
                'days_json' => ['Selasa', 'Kamis'],
                'start_date' => now()->startOfMonth()->toDateString(),
                'end_date' => now()->endOfMonth()->toDateString(),
                'is_forever' => false,
                'status_effect' => 'OFFICIAL_DUTY',
                'active' => true,
                'notes' => 'Jadwal piket mingguan santri mukim.',
            ]);

            if ($students->count() > 2) {
                AutomaticAttendanceRulePerson::query()->firstOrCreate([
                    'auto_rule_id' => $autoRule2->id,
                    'person_id' => $students->get(2)->id,
                ]);
            }
        }

        $devices = AttendanceDevice::query()->get();
        $today = now()->toDateString();

        if (Attendance::query()->count() === 0) {
            foreach ($students as $idx => $student) {
                $cred = PersonCredential::query()->where('person_id', $student->id)->first();
                $device = $devices->get($idx % max(1, $devices->count()));
                $checkInTime = now()->setTime(6, 42 + ($idx * 5), 0);
                $status = $idx % 4 === 2 ? 'LATE' : 'PRESENT';

                $event = AttendanceEvent::query()->create([
                    'event_uuid' => (string) Str::uuid(),
                    'person_id' => $student->id,
                    'credential_id' => $cred?->id,
                    'device_id' => $device?->id,
                    'event_type' => 'CHECK_IN',
                    'event_time' => $checkInTime,
                    'source' => 'RFID',
                    'validation_status' => 'VALID',
                    'reject_reason' => null,
                    'created_at' => $checkInTime,
                ]);

                Attendance::query()->firstOrCreate(
                    [
                        'person_id' => $student->id,
                        'attendance_date' => $today,
                        'educational_unit_uuid' => $student->educational_unit_uuid,
                    ],
                    [
                        'attendance_uuid' => (string) Str::uuid(),
                        'academic_year_id' => $year->id,
                        'semester_id' => $semester->id,
                        'attendance_date' => $today,
                        'first_check_in_event_id' => $event->id,
                        'attendance_rule_id' => $studentRule->id,
                        'first_check_in_at' => $checkInTime,
                        'attendance_status' => $status,
                        'verification_status' => 'VERIFIED',
                        'evaluated_at' => $checkInTime,
                        'notes' => $status === 'LATE' ? 'Terlambat tap gerbang pagi.' : 'Tap gerbang tepat waktu.',
                    ],
                );

                NotificationLog::query()->create([
                    'person_id' => $student->id,
                    'recipient_phone' => $student->guardian_phone ?: '081234567890',
                    'channel' => 'WHATSAPP',
                    'message_type' => $status === 'LATE' ? 'LATE' : 'TAP_IN',
                    'payload_summary' => "Ananda {$student->full_name} telah melakukan presensi masuk pukul {$checkInTime->format('H:i')} WIB.",
                    'status' => 'SENT',
                    'sent_at' => $checkInTime,
                    'created_at' => $checkInTime,
                ]);
            }

            foreach ($teachers as $idx => $teacher) {
                $checkInTime = now()->setTime(6, 50 + $idx, 0);
                Attendance::query()->firstOrCreate(
                    [
                        'person_id' => $teacher->id,
                        'attendance_date' => $today,
                        'educational_unit_uuid' => $teacher->educational_unit_uuid,
                    ],
                    [
                        'attendance_uuid' => (string) Str::uuid(),
                        'academic_year_id' => $year->id,
                        'semester_id' => $semester->id,
                        'attendance_date' => $today,
                        'first_check_in_at' => $checkInTime,
                        'attendance_status' => 'PRESENT',
                        'verification_status' => 'VERIFIED',
                        'evaluated_at' => $checkInTime,
                        'notes' => 'Hadir mengajar.',
                    ],
                );
            }
        }
    }
}
