<?php

namespace Tests\Feature;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceDevice;
use App\Models\AttendancePermission;
use App\Models\ClassStudent;
use App\Models\Major;
use App\Models\NotificationLog;
use App\Models\PermissionType;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\Semester;
use App\Models\Subject;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class MobilePortalApiTest extends TestCase
{
    use RefreshDatabase;

    private function seedStudentContext(): Person
    {
        $year = AcademicYear::query()->create([
            'uuid' => (string) Str::uuid(),
            'name' => '2026/2027',
            'start_date' => '2026-07-13',
            'end_date' => '2027-06-19',
            'is_active' => true,
            'status' => 'ACTIVE',
        ]);

        $semester = Semester::query()->create([
            'academic_year_id' => $year->id,
            'name' => 'GANJIL',
            'start_date' => '2026-07-13',
            'end_date' => '2026-12-20',
            'is_active' => true,
        ]);

        $major = Major::query()->create([
            'uuid' => (string) Str::uuid(),
            'code' => 'PPLG',
            'name' => 'Pengembangan Perangkat Lunak & Gim',
            'head_name' => 'Ahmad Fauzi, S.Kom., M.T.',
            'status' => 'ACTIVE',
        ]);

        $schoolClass = SchoolClass::query()->create([
            'class_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'class_code' => 'XII-RPL-A',
            'class_name' => 'XII RPL A',
            'grade_level' => 'XII',
            'campus_unit' => 'Putra',
            'homeroom_teacher_name' => 'Ahmad Fauzi, S.Kom., M.T.',
            'capacity' => 36,
            'students_count' => 1,
            'status' => 'ACTIVE',
        ]);

        $student = Person::query()->create([
            'central_user_uuid' => (string) Str::uuid(),
            'educational_unit_uuid' => '11111111-1111-4111-8111-111111111101',
            'unit_code' => 'UNIT-SMK-PA',
            'unit_placement' => 'Putra',
            'person_type' => 'STUDENT',
            'full_name' => 'Ahmad Raziqin',
            'gender' => 'L',
            'identity_number' => '0081234567',
            'status' => 'ACTIVE',
        ]);

        ClassStudent::query()->create([
            'academic_year_id' => $year->id,
            'class_id' => $schoolClass->id,
            'person_id' => $student->id,
            'start_date' => '2026-07-13',
            'enrollment_status' => 'ACTIVE',
        ]);

        AttendanceDevice::query()->create([
            'educational_unit_uuid' => '11111111-1111-4111-8111-111111111101',
            'device_code' => 'GATE-PA-01',
            'device_name' => 'Gerbang Utama Putra #01',
            'device_type' => 'RFID_GATE',
            'device_token_hash' => hash('sha256', 'GATE-PA-01'),
            'status' => 'ACTIVE',
        ]);

        Attendance::query()->create([
            'attendance_uuid' => (string) Str::uuid(),
            'person_id' => $student->id,
            'academic_year_id' => $year->id,
            'semester_id' => $semester->id,
            'educational_unit_uuid' => '11111111-1111-4111-8111-111111111101',
            'attendance_date' => today(),
            'first_check_in_at' => now()->setTime(6, 34, 12),
            'attendance_status' => 'PRESENT',
            'verification_status' => 'VERIFIED',
        ]);

        $subject = Subject::query()->create([
            'subject_code' => 'PPLG-WEB',
            'subject_name' => 'Pemrograman Web & API',
            'major_id' => $major->id,
            'subject_type' => 'KEJURUAN',
            'weekly_hours' => 6,
            'lead_teacher_name' => 'Ahmad Fauzi, S.Kom., M.T.',
            'status' => 'ACTIVE',
        ]);

        AcademicSchedule::query()->create([
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => $year->id,
            'class_id' => $schoolClass->id,
            'subject_id' => $subject->id,
            'teacher_name' => 'Ahmad Fauzi, S.Kom., M.T.',
            'campus_unit' => 'Putra',
            'day_name' => 'Kamis',
            'jp_slot' => 'JP 1-2',
            'time_range' => '07:30 - 08:40',
            'jp_count' => 2,
            'category' => 'KEJURUAN',
            'room_name' => 'Lab RPL 1',
            'status' => 'ACTIVE',
        ]);

        PermissionType::query()->create([
            'code' => 'SAKIT',
            'name' => 'Izin Sakit',
            'attendance_impact' => 'IZIN',
            'requires_attachment' => false,
            'free_gate' => true,
            'approver_role' => 'BK',
            'is_active' => true,
        ]);

        NotificationLog::query()->create([
            'person_id' => $student->id,
            'recipient_phone' => '081234567890',
            'channel' => 'WHATSAPP',
            'message_type' => 'GATE_ON_TIME',
            'payload_summary' => 'Ahmad Raziqin tap masuk pukul 06:34:12 WIB.',
            'status' => 'SENT',
            'sent_at' => now(),
            'created_at' => now(),
        ]);

        return $student;
    }

    public function test_mobile_login_sync_permission_and_agent_connect_to_smk_pro_database(): void
    {
        $this->seedStudentContext();

        // 1. Login dari mobile memakai NISN siswa nyata
        $loginRes = $this->postJson('/api/mobile/v1/auth/login', [
            'identifier' => '0081234567',
            'password' => 'siswa123',
            'provider' => 'credentials',
        ]);

        $loginRes->assertStatus(200)
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('portal.student.name', 'Ahmad Raziqin')
            ->assertJsonPath('portal.student.rombel', 'XII RPL A')
            ->assertJsonPath('portal.weekly_schedule.0.subject', 'Pemrograman Web & API');

        $token = (string) $loginRes->json('token');
        $this->assertNotEmpty($token);

        // 2. Pengajuan Izin dari mobile tersimpan langsung ke tabel attendance_permissions smk-pro
        $permRes = $this->withToken($token)->postJson('/api/mobile/v1/permissions', [
            'type_name' => 'Izin Sakit',
            'start_date' => '2026-12-18',
            'end_date' => '2026-12-18',
            'reason' => 'Demam tinggi dan perlu istirahat di rumah.',
            'attachment_name' => 'surat_dokter_raziqin.jpg',
        ]);

        $permRes->assertStatus(201)
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('portal.permissions.0.type', 'Izin Sakit')
            ->assertJsonPath('portal.permissions.0.status_label', 'Menunggu Persetujuan');

        $this->assertDatabaseHas('attendance_permissions', [
            'title' => 'Izin Sakit',
            'status' => 'SUBMITTED',
        ]);
        $this->assertSame(1, AttendancePermission::query()->count());

        // 3. Chatbot Amt Agent menjawab berdasarkan data DB real-time
        $agentRes = $this->withToken($token)->postJson('/api/mobile/v1/agent/ask', [
            'query' => 'Status absen hari ini',
        ]);

        $agentRes->assertStatus(200)
            ->assertJsonPath('status', 'ok');
        $this->assertStringContainsString('Ahmad Raziqin', (string) $agentRes->json('reply'));
        $this->assertStringContainsString('Gerbang Utama Putra #01', (string) $agentRes->json('reply'));
    }
}
