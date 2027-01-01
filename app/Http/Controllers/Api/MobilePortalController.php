<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicCalendarEvent;
use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceDevice;
use App\Models\AttendanceEvent;
use App\Models\AttendancePermission;
use App\Models\AttendanceRule;
use App\Models\BkFollowUp;
use App\Models\HomeroomAssignment;
use App\Models\JournalAttendance;
use App\Models\JournalLabel;
use App\Models\LessonMeeting;
use App\Models\Major;
use App\Models\NotificationLog;
use App\Models\PermissionType;
use App\Models\Person;
use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\SchoolClass;
use App\Models\Semester;
use App\Models\StudentPoint;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\AttendancePermissionService;
use App\Services\LessonJournalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class MobilePortalController extends Controller
{
    public function __construct(
        private readonly AttendancePermissionService $permissionService,
        private readonly LessonJournalService $journalService,
    ) {}

    public function login(Request $request): JsonResponse
    {
        $provider = strtolower(trim((string) ($request->input('provider') ?: $request->input('mode', 'credentials'))));
        $identifier = trim((string) $request->input('identifier', ''));
        $password = trim((string) $request->input('password', ''));
        $email = trim((string) $request->input('email', ''));

        if ($provider === 'google') {
            $resolved = $this->resolveGoogleAccount($email);
            if (! $resolved) {
                return response()->json([
                    'message' => 'Akun Google tidak terdaftar sebagai civitas maupun operator aktif di SMK Pro.',
                ], 404);
            }

            return $this->buildAuthSuccessResponse(
                $resolved['person'],
                $resolved['user'],
                $resolved['role'],
                $resolved['dc_user'] ?? null,
                true,
            );
        }

        if ($identifier === '') {
            return response()->json([
                'message' => 'Email, username, NISN, atau NIP wajib diisi.',
            ], 422);
        }

        if (strlen($password) < 4) {
            return response()->json([
                'message' => 'Kata sandi minimal 4 karakter.',
            ], 422);
        }

        $account = $this->authenticateSingleDoorCredentials($identifier, $password);
        if (! $account) {
            return response()->json([
                'message' => 'Email / username / NISN / NIP atau kata sandi tidak sesuai.',
            ], 401);
        }

        return $this->buildAuthSuccessResponse(
            $account['person'],
            $account['user'],
            $account['role'],
            $account['dc_user'] ?? null,
            true,
        );
    }

    public function me(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi token mobile tidak valid atau kedaluwarsa.'], 401);
        }

        return $this->buildAuthSuccessResponse(
            $ctx['person'],
            $ctx['user'],
            $ctx['role'],
            null,
            false,
        );
    }

    public function portal(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi token mobile tidak valid atau kedaluwarsa.'], 401);
        }

        return $this->buildAuthSuccessResponse(
            $ctx['person'],
            $ctx['user'],
            $ctx['role'],
            null,
            false,
        );
    }

    public function operationsOverview(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'staff', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi operasional tidak valid.'], 401);
        }

        $caps = $this->resolvePortalCapabilities($ctx['person'], $ctx['user'], $ctx['role']);
        if (
            ! ($caps['can_view_school_analytics'] ?? false)
            && ! ($caps['can_view_live_gate_feed'] ?? false)
            && ! ($caps['can_manage_permits'] ?? false)
        ) {
            return response()->json(['message' => 'Akun ini tidak memiliki akses pemantauan sekolah.'], 403);
        }

        $payload = $this->buildOperationsPortalPayload($ctx['person'], $ctx['user'], $ctx['role'], $caps);

        return response()->json([
            'status' => 'ok',
            'role' => $ctx['role'],
            'capabilities' => $caps,
            'synced_at' => now('Asia/Jakarta')->format('H:i').' WIB',
            'operations' => $payload,
        ]);
    }

    public function decidePermission(Request $request, AttendancePermission $permission): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'staff', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi token mobile tidak valid.'], 401);
        }

        $caps = $this->resolvePortalCapabilities($ctx['person'], $ctx['user'], $ctx['role']);
        if (! ($caps['can_manage_permits'] ?? false)) {
            return response()->json(['message' => 'Anda tidak memiliki izin untuk memverifikasi perizinan siswa.'], 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['APPROVED', 'REJECTED'])],
            'notes' => ['nullable', 'string', 'max:500'],
            'free_gate' => ['nullable', 'boolean'],
        ]);

        $actorName = $ctx['person']?->full_name ?? $ctx['user']?->name ?? 'Operator Mobile';
        $this->permissionService->decide($permission, $validated, $actorName);

        $operations = $this->buildOperationsPortalPayload($ctx['person'], $ctx['user'], $ctx['role'], $caps);

        return response()->json([
            'status' => 'ok',
            'message' => $validated['status'] === 'APPROVED'
                ? 'Pengajuan izin disetujui dan disinkronkan ke presensi.'
                : 'Pengajuan izin ditolak.',
            'synced_at' => now('Asia/Jakarta')->format('H:i').' WIB',
            'operations' => $operations,
        ]);
    }

    public function profile(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi token mobile tidak valid.'], 401);
        }

        $caps = $this->resolvePortalCapabilities($ctx['person'], $ctx['user'], $ctx['role']);

        return response()->json([
            'status' => 'ok',
            'role' => $ctx['role'],
            'capabilities' => $caps,
            'profile' => $this->buildDetailedProfile($ctx['person'], $ctx['user'], $caps),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi token mobile tidak valid.'], 401);
        }

        /** @var Person|null $person */
        $person = $ctx['person'];
        /** @var User|null $user */
        $user = $ctx['user'];

        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:160'],
            'gender' => ['nullable', Rule::in(['L', 'P'])],
            'birth_place' => ['nullable', 'string', 'max:120'],
            'birth_date' => ['nullable', 'string', 'max:32'],
            'religion' => ['nullable', 'string', 'max:40'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
            'education' => ['nullable', 'string', 'max:120'],
            'guardian_name' => ['nullable', 'string', 'max:140'],
            'guardian_relation' => ['nullable', 'string', 'max:60'],
            'guardian_job' => ['nullable', 'string', 'max:100'],
            'guardian_phone' => ['nullable', 'string', 'max:30'],
            'bio' => ['nullable', 'string', 'max:500'],
            'photo_base64' => ['nullable', 'string'],
        ]);

        $photoValue = null;
        if (! empty($validated['photo_base64']) && str_starts_with((string) $validated['photo_base64'], 'data:image/')) {
            $photoValue = (string) $validated['photo_base64'];
        } elseif ($request->hasFile('avatar')) {
            $stored = $request->file('avatar')->store('avatars', 'public');
            $photoValue = '/storage/'.$stored;
        }

        $birthDate = null;
        if (! empty($validated['birth_date'])) {
            try {
                $birthDate = $this->parseDateString((string) $validated['birth_date'])->toDateString();
            } catch (\Throwable) {
                $birthDate = null;
            }
        }

        DB::transaction(function () use ($person, $user, $validated, $photoValue, $birthDate): void {
            if ($person) {
                $personUpdates = [
                    'full_name' => trim($validated['full_name']),
                ];
                if (! empty($validated['gender'])) {
                    $personUpdates['gender'] = $this->normalizeGender((string) $validated['gender']);
                }
                if (array_key_exists('guardian_phone', $validated)) {
                    $personUpdates['guardian_phone'] = $validated['guardian_phone'];
                }
                $person->update($personUpdates);

                if ($person->person_type === 'STUDENT') {
                    $studentPayload = [
                        'birth_place' => $validated['birth_place'] ?? null,
                        'birth_date' => $birthDate,
                        'religion' => $this->normalizeReligion($validated['religion'] ?? 'Islam'),
                        'phone' => $validated['phone'] ?? null,
                        'address' => $validated['address'] ?? null,
                        'guardian_name' => $validated['guardian_name'] ?? null,
                        'guardian_relation' => $validated['guardian_relation'] ?? null,
                        'guardian_job' => $validated['guardian_job'] ?? null,
                    ];
                    if ($photoValue !== null) {
                        $studentPayload['photo'] = $photoValue;
                    }
                    $person->studentProfile()->updateOrCreate(['person_id' => $person->id], $studentPayload);
                } elseif ($person->person_type === 'TEACHER') {
                    $teacherPayload = [
                        'phone' => $validated['phone'] ?? null,
                        'birth_place' => $validated['birth_place'] ?? null,
                        'birth_date' => $birthDate,
                        'education' => $validated['education'] ?? null,
                        'address' => $validated['address'] ?? null,
                    ];
                    if ($photoValue !== null) {
                        $teacherPayload['photo'] = $photoValue;
                    }
                    $person->teacherProfile()->updateOrCreate(['person_id' => $person->id], $teacherPayload);
                } else {
                    $staffPayload = [
                        'phone' => $validated['phone'] ?? null,
                    ];
                    if (Schema::hasColumn('staff_profiles', 'photo')) {
                        $staffPayload['birth_place'] = $validated['birth_place'] ?? null;
                        $staffPayload['birth_date'] = $birthDate;
                        $staffPayload['education'] = $validated['education'] ?? null;
                        $staffPayload['address'] = $validated['address'] ?? null;
                        if ($photoValue !== null) {
                            $staffPayload['photo'] = $photoValue;
                        }
                    }
                    $person->staffProfile()->updateOrCreate(['person_id' => $person->id], $staffPayload);
                }
            }

            if ($user) {
                $userUpdates = [
                    'name' => trim($validated['full_name']),
                    'phone' => $validated['phone'] ?? $user->phone,
                    'bio' => $validated['bio'] ?? $user->bio,
                ];
                if ($photoValue !== null) {
                    $userUpdates['avatar_path'] = $photoValue;
                }
                $user->update($userUpdates);
            }
        });

        $freshPerson = $person?->fresh();
        $freshUser = $user?->fresh();

        if ($freshPerson) {
            $this->syncBiodataToDatacenter($freshPerson, $freshUser, $validated, $birthDate);
        } elseif ($freshUser) {
            try {
                DB::connection('datacenter')
                    ->table('users')
                    ->whereRaw('LOWER(email) = ?', [strtolower((string) $freshUser->email)])
                    ->update([
                        'name' => trim((string) $validated['full_name']),
                        'updated_at' => now(),
                    ]);
            } catch (\Throwable) {
            }
        }

        $caps = $this->resolvePortalCapabilities($freshPerson, $freshUser, $ctx['role']);

        return response()->json([
            'status' => 'ok',
            'role' => $ctx['role'],
            'capabilities' => $caps,
            'message' => 'Biodata & profil berhasil diperbarui.',
            'synced_at' => now('Asia/Jakarta')->format('H:i').' WIB',
            'profile' => $this->buildDetailedProfile($freshPerson, $freshUser, $caps),
            'portal' => $this->buildDynamicPortalPayload($freshPerson, $freshUser, $ctx['role'], $caps),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request);
        if (! $ctx || ! $ctx['user']) {
            return response()->json([
                'message' => 'Akun ini terhubung via identitas sekolah. Ubah password melalui Portal Akun SSO.',
            ], 422);
        }

        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        /** @var User $user */
        $user = $ctx['user'];
        if (! $this->verifyPasswordAgainstUserOrDatacenter($validated['current_password'], $user)) {
            return response()->json(['message' => 'Kata sandi saat ini tidak sesuai.'], 422);
        }

        $newHash = Hash::make($validated['password']);
        $user->update(['password' => $newHash]);

        try {
            DB::connection('datacenter')
                ->table('users')
                ->whereRaw('LOWER(email) = ?', [strtolower((string) $user->email)])
                ->update([
                    'password' => $newHash,
                    'updated_at' => now(),
                ]);
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => 'ok',
            'message' => 'Kata sandi berhasil diperbarui.',
        ]);
    }

    public function teacherPortal(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi pendidik tidak valid.'], 401);
        }

        $caps = $this->resolvePortalCapabilities($ctx['person'], $ctx['user'], $ctx['role']);

        return response()->json([
            'status' => 'ok',
            'role' => $ctx['role'],
            'capabilities' => $caps,
            'synced_at' => now('Asia/Jakarta')->format('H:i').' WIB',
            'portal' => $this->buildTeacherPortalPayload($ctx['person'], $ctx['user'], $caps),
        ]);
    }

    public function teacherSchedules(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi pendidik tidak valid.'], 401);
        }

        $result = $this->journalService->getSchedules(
            $request->only(['per_page', 'search', 'campus', 'major']),
            $ctx['user'],
            [],
        );
        $paginator = $result['paginator'];

        $items = collect($paginator->items())->map(fn (object $s): array => [
            'id' => $s->id,
            'subject_code' => $s->subject_code ?? null,
            'subject_name' => $s->subject_name ?? null,
            'major_code' => $s->major_code ?? 'Umum',
            'category' => ($s->subject_type ?? 'MAPEL').' • '.($s->weekly_hours ?? $s->jp_count ?? 2).' JP',
            'class_name' => $s->class_name ?? null,
            'students_count' => (int) ($s->students_count ?? 0),
            'teacher_name' => $s->teacher_name,
            'campus_unit' => $s->campus_unit,
            'day_name' => $s->day_name,
            'time_range' => $s->time_range,
            'room_name' => $s->room_name,
            'meetings_count' => (int) ($s->lesson_meetings_count ?? 0),
        ])->all();

        return response()->json([
            'status' => 'ok',
            'data' => $items,
            'summary' => $result['summary'],
        ]);
    }

    public function teacherSubjectMatrix(Request $request, string $code): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi pendidik tidak valid.'], 401);
        }

        $scheduleId = $request->filled('schedule_id') ? (int) $request->integer('schedule_id') : null;

        return response()->json($this->journalService->getSubjectMatrix(
            $code,
            $scheduleId,
            $ctx['user']?->id ?? $ctx['person']?->id ?? 1,
            $ctx['user'],
            [],
        ));
    }

    public function teacherMeetingDetail(Request $request, string $code, int $meeting): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi pendidik tidak valid.'], 401);
        }

        $scheduleId = $request->filled('schedule_id') ? (int) $request->integer('schedule_id') : null;

        return response()->json($this->journalService->getMeetingDetail(
            $code,
            $meeting,
            $scheduleId,
            $ctx['user']?->id ?? $ctx['person']?->id ?? 1,
        ));
    }

    public function teacherSaveMeeting(Request $request, string $code, int $meeting): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi pendidik tidak valid.'], 401);
        }

        $validated = $request->validate([
            'schedule_id' => ['nullable', 'integer', 'exists:academic_schedules,id'],
            'meeting_date' => ['nullable', 'date'],
            'journal_topic' => ['nullable', 'string', 'max:255'],
            'learning_objective' => ['nullable', 'string', 'max:1000'],
            'finalize' => ['nullable', 'boolean'],
            'entries' => ['required', 'array', 'min:1'],
            'entries.*.person_id' => ['required', 'integer', 'exists:people,id'],
            'entries.*.final_status' => ['required', Rule::in(['HADIR', 'IZIN', 'SAKIT', 'ALPA'])],
            'entries.*.label_ids' => ['nullable', 'array'],
        ]);

        $result = $this->journalService->saveOrCreateMeetingAttendance(
            $code,
            $meeting,
            $validated,
            $ctx['user']?->id ?? $ctx['person']?->id ?? 1,
        );

        return response()->json([
            'status' => 'ok',
            'message' => 'Presensi jurnal pertemuan berhasil disimpan.',
            'meeting_id' => $result['meeting_id'],
            'meeting_status' => $result['status'],
        ]);
    }

    public function teacherResetMeeting(Request $request, string $code, int $meeting): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi pendidik tidak valid.'], 401);
        }

        $scheduleId = $request->filled('schedule_id') ? (int) $request->integer('schedule_id') : null;
        $result = $this->journalService->resetMeetingAttendance($code, $meeting, $scheduleId);

        return response()->json([
            'status' => 'ok',
            'message' => "Absensi pertemuan ke-{$meeting} berhasil di-reset.",
            'data' => $result,
        ]);
    }

    public function teacherStoreLabel(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi pendidik tidak valid.'], 401);
        }

        $validated = $request->validate([
            'schedule_id' => ['required', 'integer', 'exists:academic_schedules,id'],
            'name' => ['required', 'string', 'max:80'],
            'severity' => ['required', Rule::in(JournalLabel::SEVERITIES)],
        ]);

        $label = $this->journalService->createLabel(
            $ctx['user']?->id ?? $ctx['person']?->id ?? 1,
            (int) $validated['schedule_id'],
            $validated['name'],
            $validated['severity'],
        );

        return response()->json([
            'status' => 'ok',
            'message' => 'Label khusus berhasil ditambahkan.',
            'data' => $label,
        ], 201);
    }

    public function teacherDestroyLabel(Request $request, JournalLabel $label): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi pendidik tidak valid.'], 401);
        }

        $this->journalService->deleteLabel($ctx['user']?->id ?? $ctx['person']?->id ?? 1, $label);

        return response()->json(['status' => 'ok', 'message' => 'Label berhasil dihapus.']);
    }

    public function teacherSyncLabels(Request $request, string $code, int $meeting): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi pendidik tidak valid.'], 401);
        }

        $validated = $request->validate([
            'schedule_id' => ['nullable', 'integer', 'exists:academic_schedules,id'],
            'person_id' => ['required', 'integer', 'exists:people,id'],
            'label_ids' => ['present', 'array'],
            'label_ids.*' => ['integer'],
        ]);

        $labels = $this->journalService->syncStudentLabelsForMeeting(
            $code,
            $meeting,
            isset($validated['schedule_id']) ? (int) $validated['schedule_id'] : null,
            (int) $validated['person_id'],
            $validated['label_ids'],
            $ctx['user']?->id ?? $ctx['person']?->id ?? 1,
        );

        return response()->json([
            'status' => 'ok',
            'message' => 'Label siswa diperbarui.',
            'labels' => $labels,
        ]);
    }

    public function teacherLabelRecap(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi pendidik tidak valid.'], 401);
        }

        return response()->json($this->journalService->getLabelRecap(
            $ctx['user'],
            [],
            $request->only(['search', 'severity', 'class_id', 'schedule_id', 'label_id']),
        ));
    }

    public function teacherDailyAttendance(Request $request): JsonResponse
    {
        $ctx = $this->authenticateContext($request, ['teacher', 'staff', 'admin']);
        if (! $ctx) {
            return response()->json(['message' => 'Sesi akun tidak valid.'], 401);
        }

        if (! $ctx['person']) {
            return response()->json(['status' => 'ok', 'data' => []]);
        }

        $logs = Attendance::query()
            ->with(['firstCheckInEvent.device:id,device_name'])
            ->where('person_id', $ctx['person']->id)
            ->orderByDesc('attendance_date')
            ->limit(31)
            ->get()
            ->map(fn (Attendance $att): array => [
                'date_label' => $att->attendance_date?->locale('id')->translatedFormat('l, d M Y') ?? '-',
                'status' => match ($att->attendance_status) {
                    'LATE' => 'terlambat',
                    'IZIN', 'LEAVE', 'EXCUSED' => 'izin',
                    'SAKIT', 'SICK' => 'sakit',
                    'ALPHA', 'ABSENT' => 'alpa',
                    default => 'hadir',
                },
                'tap_in_wib' => $att->first_check_in_at
                    ? $att->first_check_in_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
                    : '-',
                'tap_out_wib' => $att->last_check_out_at
                    ? $att->last_check_out_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
                    : '-',
                'gate_name' => $att->firstCheckInEvent?->device?->device_name ?? 'Gerbang Utama',
                'note' => $att->notes ?: 'Tercatat otomatis oleh sistem gerbang SMK Pro',
            ])
            ->values()
            ->all();

        return response()->json(['status' => 'ok', 'data' => $logs]);
    }

    public function storePermission(Request $request): JsonResponse
    {
        $student = $this->authenticateBearer($request);
        if (! $student) {
            return response()->json(['message' => 'Sesi token mobile tidak valid.'], 401);
        }

        $validated = $request->validate([
            'permission_type_id' => ['nullable', 'integer'],
            'type_name' => ['nullable', 'string', 'max:120'],
            'start_date' => ['required', 'string', 'max:32'],
            'end_date' => ['nullable', 'string', 'max:32'],
            'reason' => ['required', 'string', 'min:4', 'max:1000'],
            'attachment_name' => ['nullable', 'string', 'max:255'],
            'attachment_base64' => ['nullable', 'string'],
        ]);

        $type = null;
        if (! empty($validated['permission_type_id'])) {
            $type = PermissionType::query()
                ->where('is_active', true)
                ->find((int) $validated['permission_type_id']);
        }

        if (! $type && ! empty($validated['type_name'])) {
            $needle = strtolower(trim((string) $validated['type_name']));
            $allTypes = PermissionType::query()->where('is_active', true)->orderBy('id')->get();
            foreach ($allTypes as $candidate) {
                $candLower = strtolower($candidate->name);
                if (str_contains($candLower, $needle) || str_contains($needle, $candLower)) {
                    $type = $candidate;
                    break;
                }
                if (str_contains($needle, 'sakit') && str_contains($candLower, 'sakit')) {
                    $type = $candidate;
                    break;
                }
                if (str_contains($needle, 'keluarga') && (str_contains($candLower, 'izin') || str_contains($candLower, 'keluarga'))) {
                    $type = $candidate;
                    break;
                }
            }
            $type ??= $allTypes->first();
        }

        $type ??= PermissionType::query()->where('is_active', true)->orderBy('id')->first();

        if (! $type) {
            $type = PermissionType::query()->create([
                'code' => 'SAKIT',
                'name' => trim((string) ($validated['type_name'] ?? 'Izin Sakit')),
                'attendance_impact' => 'IZIN',
                'requires_attachment' => false,
                'free_gate' => true,
                'approver_role' => 'BK',
                'is_active' => true,
            ]);
        }

        $startAt = $this->parseDateString((string) $validated['start_date'])->startOfDay()->addHours(7);
        $endSource = (string) ($validated['end_date'] ?? $validated['start_date']);
        $endAt = $this->parseDateString($endSource)->endOfDay();

        $attachment = trim((string) ($validated['attachment_name'] ?? ''));
        $reasonText = trim((string) $validated['reason']);
        $uploadedFile = null;
        $storedPath = null;
        $storedName = $attachment !== '' ? $attachment : null;

        if (AttendancePermissionService::hasAttachmentColumns()) {
            if ($request->hasFile('attachment')) {
                $uploadedFile = $request->file('attachment');
            } elseif (! empty($validated['attachment_base64'])) {
                $savedBase64 = AttendancePermissionService::storeBase64Attachment(
                    (string) $validated['attachment_base64'],
                    $attachment,
                );
                $storedPath = $savedBase64['path'];
                $storedName = $savedBase64['name'] ?? $storedName;
            }
        }

        $created = $this->permissionService->create([
            'person_ids' => [$student->id],
            'permission_type_id' => $type->id,
            'title' => trim((string) ($validated['type_name'] ?: $type->name)),
            'reason' => $reasonText,
            'start_at' => $startAt->toDateTimeString(),
            'end_at' => $endAt->toDateTimeString(),
            'scope_type' => 'FULL_DAY',
            'free_gate' => (bool) $type->free_gate,
        ], $student->full_name.' (Mobile Wali)', $uploadedFile);

        if (AttendancePermissionService::hasAttachmentColumns() && $storedPath !== null && isset($created['record'])) {
            $created['record']->update([
                'attachment_name' => $storedName,
                'attachment_path' => $storedPath,
            ]);
        }

        return response()->json([
            'status' => 'ok',
            'message' => 'Pengajuan izin berhasil tersimpan di sistem SMK Pro.',
            'synced_at' => now('Asia/Jakarta')->format('H:i').' WIB',
            'portal' => $this->buildPortalPayload($student->fresh()),
        ], 201);
    }

    public function permissionAttachment(Request $request, AttendancePermission $permission): BinaryFileResponse
    {
        if (! Schema::hasColumn('attendance_permissions', 'attachment_path')) {
            abort(404, 'Lampiran belum tersedia.');
        }

        $path = ltrim((string) ($permission->attachment_path ?? ''), '/');
        if ($path === '' || ! Storage::disk('public')->exists($path)) {
            abort(404, 'File lampiran tidak ditemukan.');
        }

        $expectedSig = AttendancePermissionService::signedAttachmentSignature($permission);
        $providedSig = (string) $request->query('sig', '');
        if ($providedSig === '' || ! hash_equals($expectedSig, $providedSig)) {
            abort(403, 'Tanda tangan akses lampiran tidak valid.');
        }

        $downloadName = trim((string) ($permission->attachment_name ?: basename($path)));
        $safeFilename = str_replace(['"', "\r", "\n"], '', $downloadName) ?: 'lampiran';

        return response()->file(Storage::disk('public')->path($path), [
            'Content-Disposition' => 'inline; filename="'.$safeFilename.'"',
            'Cache-Control' => 'private, max-age=3600',
        ]);
    }

    public function askAgent(Request $request): JsonResponse
    {
        $student = $this->authenticateBearer($request);
        if (! $student) {
            return response()->json(['message' => 'Sesi token mobile tidak valid.'], 401);
        }

        $validated = $request->validate([
            'query' => ['required', 'string', 'min:1', 'max:500'],
        ]);

        $payload = $this->buildPortalPayload($student);
        $studentInfo = $payload['student'];
        $q = strtolower(trim((string) $validated['query']));

        if (str_contains($q, 'absen') || str_contains($q, 'hadir') || str_contains($q, 'gerbang')) {
            $rule = AttendanceRule::query()->where('person_type', 'STUDENT')->where('status', 'ACTIVE')->first();
            $minIn = $rule ? substr((string) $rule->min_check_in, 0, 5) : '06:30';
            $onTimeEnd = $rule ? substr((string) $rule->on_time_end, 0, 5) : '07:00';
            $tolEnd = $rule ? substr((string) $rule->tolerance_end, 0, 5) : '07:15';
            $reply = "Status {$studentInfo['name']} hari ini: {$studentInfo['today_status']} ({$studentInfo['today_time_wib']}) di {$studentInfo['gate_name']}. Aturan gerbang SMK Pro: buka {$minIn} WIB, tepat waktu s/d {$onTimeEnd} WIB, toleransi {$tolEnd} WIB.";
        } elseif (str_contains($q, 'nilai') || str_contains($q, 'rapor')) {
            $reply = "Ringkasan capaian {$studentInfo['name']} ({$studentInfo['semester']} {$studentInfo['academic_year']}): rata-rata {$studentInfo['gpa']} ({$studentInfo['competency_predicate']}), poin prestasi +{$studentInfo['achievement_points']}, pelanggaran {$studentInfo['violation_points']}.";
        } elseif (str_contains($q, 'jadwal') || str_contains($q, 'mapel')) {
            $schedules = array_slice($payload['weekly_schedule'], 0, 2);
            if ($schedules !== []) {
                $parts = array_map(
                    fn (array $s): string => "{$s['subject']} ({$s['day']} {$s['time_range']})",
                    $schedules,
                );
                $reply = "Jadwal terdata kelas {$studentInfo['rombel']}: ".implode(', ', $parts).'. Buka menu Akademik -> Jadwal untuk jadwal lengkap pekan ini.';
            } else {
                $reply = "Belum ada slot jadwal pelajaran aktif untuk rombel {$studentInfo['rombel']}.";
            }
        } elseif (str_contains($q, 'izin') || str_contains($q, 'sakit')) {
            $pending = collect($payload['permissions'])->where('current_step', '<', 2)->count();
            $reply = "Anda memiliki {$pending} pengajuan izin dalam proses verifikasi. Gunakan tombol Ajukan Izin untuk mengirim langsung ke Wali Kelas ({$studentInfo['homeroom_teacher']}) dan Guru BK ({$studentInfo['bk_counselor']}).";
        } else {
            $reply = "Data terbaru {$studentInfo['name']} ({$studentInfo['rombel']}): kehadiran {$studentInfo['attendance_percent']} ({$studentInfo['present_days_count']}/{$studentInfo['effective_days_count']} hari), poin prestasi +{$studentInfo['achievement_points']}.";
        }

        return response()->json([
            'status' => 'ok',
            'reply' => $reply,
            'timestamp_wib' => now('Asia/Jakarta')->format('H:i').' WIB',
        ]);
    }

    public function confirmNotification(Request $request, string $id): JsonResponse
    {
        $student = $this->authenticateBearer($request);
        if (! $student) {
            return response()->json(['message' => 'Sesi token mobile tidak valid.'], 401);
        }

        if (str_starts_with($id, 'bk_')) {
            $bkId = (int) substr($id, 3);
            $bk = BkFollowUp::query()->where('student_person_id', $student->id)->find($bkId);
            if ($bk) {
                $note = (string) ($bk->notes ?? '');
                if (! str_contains($note, '[Dikonfirmasi Wali Mobile]')) {
                    $bk->update(['notes' => trim($note.' [Dikonfirmasi Wali Mobile]')]);
                }
            }
        } elseif (str_starts_with($id, 'notif_') || str_starts_with($id, 'perm_notif_')) {
            $confirmed = Cache::get('mobile_confirmed_notifs_'.$student->id, []);
            if (! is_array($confirmed)) {
                $confirmed = [];
            }
            if (! in_array($id, $confirmed, true)) {
                $confirmed[] = $id;
                Cache::forever('mobile_confirmed_notifs_'.$student->id, $confirmed);
            }
        }

        return response()->json([
            'status' => 'ok',
            'synced_at' => now('Asia/Jakarta')->format('H:i').' WIB',
            'portal' => $this->buildPortalPayload($student->fresh()),
        ]);
    }

    private function resolvePhotoUrl(?string $photo): ?string
    {
        $raw = trim((string) $photo);
        if ($raw === '') {
            return null;
        }
        if (str_starts_with($raw, 'data:image/') || str_starts_with($raw, 'http://') || str_starts_with($raw, 'https://')) {
            return $raw;
        }
        if (str_starts_with($raw, '/storage/')) {
            return url($raw);
        }

        return asset('storage/'.ltrim($raw, '/'));
    }

    private function authenticateSingleDoorCredentials(string $identifier, string $password): ?array
    {
        $clean = strtolower(trim($identifier));
        if ($clean === '') {
            return null;
        }

        $dcUser = $this->findDatacenterUserByIdentifier($clean);
        $localUser = User::query()
            ->whereRaw('LOWER(email) = ?', [$clean])
            ->orWhereRaw('LOWER(TRIM(name)) = ?', [$clean])
            ->first();

        $person = $this->resolvePersonForLogin($identifier, $clean, $dcUser);

        if ($person && ! $dcUser) {
            $dcUser = $this->resolveDatacenterUserForPerson($person);
        }

        if (! $localUser && $dcUser) {
            $localUser = User::query()
                ->whereRaw('LOWER(email) = ?', [strtolower(trim((string) $dcUser->email))])
                ->first();
        }
        if (! $localUser && $person) {
            $localUser = $this->resolveUserForPerson($person, $dcUser?->email ?? $clean);
        }

        $hasUserAccount = $localUser !== null || $dcUser !== null;
        if ($hasUserAccount) {
            $localMatch = $localUser && $localUser->password && Hash::check($password, (string) $localUser->password);
            $dcMatch = $dcUser && ! empty($dcUser->password) && Hash::check($password, (string) $dcUser->password);

            if (! $localMatch && ! $dcMatch) {
                return null;
            }

            if ($dcUser && ($localUser === null || ($dcMatch && ! $localMatch))) {
                $localUser = $this->syncLocalUserFromDatacenter($dcUser, $person);
            }
        } elseif (! $person || $person->person_type !== 'STUDENT') {
            return null;
        }

        $role = match ($person?->person_type) {
            'STUDENT' => 'student',
            'TEACHER' => 'teacher',
            'STAFF' => 'staff',
            default => $localUser ? 'admin' : null,
        };

        if ($role === null) {
            return null;
        }

        return [
            'person' => $person,
            'user' => $localUser,
            'dc_user' => $dcUser,
            'role' => $role,
        ];
    }

    private function resolveGoogleAccount(string $email): ?array
    {
        $clean = strtolower(trim($email));
        if ($clean === '') {
            return null;
        }

        $dcUser = $this->findDatacenterUserByIdentifier($clean);
        $person = $this->resolvePersonForLogin($email, $clean, $dcUser);
        $localUser = User::query()->whereRaw('LOWER(email) = ?', [$clean])->first();

        if (! $localUser && $dcUser) {
            $localUser = $this->syncLocalUserFromDatacenter($dcUser, $person);
        }
        if (! $localUser && $person) {
            $localUser = $this->resolveUserForPerson($person, $clean);
        }

        $role = match ($person?->person_type) {
            'STUDENT' => 'student',
            'TEACHER' => 'teacher',
            'STAFF' => 'staff',
            default => $localUser ? 'admin' : null,
        };

        if ($role === null) {
            return null;
        }

        return [
            'person' => $person,
            'user' => $localUser,
            'dc_user' => $dcUser,
            'role' => $role,
        ];
    }

    private function findDatacenterUserByIdentifier(string $clean): ?object
    {
        if ($clean === '') {
            return null;
        }

        try {
            $dc = DB::connection('datacenter');

            return $dc->table('users')
                ->whereNull('deleted_at')
                ->where('is_active', true)
                ->where(function ($q) use ($clean): void {
                    $q->whereRaw('LOWER(email) = ?', [$clean])
                        ->orWhereRaw('LOWER(username) = ?', [$clean]);
                })
                ->first();
        } catch (\Throwable) {
            return null;
        }
    }

    private function resolveDatacenterUserForPerson(Person $person): ?object
    {
        try {
            $dc = DB::connection('datacenter');
            $person->loadMissing(['studentProfile', 'teacherProfile', 'staffProfile']);

            $email = strtolower(trim((string) (
                $person->teacherProfile?->sso_account
                ?? $person->studentProfile?->sso_account
                ?? ($person->staffProfile?->sso_account ?? '')
            )));

            if ($email !== '') {
                $byEmail = $dc->table('users')
                    ->whereNull('deleted_at')
                    ->where('is_active', true)
                    ->whereRaw('LOWER(email) = ?', [$email])
                    ->first();
                if ($byEmail) {
                    return $byEmail;
                }
            }

            $dcPersonId = $this->resolveDatacenterPersonId($person);
            if ($dcPersonId) {
                $byPerson = $dc->table('users')
                    ->whereNull('deleted_at')
                    ->where('is_active', true)
                    ->where('person_id', $dcPersonId)
                    ->first();
                if ($byPerson) {
                    return $byPerson;
                }
            }
        } catch (\Throwable) {
            return null;
        }

        return null;
    }

    private function resolvePersonForLogin(string $rawIdentifier, string $clean, ?object $dcUser = null): ?Person
    {
        $hasStaffSso = Schema::hasColumn('staff_profiles', 'sso_account');
        $emailNeedle = strtolower(trim((string) ($dcUser?->email ?? $clean)));

        $candidate = Person::query()
            ->with(['studentProfile', 'teacherProfile', 'staffProfile'])
            ->where('status', 'ACTIVE')
            ->where(function ($q) use ($rawIdentifier, $clean, $emailNeedle, $hasStaffSso): void {
                $q->where('identity_number', $rawIdentifier)
                    ->orWhereRaw('LOWER(TRIM(full_name)) = ?', [$clean])
                    ->orWhereHas('studentProfile', fn ($sp) => $sp->whereRaw('LOWER(sso_account) = ?', [$emailNeedle]))
                    ->orWhereHas('teacherProfile', fn ($tp) => $tp->whereRaw('LOWER(sso_account) = ?', [$emailNeedle]));
                if ($hasStaffSso) {
                    $q->orWhereHas('staffProfile', fn ($sf) => $sf->whereRaw('LOWER(sso_account) = ?', [$emailNeedle]));
                }
            })
            ->orderByRaw("CASE person_type WHEN 'STUDENT' THEN 1 WHEN 'TEACHER' THEN 2 ELSE 3 END")
            ->first();

        if ($candidate) {
            return $candidate;
        }

        if ($dcUser && ! empty($dcUser->person_id)) {
            $detUuid = sprintf('01950000-0000-7000-8000-%012d', (int) $dcUser->person_id);
            $byUuid = Person::query()
                ->with(['studentProfile', 'teacherProfile', 'staffProfile'])
                ->where('status', 'ACTIVE')
                ->where('central_user_uuid', $detUuid)
                ->first();
            if ($byUuid) {
                return $byUuid;
            }

            try {
                $dc = DB::connection('datacenter');
                $dcPerson = $dc->table('persons')
                    ->where('id', (int) $dcUser->person_id)
                    ->whereNull('deleted_at')
                    ->first(['full_name', 'nik']);
                $dcIds = array_values(array_filter([
                    $dc->table('personnels')->where('person_id', (int) $dcUser->person_id)->whereNull('deleted_at')->value('niy'),
                    $dc->table('personnels')->where('person_id', (int) $dcUser->person_id)->whereNull('deleted_at')->value('nip'),
                    $dc->table('students')->where('person_id', (int) $dcUser->person_id)->whereNull('deleted_at')->value('nisn'),
                    $dcPerson?->nik,
                ]));
                $dcName = strtolower(trim((string) ($dcPerson?->full_name ?? $dcUser->name ?? '')));

                $fallbackPerson = Person::query()
                    ->with(['studentProfile', 'teacherProfile', 'staffProfile'])
                    ->where('status', 'ACTIVE')
                    ->where(function ($q) use ($dcIds, $dcName): void {
                        if ($dcIds !== []) {
                            $q->whereIn('identity_number', $dcIds);
                        }
                        if ($dcName !== '') {
                            $dcIds !== []
                                ? $q->orWhereRaw('LOWER(TRIM(full_name)) = ?', [$dcName])
                                : $q->whereRaw('LOWER(TRIM(full_name)) = ?', [$dcName]);
                        }
                    })
                    ->first();

                if ($fallbackPerson) {
                    if ($fallbackPerson->person_type === 'STAFF' && $hasStaffSso && ! empty($dcUser->email)) {
                        $fallbackPerson->staffProfile()->updateOrCreate(
                            ['person_id' => $fallbackPerson->id],
                            ['sso_account' => $dcUser->email],
                        );
                    }

                    return $fallbackPerson;
                }
            } catch (\Throwable) {
            }
        }

        return null;
    }

    private function syncLocalUserFromDatacenter(object $dcUser, ?Person $person = null): User
    {
        $email = trim((string) ($dcUser->email ?? ''));
        $name = trim((string) ($person?->full_name ?? $dcUser->name ?? $dcUser->username ?? 'Pengguna SMK'));

        $user = User::query()->whereRaw('LOWER(email) = ?', [strtolower($email)])->first();
        if (! $user) {
            $user = User::query()->create([
                'name' => $name,
                'email' => $email,
                'password' => (string) ($dcUser->password ?: Hash::make(Str::random(32))),
            ]);
        } else {
            $updates = [];
            if ($user->name !== $name && $name !== '') {
                $updates['name'] = $name;
            }
            if (! empty($dcUser->password) && $user->password !== $dcUser->password) {
                $updates['password'] = (string) $dcUser->password;
            }
            if ($updates !== []) {
                $user->update($updates);
            }
        }

        $hasRole = RbacUserRole::query()->where('user_id', $user->id)->where('status', 'ACTIVE')->exists();
        if (! $hasRole) {
            $targetCode = 'GURU_PENGAMPU';
            if ((bool) ($dcUser->is_admin ?? false)) {
                $targetCode = 'SUPER_ADMIN';
            } else {
                $roleNames = $this->fetchDatacenterRoleNames((int) $dcUser->id);
                if (collect($roleNames)->contains(fn (string $r): bool => str_contains($r, 'admin') || str_contains($r, 'operator'))) {
                    $targetCode = 'SUPER_ADMIN';
                } elseif (collect($roleNames)->contains(fn (string $r): bool => str_contains($r, 'kesiswaan') || str_contains($r, 'bk'))) {
                    $targetCode = 'WAKA_KESISWAAN';
                }
            }

            $rbacRole = RbacRole::query()->where('role_code', $targetCode)->first()
                ?? RbacRole::query()->first();

            if ($rbacRole) {
                RbacUserRole::query()->firstOrCreate(
                    ['user_id' => $user->id, 'rbac_role_id' => $rbacRole->id],
                    ['unit_scope' => 'Semua Unit', 'status' => 'ACTIVE'],
                );
            }
        }

        return $user->fresh();
    }

    /**
     * @return list<string>
     */
    private function fetchDatacenterRoleNames(int $dcUserId): array
    {
        try {
            $dc = DB::connection('datacenter');
            $names = $dc->table('sys_auth_model_has_roles as mhr')
                ->join('sys_auth_roles as r', 'r.id', '=', 'mhr.role_id')
                ->where('mhr.model_id', $dcUserId)
                ->pluck('r.name')
                ->map(fn ($v) => strtolower((string) $v))
                ->all();

            return $names;
        } catch (\Throwable) {
            return [];
        }
    }

    private function resolveUserForPerson(Person $person, ?string $fallbackEmail = null): ?User
    {
        $person->loadMissing(['studentProfile', 'teacherProfile', 'staffProfile']);
        $ssoAccount = strtolower(trim((string) (
            $person->teacherProfile?->sso_account
            ?? $person->studentProfile?->sso_account
            ?? ($person->staffProfile?->sso_account ?? '')
        )));
        $emailCandidate = $ssoAccount !== '' ? $ssoAccount : strtolower(trim((string) ($fallbackEmail ?? '')));
        $nameClean = strtolower(trim((string) $person->full_name));

        if ($emailCandidate !== '') {
            $localUser = User::query()->whereRaw('LOWER(email) = ?', [$emailCandidate])->first();
            if ($localUser) {
                return $localUser;
            }
        }

        if ($nameClean !== '') {
            $byName = User::query()->whereRaw('LOWER(TRIM(name)) = ?', [$nameClean])->first();
            if ($byName) {
                return $byName;
            }
        }

        return null;
    }

    private function verifyPasswordAgainstUserOrDatacenter(string $password, User $user): bool
    {
        if ($user->password && Hash::check($password, $user->password)) {
            return true;
        }

        try {
            $dcHash = DB::connection('datacenter')
                ->table('users')
                ->whereRaw('LOWER(email) = ?', [strtolower((string) $user->email)])
                ->value('password');

            if ($dcHash && Hash::check($password, (string) $dcHash)) {
                return true;
            }
        } catch (\Throwable) {
            // Abaikan jika koneksi datacenter tidak tersedia di test terisolasi
        }

        return false;
    }

    /**
     * @param  string|list<string>|null  $requiredRole
     * @return array{person: ?Person, user: ?User, role: string}|null
     */
    private function authenticateContext(Request $request, array|string|null $requiredRole = null): ?array
    {
        $auth = (string) $request->header('Authorization', '');
        if (! str_starts_with($auth, 'Bearer ')) {
            return null;
        }

        $token = trim(substr($auth, 7));
        $parts = explode('.', $token);
        if (count($parts) !== 2) {
            return null;
        }

        [$encodedPayload, $signature] = $parts;
        $expected = $this->base64UrlEncode(
            hash_hmac('sha256', $encodedPayload, $this->signingKey(), true),
        );

        if (! hash_equals($expected, $signature)) {
            return null;
        }

        $decoded = json_decode((string) $this->base64UrlDecode($encodedPayload), true);
        if (! is_array($decoded) || empty($decoded['exp'])) {
            return null;
        }

        if (empty($decoded['person_id']) && empty($decoded['user_id'])) {
            return null;
        }

        if ((int) $decoded['exp'] < now()->timestamp) {
            return null;
        }

        $role = strtolower((string) ($decoded['role'] ?? 'student'));
        if ($requiredRole !== null) {
            $allowed = is_array($requiredRole)
                ? array_map('strtolower', $requiredRole)
                : [strtolower($requiredRole)];
            if (! in_array($role, $allowed, true)) {
                return null;
            }
        }

        $person = null;
        if (! empty($decoded['person_id'])) {
            $defaultType = match ($role) {
                'teacher' => 'TEACHER',
                'staff' => 'STAFF',
                default => 'STUDENT',
            };
            $personType = $decoded['person_type'] ?? $defaultType;
            $person = Person::query()
                ->where('person_type', $personType)
                ->where('status', 'ACTIVE')
                ->find((int) $decoded['person_id']);

            if (! $person) {
                return null;
            }
        }

        $user = ! empty($decoded['user_id'])
            ? User::query()->find((int) $decoded['user_id'])
            : ($person ? $this->resolveUserForPerson($person) : null);

        if (! $person && ! $user) {
            return null;
        }

        return [
            'person' => $person,
            'user' => $user,
            'role' => $role,
        ];
    }

    private function authenticateBearer(Request $request): ?Person
    {
        return $this->authenticateContext($request, 'student')['person'] ?? null;
    }

    private function issueToken(?Person $person, string $role = 'student', ?int $userId = null): string
    {
        $payload = [
            'person_id' => $person?->id,
            'user_id' => $userId,
            'identity_number' => $person?->identity_number ?? 'USER-'.$userId,
            'role' => $role,
            'person_type' => $person?->person_type ?? strtoupper($role),
            'exp' => now()->addDays(30)->timestamp,
        ];
        $encoded = $this->base64UrlEncode((string) json_encode($payload));
        $sig = $this->base64UrlEncode(
            hash_hmac('sha256', $encoded, $this->signingKey(), true),
        );

        return $encoded.'.'.$sig;
    }

    private function buildAuthSuccessResponse(
        ?Person $person,
        ?User $user,
        string $role,
        ?object $dcUser = null,
        bool $includeToken = true,
    ): JsonResponse {
        $caps = $this->resolvePortalCapabilities($person, $user, $role, $dcUser);
        $portal = $this->buildDynamicPortalPayload($person, $user, $role, $caps);

        $response = [
            'status' => 'ok',
            'role' => $role,
            'capabilities' => $caps,
            'synced_at' => now('Asia/Jakarta')->format('H:i').' WIB',
            'portal' => $portal,
        ];

        if ($includeToken) {
            $response['token'] = $this->issueToken($person, $role, $user?->id);
        }

        return response()->json($response);
    }

    /**
     * Susun hak akses & tampilan dinamis berdasarkan peran RBAC, posisi jabatan, dan jenis civitas.
     *
     * @return array<string, mixed>
     */
    private function resolvePortalCapabilities(
        ?Person $person,
        ?User $user,
        string $role,
        ?object $dcUser = null,
    ): array {
        $roleCodes = [];
        $roleNames = [];
        $permissions = [];

        if ($user) {
            $assignments = RbacUserRole::query()
                ->with('role:id,role_code,role_name,permissions_json')
                ->where('user_id', $user->id)
                ->where('status', 'ACTIVE')
                ->get();

            foreach ($assignments as $asg) {
                if (! $asg->role) {
                    continue;
                }
                if ($asg->role->role_code) {
                    $roleCodes[] = strtoupper(trim((string) $asg->role->role_code));
                }
                if ($asg->role->role_name) {
                    $roleNames[] = trim((string) $asg->role->role_name);
                }
                foreach ((array) ($asg->role->permissions_json ?? []) as $perm) {
                    $permissions[] = strtolower(trim((string) $perm));
                }
            }
        }

        $isAdmin = $role === 'admin'
            || (bool) ($dcUser?->is_admin ?? false)
            || in_array('SUPER_ADMIN', $roleCodes, true)
            || in_array('SYS_ADMIN', $roleCodes, true)
            || in_array('ADMIN_PUSAT', $roleCodes, true);

        $teacherTitle = strtolower(trim((string) ($person?->teacherProfile?->role_title ?? '')));
        $teacherSubject = strtolower(trim((string) ($person?->teacherProfile?->main_subject ?? '')));
        $staffPosition = strtolower(trim((string) ($person?->staffProfile?->position_title ?? '')));
        $staffUnit = strtolower(trim((string) ($person?->staffProfile?->work_unit ?? '')));

        $isBk = str_contains($teacherTitle, 'bk')
            || str_contains($teacherTitle, 'konselor')
            || str_contains($teacherSubject, 'bimbingan konseling')
            || in_array('WAKA_KESISWAAN', $roleCodes, true);

        $isLeader = str_contains($teacherTitle, 'kepala')
            || str_contains($teacherTitle, 'waka')
            || str_contains($teacherTitle, 'kaprog');

        $isTuOrOps = str_contains($staffPosition, 'tata usaha')
            || str_contains($staffPosition, 'operator')
            || str_contains($staffUnit, 'tata usaha')
            || str_contains($staffUnit, 'sistem informasi');

        $hasPermPrefix = static fn (string $prefix): bool => collect($permissions)
            ->contains(fn (string $p): bool => str_starts_with($p, $prefix));

        $badges = [];
        if ($role === 'student') {
            $badges[] = 'Siswa / Wali';
        } elseif ($role === 'teacher') {
            $badges[] = $person?->teacherProfile?->role_title ?: 'Guru Pengampu';
            if ($isBk) {
                $badges[] = 'Konselor BK';
            }
            if ($isAdmin) {
                $badges[] = 'Admin Sistem';
            }
        } elseif ($role === 'staff') {
            $badges[] = $person?->staffProfile?->position_title ?: 'Staf Tendik';
            if ($isAdmin) {
                $badges[] = 'Operator / Admin';
            }
        } else {
            $badges[] = $roleNames[0] ?? 'Administrator Pusat';
        }

        $roleLabel = match ($role) {
            'student' => 'Siswa / Wali Santri',
            'teacher' => $person?->teacherProfile?->role_title ?: ($roleNames[0] ?? 'Guru & Pendidik'),
            'staff' => $person?->staffProfile?->position_title ?: ($roleNames[0] ?? 'Staf & Tendik'),
            default => $roleNames[0] ?? 'Administrator Pusat',
        };

        return [
            'role' => $role,
            'role_label' => $roleLabel,
            'role_badges' => array_values(array_unique(array_filter($badges))),
            'is_student' => $role === 'student',
            'is_teacher' => $role === 'teacher',
            'is_staff' => $role === 'staff',
            'is_admin' => $isAdmin,
            'can_view_teaching_journals' => $role === 'teacher' || $isAdmin || $hasPermPrefix('presensi.mapel'),
            'can_view_label_recap' => $role === 'teacher' || $isAdmin || $isBk || $hasPermPrefix('presensi.mapel'),
            'can_view_gate_attendance' => $person !== null,
            'can_view_school_analytics' => $role === 'admin' || $role === 'staff' || $isAdmin || $isLeader || $isBk,
            'can_view_live_gate_feed' => $role === 'admin' || $role === 'staff' || $isAdmin || $isBk || $isLeader || $hasPermPrefix('presensi.monitoring'),
            'can_manage_permits' => $role === 'admin' || $isAdmin || $isBk || $isLeader || $hasPermPrefix('kesiswaan.persetujuan_bk') || ($role === 'staff' && $isTuOrOps),
            'can_edit_biodata' => true,
        ];
    }

    /**
     * @param  array<string, mixed>  $caps
     * @return array<string, mixed>
     */
    private function buildDynamicPortalPayload(
        ?Person $person,
        ?User $user,
        string $role,
        array $caps,
    ): array {
        if ($role === 'student' && $person) {
            $payload = $this->buildPortalPayload($person);
            $payload['capabilities'] = $caps;

            return $payload;
        }

        if ($role === 'teacher' && $person) {
            $payload = $this->buildTeacherPortalPayload($person, $user, $caps);
            if (
                ($caps['can_view_school_analytics'] ?? false)
                || ($caps['can_view_live_gate_feed'] ?? false)
                || ($caps['can_manage_permits'] ?? false)
            ) {
                $ops = $this->buildOperationsPortalPayload($person, $user, $role, $caps);
                $payload['operations'] = [
                    'school_summary' => $ops['school_summary'],
                    'live_gate_feed' => $ops['live_gate_feed'],
                    'pending_permissions' => $ops['pending_permissions'],
                ];
            }

            return $payload;
        }

        return $this->buildOperationsPortalPayload($person, $user, $role, $caps);
    }

    private function signingKey(): string
    {
        $key = (string) config('app.key', 'smk-pro-mobile-portal-key');

        return $key !== '' ? $key : 'smk-pro-mobile-portal-key';
    }

    private function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private function base64UrlDecode(string $data): string|false
    {
        $remainder = strlen($data) % 4;
        if ($remainder > 0) {
            $data .= str_repeat('=', 4 - $remainder);
        }

        return base64_decode(strtr($data, '-_', '+/'), true);
    }

    private function parseDateString(string $raw): Carbon
    {
        $trimmed = trim($raw);
        if (preg_match('/^\d{2}\/\d{2}\/\d{4}$/', $trimmed) === 1) {
            return Carbon::createFromFormat('d/m/Y', $trimmed, 'Asia/Jakarta');
        }

        return Carbon::parse($trimmed, 'Asia/Jakarta');
    }

    /**
     * Susun payload lengkap Portal Wali Siswa langsung dari tabel nyata SMK Pro.
     *
     * @return array<string, mixed>
     */
    private function buildPortalPayload(Person $student): array
    {
        $student->load(['studentProfile', 'activeRfidCredential.device', 'activeClassEnrollment.schoolClass.major', 'activeClassEnrollment.academicYear']);

        $enrollment = $student->activeClassEnrollment;
        $schoolClass = $enrollment?->schoolClass;
        $major = $schoolClass?->major;

        $activeYear = AcademicYear::query()->where('is_active', true)->first()
            ?? $enrollment?->academicYear
            ?? AcademicYear::query()->latest('id')->first();
        $activeSem = Semester::query()->where('is_active', true)->first()
            ?? Semester::query()->latest('id')->first();

        $homeroom = null;
        if ($schoolClass) {
            $homeroom = HomeroomAssignment::query()
                ->with(['homeroomPerson:id,full_name', 'counselorPerson:id,full_name'])
                ->where('class_id', $schoolClass->id)
                ->where('is_active', true)
                ->latest('id')
                ->first();
        }

        $rfid = $student->activeRfidCredential;
        $defaultDevice = AttendanceDevice::query()
            ->where('status', 'ACTIVE')
            ->when(
                $student->educational_unit_uuid,
                fn ($q, string $u) => $q->where('educational_unit_uuid', $u),
            )
            ->first()
            ?? AttendanceDevice::query()->where('status', 'ACTIVE')->first();

        $gateName = $rfid?->device?->device_name ?? $defaultDevice?->device_name ?? 'Gerbang Utama Putra #01';

        $nowWib = now('Asia/Jakarta');
        $todayDateStr = $nowWib->toDateString();
        $currentMonthKey = $nowWib->format('Y-m');

        $attendances = Attendance::query()
            ->with(['firstCheckInEvent.device:id,device_name'])
            ->where('person_id', $student->id)
            ->orderByDesc('attendance_date')
            ->orderByDesc('id')
            ->limit(45)
            ->get();

        $presentCount = $attendances->whereIn('attendance_status', ['PRESENT', 'LATE', 'AUTO', 'OFFICIAL_DUTY'])->count();
        $lateCount = $attendances->where('attendance_status', 'LATE')->count();
        $absentCount = $attendances->whereIn('attendance_status', ['ABSENT', 'ALPHA'])->count();
        $effectiveCount = max(1, $attendances->count());
        $attendancePct = $attendances->isEmpty()
            ? '100%'
            : number_format(($presentCount / $effectiveCount) * 100, 1).'%';

        $todayRecord = $attendances->first(
            fn (Attendance $a): bool => $a->attendance_date?->toDateString() === $todayDateStr,
        );

        $todayStatus = match (strtoupper((string) ($todayRecord?->attendance_status ?? ''))) {
            'PRESENT', 'AUTO' => 'Hadir Tepat Waktu',
            'OFFICIAL_DUTY' => 'Tugas Luar',
            'LATE' => 'Terlambat',
            'SICK', 'SAKIT' => 'Sakit',
            'IZIN', 'LEAVE', 'EXCUSED', 'PERMISSION' => 'Izin',
            'ABSENT', 'ALPHA' => 'Tidak Hadir',
            default => 'Belum Tap Gerbang',
        };
        $todayTimeWib = $todayRecord?->first_check_in_at
            ? $todayRecord->first_check_in_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
            : '--:--:-- WIB';

        $points = StudentPoint::query()
            ->where('person_id', $student->id)
            ->latest('id')
            ->first();

        $instName = (string) (SystemSetting::query()->where('setting_key', 'app_name')->value('setting_value') ?: 'SMK Al-Mujtama\'');

        $profile = $student->studentProfile;
        $dc = $this->loadDatacenterBiodataFallback($student);

        $birthPlace = $this->firstNonEmpty($profile?->birth_place, $dc['birth_place'] ?? null);
        $birthDate = $this->formatIsoDate($profile?->birth_date ?: ($dc['birth_date'] ?? null));
        $religion = $this->normalizeReligion($this->firstNonEmpty($profile?->religion, $dc['religion'] ?? null) ?: 'Islam');
        $phone = $this->firstNonEmpty($profile?->phone, $student->guardian_phone, $dc['phone'] ?? null);
        $address = $this->firstNonEmpty($profile?->address, $dc['address'] ?? null);
        $guardianName = $this->firstNonEmpty($profile?->guardian_name, $dc['guardian_name'] ?? null);
        $guardianRelation = $this->firstNonEmpty($profile?->guardian_relation, $dc['guardian_relation'] ?? null) ?: 'Ayah Kandung';
        $guardianJob = $this->firstNonEmpty($profile?->guardian_job, $dc['guardian_job'] ?? null);
        $guardianPhone = $this->firstNonEmpty($student->guardian_phone, $dc['guardian_phone'] ?? null, $profile?->phone);
        $ssoAccount = $this->firstNonEmpty($profile?->sso_account, $dc['email'] ?? null);
        $dcGender = $this->firstNonEmpty($dc['gender_code'] ?? null, $dc['gender_name'] ?? null);
        $localGender = trim((string) ($student->gender ?? ''));
        $gender = ($localGender === '' || (strtolower(trim((string) $student->unit_placement)) === 'putri' && $this->normalizeGender($dcGender) === 'P'))
            ? $this->normalizeGender($dcGender, $student->unit_placement)
            : $this->normalizeGender($localGender, $student->unit_placement);

        $birthText = 'Pamekasan';
        if ($birthPlace !== '' || $birthDate !== '') {
            $birthDateFormatted = $birthDate !== ''
                ? Carbon::parse($birthDate)->translatedFormat('d M Y')
                : '-';
            $birthText = trim(($birthPlace !== '' ? $birthPlace : 'Pamekasan').', '.$birthDateFormatted);
        }

        $nameParts = preg_split('/\s+/', trim($student->full_name)) ?: [$student->full_name];
        $shortName = end($nameParts) ?: $student->full_name;

        $studentPayload = [
            'id' => $student->id,
            'nisn' => $student->identity_number ?: '-',
            'name' => $student->full_name,
            'short_name' => $shortName,
            'gender' => $gender,
            'rombel' => $schoolClass?->class_name ?? 'Belum Ditempatkan',
            'unit_label' => $student->unit_placement ?: ($gender === 'P' ? 'Putri' : 'Putra'),
            'jurusan' => $major?->name ?? '-',
            'jurusan_code' => $major?->code ?? 'SMK',
            'rfid_uid' => $rfid?->credential_value ?? 'BELUM-TAUT',
            'academic_year' => $activeYear?->name ?? '-',
            'semester' => ucfirst(strtolower($activeSem?->name ?? 'Ganjil')),
            'today_status' => $todayStatus,
            'today_time_wib' => $todayTimeWib,
            'gate_name' => $todayRecord?->firstCheckInEvent?->device?->device_name ?? $gateName,
            'homeroom_teacher' => $homeroom?->homeroomPerson?->full_name
                ?? $schoolClass?->homeroom_teacher_name
                ?? '-',
            'bk_counselor' => $homeroom?->counselorPerson?->full_name ?? '-',
            'attendance_percent' => $attendancePct,
            'present_days_count' => $presentCount,
            'effective_days_count' => $attendances->isEmpty() ? 0 : $effectiveCount,
            'late_count' => $lateCount,
            'absent_count' => $absentCount,
            'achievement_points' => (int) ($points?->achievement_points ?? 0),
            'violation_points' => (int) ($points?->violation_points ?? 0),
            'gpa' => '-',
            'competency_predicate' => $major?->code ? "Kompetensi {$major->code}" : 'Siswa Aktif',
            'is_present_today' => in_array(
                strtoupper((string) ($todayRecord?->attendance_status ?? '')),
                ['PRESENT', 'LATE', 'AUTO', 'OFFICIAL_DUTY'],
                true,
            ),
            'birth_place_date' => $birthText,
            'birth_place' => $birthPlace,
            'birth_date' => $birthDate,
            'religion' => $religion,
            'phone' => $phone,
            'address' => $address,
            'guardian_name' => $guardianName,
            'guardian_relation' => $guardianRelation,
            'guardian_job' => $guardianJob,
            'guardian_phone' => $guardianPhone,
            'sso_account' => $ssoAccount,
            'berlaku_sd' => $activeYear?->end_date ? Carbon::parse($activeYear->end_date)->format('m/Y') : '-',
            'institution_name' => $instName,
            'institution_address' => 'Pamekasan, Jawa Timur',
            'photo_url' => $this->resolvePhotoUrl($profile?->photo),
        ];

        // 1. Gate logs + Kalender presensi
        $gateLogs = [];
        $calendarStatuses = [];
        $attendanceByDate = [];
        foreach ($attendances as $att) {
            $rawStatus = strtoupper((string) $att->attendance_status);
            $statusKey = match ($rawStatus) {
                'LATE' => 'terlambat',
                'IZIN', 'LEAVE', 'EXCUSED', 'PERMISSION' => 'izin',
                'SAKIT', 'SICK' => 'sakit',
                'ALPHA', 'ABSENT' => 'alpa',
                default => 'hadir',
            };
            $dateObj = $att->attendance_date;
            if ($dateObj) {
                $attendanceByDate[$dateObj->toDateString()] = $statusKey;
                if ($dateObj->format('Y-m') === $currentMonthKey) {
                    $dayKey = (string) ((int) $dateObj->day);
                    if (! isset($calendarStatuses[$dayKey])) {
                        $calendarStatuses[$dayKey] = $statusKey;
                    }
                }
            }
            $defaultNote = match ($statusKey) {
                'terlambat' => 'Melewati batas jam masuk tepat waktu',
                'izin' => 'Izin tercatat pada sistem presensi gerbang',
                'sakit' => 'Keterangan sakit tercatat pada sistem SMK Pro',
                'alpa' => 'Tidak ada tap masuk / alpha di gerbang',
                default => 'Tap masuk tepat waktu tercatat di gerbang SMK Pro',
            };
            $gateLogs[] = [
                'date_label' => $dateObj?->locale('id')->translatedFormat('l, d M Y') ?? '-',
                'day_number' => (int) ($dateObj?->day ?? 1),
                'status' => $statusKey,
                'tap_in_wib' => $att->first_check_in_at
                    ? $att->first_check_in_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
                    : '-',
                'tap_out_wib' => $att->last_check_out_at
                    ? $att->last_check_out_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
                    : '-',
                'gate_name' => $att->firstCheckInEvent?->device?->device_name ?? $gateName,
                'note' => trim((string) ($att->notes ?? '')) !== '' ? $att->notes : $defaultNote,
            ];
        }

        // 2. Jadwal Pelajaran Kelas (dipakai juga untuk fallback pertemuan mapel)
        $schedules = AcademicSchedule::query()
            ->with('subject:id,subject_name,subject_type')
            ->where('class_id', $schoolClass?->id)
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get();

        $scheduleIds = $schedules->pluck('id')->all();

        // 3. Presensi per Mata Pelajaran (JournalAttendance + LessonMeeting kelas)
        $journals = JournalAttendance::query()
            ->with([
                'meeting.subject:id,subject_name',
                'meeting.teacher:id,full_name',
                'meeting.schedule:id,subject_id,teacher_name,time_range,day_name',
                'meeting.schedule.subject:id,subject_name',
            ])
            ->where('person_id', $student->id)
            ->orderByDesc('id')
            ->limit(40)
            ->get();

        $subjectLogs = [];
        $seenMeetingIds = [];
        foreach ($journals as $j) {
            $meeting = $j->meeting;
            if ($meeting) {
                $seenMeetingIds[$meeting->id] = true;
            }
            $statusRaw = strtoupper((string) ($j->final_status ?: $j->recommended_status));
            $statusKey = match ($statusRaw) {
                'TERLAMBAT', 'LATE' => 'terlambat',
                'IZIN', 'LEAVE', 'EXCUSED', 'PERMISSION' => 'izin',
                'SAKIT', 'SICK' => 'sakit',
                'ALPHA', 'ALPA', 'ABSENT' => 'alpa',
                'TIDAK_TERLAKSANA' => 'izin',
                default => 'hadir',
            };
            $teacherName = ($meeting?->teacher_status ?? '') === 'DIGANTIKAN' && ! empty($meeting?->substitute_teacher_name)
                ? $meeting->substitute_teacher_name
                : ($meeting?->teacher?->full_name ?: $meeting?->schedule?->teacher_name ?: 'Guru Pengampu');
            $subjectName = $meeting?->subject?->subject_name
                ?: $meeting?->schedule?->subject?->subject_name
                ?: 'Mata Pelajaran';
            $subjectLogs[] = [
                'subject' => $subjectName,
                'teacher' => $teacherName,
                'time_range_wib' => ($meeting?->schedule?->time_range ?? '07:30 - 08:40').' WIB',
                'topic' => $meeting?->journal_topic ?: 'Materi pembelajaran KBM aktif',
                'meeting_code' => 'TM-'.str_pad((string) ($meeting?->meeting_number ?? 1), 2, '0', STR_PAD_LEFT),
                'status' => $statusKey,
            ];
        }

        if ($schoolClass || $scheduleIds !== []) {
            $openMeetings = LessonMeeting::query()
                ->with([
                    'subject:id,subject_name',
                    'teacher:id,full_name',
                    'schedule:id,subject_id,teacher_name,time_range,day_name',
                    'schedule.subject:id,subject_name',
                ])
                ->where(function ($q) use ($schoolClass, $scheduleIds): void {
                    if ($schoolClass) {
                        $q->where('class_id', $schoolClass->id);
                    }
                    if ($scheduleIds !== []) {
                        $q->orWhereIn('schedule_id', $scheduleIds);
                    }
                })
                ->when($seenMeetingIds !== [], fn ($q) => $q->whereNotIn('id', array_keys($seenMeetingIds)))
                ->orderByDesc('meeting_date')
                ->orderByDesc('meeting_number')
                ->orderByDesc('id')
                ->limit(25)
                ->get();

            foreach ($openMeetings as $meeting) {
                $dateKey = $meeting->meeting_date
                    ? Carbon::parse($meeting->meeting_date)->toDateString()
                    : null;
                $gateFallback = ($dateKey && isset($attendanceByDate[$dateKey]))
                    ? $attendanceByDate[$dateKey]
                    : null;
                $statusKey = ($meeting->teacher_status ?? '') === 'TIDAK_HADIR'
                    ? 'izin'
                    : ($gateFallback ?? 'belum');
                $teacherName = ($meeting->teacher_status ?? '') === 'DIGANTIKAN' && ! empty($meeting->substitute_teacher_name)
                    ? $meeting->substitute_teacher_name
                    : ($meeting->teacher?->full_name ?: $meeting->schedule?->teacher_name ?: 'Guru Pengampu');
                $subjectName = $meeting->subject?->subject_name
                    ?: $meeting->schedule?->subject?->subject_name
                    ?: 'Mata Pelajaran';
                $topicText = ($meeting->teacher_status ?? '') === 'TIDAK_HADIR'
                    ? 'Pertemuan tidak terlaksana (guru berhalangan)'
                    : ($meeting->journal_topic ?: 'Pertemuan terjadwal • Menunggu simpan jurnal');

                $subjectLogs[] = [
                    'subject' => $subjectName,
                    'teacher' => $teacherName,
                    'time_range_wib' => ($meeting->schedule?->time_range ?? '07:30 - 08:40').' WIB',
                    'topic' => $topicText,
                    'meeting_code' => 'TM-'.str_pad((string) ($meeting->meeting_number ?? 1), 2, '0', STR_PAD_LEFT),
                    'status' => $statusKey,
                ];
            }
        }

        $weeklySchedule = [];
        $reportGrades = [];
        foreach ($schedules as $sch) {
            $subjName = $sch->subject?->subject_name ?? 'Mata Pelajaran';
            $weeklySchedule[] = [
                'day' => $sch->day_name ?: 'Sabtu',
                'jp_slot' => $sch->jp_slot ?: 'JP 1-2',
                'time_range' => $sch->time_range ?: '07:30 - 08:40',
                'subject' => $subjName,
                'teacher' => $sch->teacher_name ?: 'Guru Pengampu',
                'room' => $sch->room_name ?: 'R. Teori',
            ];
        }

        // 4. Kalender Akademik
        $calendarEvents = AcademicCalendarEvent::query()
            ->orderBy('start_date')
            ->limit(15)
            ->get()
            ->map(function (AcademicCalendarEvent $ev): array {
                $cat = match (strtoupper((string) $ev->event_type)) {
                    'HOLIDAY', 'LIBUR' => 'Libur',
                    'EXAM', 'UJIAN' => 'Ujian',
                    'PKL' => 'PKL',
                    default => 'Kegiatan',
                };
                $start = $ev->start_date ? Carbon::parse($ev->start_date) : now();
                $end = $ev->end_date ? Carbon::parse($ev->end_date) : $start;
                $rangeText = $start->isSameDay($end)
                    ? $start->locale('id')->translatedFormat('d M Y')
                    : $start->format('d').' - '.$end->locale('id')->translatedFormat('d M Y');

                return [
                    'title' => $ev->title,
                    'category' => $cat,
                    'date_range' => $rangeText,
                    'start_day' => (int) $start->day,
                    'end_day' => (int) $end->day,
                    'location' => $ev->attendance_impact_label ?: 'Lingkungan SMK Al-Mujtama\'',
                ];
            })
            ->all();

        // 5. Riwayat Pengajuan Izin & Tipe Izin
        $hasAttachmentCols = AttendancePermissionService::hasAttachmentColumns();
        $permissions = AttendancePermission::query()
            ->with(['permissionType:id,name', 'statuses'])
            ->whereHas('persons', fn ($q) => $q->where('people.id', $student->id))
            ->orderByDesc('start_at')
            ->orderByDesc('id')
            ->limit(20)
            ->get()
            ->map(function (AttendancePermission $prm) use ($hasAttachmentCols): array {
                $step = match ($prm->status) {
                    'APPROVED' => 2,
                    'REJECTED' => 2,
                    'SUBMITTED' => 1,
                    default => 0,
                };
                $statusLabel = match ($prm->status) {
                    'APPROVED' => 'Disetujui BK',
                    'REJECTED' => 'Ditolak BK',
                    'SUBMITTED' => 'Menunggu Persetujuan',
                    default => 'Draft',
                };
                $s = $prm->start_at?->format('d/m/Y') ?? '-';
                $e = $prm->end_at?->format('d/m/Y') ?? $s;
                $attName = $hasAttachmentCols ? ($prm->attachment_name ?: null) : null;
                $attUrl = $hasAttachmentCols ? AttendancePermissionService::mobileAttachmentUrl($prm) : null;
                $ext = strtolower((string) pathinfo((string) (($prm->attachment_path ?? '') ?: $attName), PATHINFO_EXTENSION));

                return [
                    'id' => 'PRM-'.$prm->id,
                    'type' => $prm->permissionType?->name ?? $prm->title,
                    'date_range' => $s === $e ? $s : "$s - $e",
                    'reason' => $prm->reason ?: '-',
                    'attachment_name' => $attName,
                    'attachment_url' => $attUrl,
                    'attachment_is_image' => in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true),
                    'status_label' => $statusLabel,
                    'current_step' => $step,
                ];
            })
            ->all();

        $permissionTypes = PermissionType::query()
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'code', 'name'])
            ->map(fn (PermissionType $t): array => [
                'id' => $t->id,
                'code' => $t->code,
                'name' => $t->name,
            ])
            ->all();

        // 6. Pesan Sistem Sekolah (NotificationLog + BkFollowUp)
        $confirmedIds = Cache::get('mobile_confirmed_notifs_'.$student->id, []);
        if (! is_array($confirmedIds)) {
            $confirmedIds = [];
        }

        $notificationItems = [];
        $bkFollowUps = BkFollowUp::query()
            ->with('counselor:id,full_name')
            ->where('student_person_id', $student->id)
            ->orderByDesc('followed_up_at')
            ->limit(8)
            ->get();

        foreach ($bkFollowUps as $bk) {
            $ts = $bk->followed_up_at ?? $bk->created_at;
            $notificationItems[] = [
                '_sort' => $ts?->getTimestamp() ?? 0,
                'id' => 'bk_'.$bk->id,
                'title' => 'Tindak Lanjut BK ('.$bk->risk_level.')',
                'body' => trim(($bk->action_type ?: 'Pembinaan siswa').'. '.($bk->notes ?: '')),
                'timestamp_wib' => $ts
                    ? $ts->timezone('Asia/Jakarta')->format('d M • H:i').' WIB'
                    : 'Hari ini',
                'category' => 'tidak_hadir',
                'is_unread' => ! str_contains((string) ($bk->notes ?? ''), '[Dikonfirmasi Wali Mobile]'),
                'counselor_name' => $bk->counselor?->full_name ?? $studentPayload['bk_counselor'],
                'meeting_schedule' => 'Ruang BK SMK Al-Mujtama\'',
                'is_bk_confirmed' => str_contains((string) ($bk->notes ?? ''), '[Dikonfirmasi Wali Mobile]'),
            ];
        }

        $logs = NotificationLog::query()
            ->where('person_id', $student->id)
            ->orderByDesc('sent_at')
            ->orderByDesc('id')
            ->limit(30)
            ->get();

        foreach ($logs as $log) {
            $notifId = 'notif_'.$log->id;
            $mType = strtoupper((string) $log->message_type);
            $summaryUpper = strtoupper((string) ($log->payload_summary ?? ''));
            $combined = $mType.' '.$summaryUpper;

            $cat = match (true) {
                str_contains($combined, 'TERLAMBAT') || str_contains($mType, 'LATE') => 'terlambat',
                str_contains($combined, 'IZIN')
                    || str_contains($combined, 'SAKIT')
                    || str_contains($combined, 'PERMISSION')
                    || str_contains($combined, 'PERIZINAN')
                    || str_contains($combined, 'DISPENSASI')
                    || str_contains($combined, 'LEAVE')
                    || str_contains($combined, 'SICK') => 'perizinan',
                str_contains($combined, 'ALPHA')
                    || str_contains($combined, 'ALPA')
                    || str_contains($combined, 'ABSENT')
                    || str_contains($combined, 'TIDAK HADIR')
                    || str_contains($combined, 'TIDAK_HADIR')
                    || str_contains($combined, 'CUTOFF')
                    || str_contains($combined, 'CURFEW')
                    || str_contains($combined, 'TANPA KETERANGAN') => 'tidak_hadir',
                default => 'tepat_waktu',
            };

            $title = match (true) {
                $cat === 'terlambat' => 'Terlambat Masuk Gerbang',
                $cat === 'tidak_hadir' => 'Peringatan Ketidakhadiran',
                $cat === 'perizinan' => 'Pembaruan Status Perizinan',
                str_contains($mType, 'OUT') || str_contains($summaryUpper, 'PULANG') => 'Tap Pulang Gerbang',
                default => 'Hadir Tepat Waktu',
            };

            $ts = $log->sent_at ?? $log->created_at;
            $notificationItems[] = [
                '_sort' => $ts?->getTimestamp() ?? 0,
                'id' => $notifId,
                'title' => $title,
                'body' => $log->payload_summary ?: 'Catatan presensi siswa diperbarui di sistem SMK Pro.',
                'timestamp_wib' => $ts
                    ? $ts->timezone('Asia/Jakarta')->format('d M • H:i').' WIB'
                    : 'Hari ini',
                'category' => $cat,
                'is_unread' => strtoupper((string) $log->status) !== 'READ' && ! in_array($notifId, $confirmedIds, true),
                'counselor_name' => null,
                'meeting_schedule' => null,
                'is_bk_confirmed' => false,
            ];
        }

        usort($notificationItems, fn (array $a, array $b): int => $b['_sort'] <=> $a['_sort']);
        $notifications = array_map(function (array $item): array {
            unset($item['_sort']);

            return $item;
        }, $notificationItems);

        return [
            'student' => $studentPayload,
            'gate_logs' => $gateLogs,
            'calendar_statuses' => $calendarStatuses,
            'subject_logs' => $subjectLogs,
            'weekly_schedule' => $weeklySchedule,
            'report_grades' => $reportGrades,
            'academic_events' => $calendarEvents,
            'permissions' => $permissions,
            'permission_types' => $permissionTypes,
            'notifications' => $notifications,
            'unread_count' => collect($notifications)->where('is_unread', true)->count(),
        ];
    }

    /**
     * Ambil nilai string pertama yang tidak kosong.
     */
    private function firstNonEmpty(mixed ...$values): string
    {
        foreach ($values as $value) {
            $trimmed = trim((string) ($value ?? ''));
            if ($trimmed !== '' && $trimmed !== '-') {
                return $trimmed;
            }
        }

        return '';
    }

    private function normalizeGender(?string $raw, ?string $unitPlacement = null): string
    {
        $clean = strtoupper(trim((string) $raw));
        if (in_array($clean, ['P', 'FEMALE', 'PEREMPUAN', 'WANITA', 'PUTRI'], true)) {
            return 'P';
        }
        if (in_array($clean, ['L', 'MALE', 'LAKI-LAKI', 'PRIA', 'PUTRA'], true)) {
            return 'L';
        }

        return strtolower(trim((string) $unitPlacement)) === 'putri' ? 'P' : 'L';
    }

    private function normalizeReligion(?string $raw): string
    {
        $clean = strtolower(trim((string) $raw));

        return match ($clean) {
            'kristen', 'protestan' => 'Kristen',
            'katolik' => 'Katolik',
            'hindu' => 'Hindu',
            'buddha', 'budha' => 'Buddha',
            'konghucu' => 'Konghucu',
            default => 'Islam',
        };
    }

    private function formatIsoDate(mixed $raw): string
    {
        $trimmed = trim((string) ($raw ?? ''));
        if ($trimmed === '' || $trimmed === '-') {
            return '';
        }

        try {
            return $this->parseDateString($trimmed)->toDateString();
        } catch (\Throwable) {
            return '';
        }
    }

    private function resolveDatacenterPersonId(Person $person): ?int
    {
        try {
            $dc = DB::connection('datacenter');
            $uuid = (string) ($person->central_user_uuid ?? '');
            if (preg_match('/^01950000-0000-7000-8000-(\d{12})$/', $uuid, $m) === 1) {
                $pid = (int) $m[1];
                $exists = $dc->table('persons')->where('id', $pid)->whereNull('deleted_at')->exists();
                if ($exists) {
                    return $pid;
                }
            }

            $idNum = trim((string) ($person->identity_number ?? ''));
            if ($idNum !== '' && $idNum !== '-') {
                if ($person->person_type === 'STUDENT') {
                    $pid = $dc->table('students as st')
                        ->join('persons as p', 'p.id', '=', 'st.person_id')
                        ->whereNull('st.deleted_at')
                        ->whereNull('p.deleted_at')
                        ->where(fn ($q) => $q->where('st.nisn', $idNum)->orWhere('st.nipd', $idNum)->orWhere('p.nik', $idNum))
                        ->value('p.id');
                    if ($pid) {
                        return (int) $pid;
                    }
                } else {
                    $pid = $dc->table('personnels as pr')
                        ->join('persons as p', 'p.id', '=', 'pr.person_id')
                        ->whereNull('pr.deleted_at')
                        ->whereNull('p.deleted_at')
                        ->where(fn ($q) => $q->where('pr.nip', $idNum)->orWhere('pr.niy', $idNum)->orWhere('pr.nuptk', $idNum)->orWhere('p.nik', $idNum))
                        ->value('p.id');
                    if ($pid) {
                        return (int) $pid;
                    }
                }
            }

            $nameClean = strtolower(trim((string) $person->full_name));
            if ($nameClean !== '') {
                $matches = $dc->table('persons')
                    ->whereNull('deleted_at')
                    ->whereRaw('LOWER(TRIM(full_name)) = ?', [$nameClean])
                    ->limit(2)
                    ->pluck('id');
                if ($matches->count() === 1) {
                    return (int) $matches->first();
                }
            }
        } catch (\Throwable) {
            return null;
        }

        return null;
    }

    /**
     * Ambil fallback biodata lengkap langsung dari datacenter (db_simponi) bila kolom lokal masih kosong.
     *
     * @return array<string, ?string>
     */
    private function loadDatacenterBiodataFallback(Person $person): array
    {
        try {
            $pid = $this->resolveDatacenterPersonId($person);
            if (! $pid) {
                return [];
            }

            $dc = DB::connection('datacenter');
            $row = $dc->table('persons as p')
                ->leftJoin('reference_values as g', 'g.id', '=', 'p.gender_id')
                ->leftJoin('reference_values as rel', 'rel.id', '=', 'p.religion_id')
                ->leftJoin('users as u', 'u.id', '=', 'p.user_id')
                ->where('p.id', $pid)
                ->whereNull('p.deleted_at')
                ->first([
                    'p.full_name',
                    'p.birth_place',
                    'p.birth_date',
                    'g.code as gender_code',
                    'g.name as gender_name',
                    'rel.name as religion_name',
                    'u.email as user_email',
                ]);

            if (! $row) {
                return [];
            }

            $addrRow = $dc->table('person_addresses')
                ->where('person_id', $pid)
                ->whereNull('deleted_at')
                ->orderByDesc('is_main')
                ->orderBy('id')
                ->first(['address', 'hamlet', 'rt', 'rw']);

            $address = null;
            if ($addrRow) {
                $parts = array_filter([
                    trim((string) $addrRow->address),
                    $addrRow->hamlet ? 'Dsn. '.$addrRow->hamlet : null,
                    ($addrRow->rt || $addrRow->rw) ? 'RT '.($addrRow->rt ?: '-').'/RW '.($addrRow->rw ?: '-') : null,
                ]);
                if ($parts !== []) {
                    $address = implode(', ', $parts);
                }
            }

            $contacts = $dc->table('person_contacts as pc')
                ->join('reference_values as rv', 'rv.id', '=', 'pc.contact_type_id')
                ->where('pc.person_id', $pid)
                ->whereNull('pc.deleted_at')
                ->orderByDesc('pc.is_main')
                ->orderBy('pc.id')
                ->get(['rv.code as type_code', 'pc.value'])
                ->mapWithKeys(fn ($c) => [strtoupper((string) $c->type_code) => trim((string) $c->value)])
                ->all();

            $guardianRow = $dc->table('person_families as pf')
                ->leftJoin('reference_values as rel', 'rel.id', '=', 'pf.relation_type_id')
                ->leftJoin('reference_values as occ', 'occ.id', '=', 'pf.occupation_id')
                ->where('pf.person_id', $pid)
                ->whereNull('pf.deleted_at')
                ->orderByRaw("CASE rel.code WHEN 'GUARDIAN' THEN 1 WHEN 'FATHER' THEN 2 WHEN 'MOTHER' THEN 3 ELSE 4 END")
                ->first(['pf.name', 'rel.name as relation_name', 'occ.name as job_name']);

            $phone = $contacts['MOBILE'] ?? $contacts['WHATSAPP'] ?? $contacts['PHONE'] ?? null;

            return [
                'full_name' => $row->full_name ?: null,
                'gender_code' => $row->gender_code ?: null,
                'gender_name' => $row->gender_name ?: null,
                'birth_place' => $row->birth_place ?: null,
                'birth_date' => $this->formatIsoDate($row->birth_date),
                'religion' => $row->religion_name ?: null,
                'phone' => $phone,
                'guardian_phone' => $phone,
                'email' => $contacts['EMAIL'] ?? $row->user_email ?: null,
                'address' => $address,
                'guardian_name' => $guardianRow?->name ?: null,
                'guardian_relation' => $guardianRow?->relation_name ?: null,
                'guardian_job' => $guardianRow?->job_name ?: null,
            ];
        } catch (\Throwable) {
            return [];
        }
    }

    /**
     * Sinkronisasi balik (best-effort) saat biodata diubah dari aplikasi mobile agar db_simponi tetap selaras.
     *
     * @param  array<string, mixed>  $validated
     */
    private function syncBiodataToDatacenter(?Person $person, ?User $user, array $validated, ?string $birthDate): void
    {
        if (! $person) {
            return;
        }

        try {
            $pid = $this->resolveDatacenterPersonId($person);
            if (! $pid) {
                return;
            }

            $dc = DB::connection('datacenter');
            $personUpdates = [
                'full_name' => trim((string) $validated['full_name']),
                'updated_at' => now(),
            ];
            if (array_key_exists('birth_place', $validated)) {
                $personUpdates['birth_place'] = $validated['birth_place'];
            }
            if (array_key_exists('birth_date', $validated)) {
                $personUpdates['birth_date'] = $birthDate;
            }

            if (! empty($validated['gender'])) {
                $genderCode = $this->normalizeGender((string) $validated['gender']) === 'P' ? 'FEMALE' : 'MALE';
                $genderId = $dc->table('reference_values')
                    ->where('code', $genderCode)
                    ->value('id');
                if ($genderId) {
                    $personUpdates['gender_id'] = $genderId;
                }
            }

            if (! empty($validated['religion'])) {
                $religionName = $this->normalizeReligion((string) $validated['religion']);
                $religionId = $dc->table('reference_values')
                    ->whereRaw('LOWER(name) = ?', [strtolower($religionName)])
                    ->value('id');
                if ($religionId) {
                    $personUpdates['religion_id'] = $religionId;
                }
            }

            $dc->table('persons')->where('id', $pid)->update($personUpdates);

            if (! empty($validated['address'])) {
                $existingAddrId = $dc->table('person_addresses')
                    ->where('person_id', $pid)
                    ->whereNull('deleted_at')
                    ->orderByDesc('is_main')
                    ->value('id');
                if ($existingAddrId) {
                    $dc->table('person_addresses')
                        ->where('id', $existingAddrId)
                        ->update([
                            'address' => trim((string) $validated['address']),
                            'updated_at' => now(),
                        ]);
                }
            }

            $phoneValue = $validated['phone'] ?? $validated['guardian_phone'] ?? null;
            if (! empty($phoneValue)) {
                $mobileTypeIds = $dc->table('reference_values')
                    ->whereIn('code', ['MOBILE', 'WHATSAPP', 'PHONE'])
                    ->pluck('id');
                if ($mobileTypeIds->isNotEmpty()) {
                    $existingContactId = $dc->table('person_contacts')
                        ->where('person_id', $pid)
                        ->whereIn('contact_type_id', $mobileTypeIds)
                        ->whereNull('deleted_at')
                        ->orderByDesc('is_main')
                        ->orderBy('id')
                        ->value('id');
                    if ($existingContactId) {
                        $dc->table('person_contacts')
                            ->where('id', $existingContactId)
                            ->update([
                                'value' => trim((string) $phoneValue),
                                'updated_at' => now(),
                            ]);
                    }
                }
            }

            if ($user) {
                $dc->table('users')
                    ->whereRaw('LOWER(email) = ?', [strtolower((string) $user->email)])
                    ->update([
                        'name' => trim((string) $validated['full_name']),
                        'updated_at' => now(),
                    ]);
            }
        } catch (\Throwable) {
            // Best-effort sync; jangan gagalkan response utama jika datacenter sedang terputus
        }
    }

    /**
     * Susun detail lengkap biodata siswa, guru, staf, atau admin sesuai web.
     *
     * @param  array<string, mixed>|null  $caps
     * @return array<string, mixed>
     */
    private function buildDetailedProfile(?Person $person, ?User $user, ?array $caps = null): array
    {
        if (! $person) {
            return [
                'person_type' => 'ADMIN',
                'full_name' => $user?->name ?? 'Administrator',
                'identity_number' => 'ADMIN-SSO',
                'gender' => 'L',
                'unit_placement' => 'Semua Unit',
                'role_label' => $caps['role_label'] ?? 'Administrator Pusat',
                'birth_place' => '',
                'birth_date' => '',
                'education' => '',
                'employment_status' => 'Administrator Sistem',
                'main_subject' => '',
                'role_title' => $caps['role_label'] ?? 'Administrator Pusat',
                'phone' => $user?->phone ?? '',
                'address' => 'SMK Al-Mujtama\' Pamekasan',
                'bio' => $user?->bio ?? '',
                'sso_account' => $user?->email ?? '',
                'rfid_uid' => 'TIDAK-TERIKAT',
                'photo_url' => $this->resolvePhotoUrl($user?->avatar_path),
            ];
        }

        $dc = $this->loadDatacenterBiodataFallback($person);

        if ($person->person_type === 'STUDENT') {
            $person->load(['studentProfile', 'activeRfidCredential', 'activeClassEnrollment.schoolClass.major']);
            $sp = $person->studentProfile;
            $dcGender = $this->firstNonEmpty($dc['gender_code'] ?? null, $dc['gender_name'] ?? null);
            $localGender = trim((string) ($person->gender ?? ''));
            $gender = ($localGender === '' || (strtolower(trim((string) $person->unit_placement)) === 'putri' && $this->normalizeGender($dcGender) === 'P'))
                ? $this->normalizeGender($dcGender, $person->unit_placement)
                : $this->normalizeGender($localGender, $person->unit_placement);

            return [
                'person_type' => 'STUDENT',
                'full_name' => $this->firstNonEmpty($person->full_name, $dc['full_name'] ?? null) ?: '-',
                'identity_number' => $person->identity_number ?? '-',
                'gender' => $gender,
                'unit_placement' => $person->unit_placement ?: ($gender === 'P' ? 'Putri' : 'Putra'),
                'class_name' => $person->activeClassEnrollment?->schoolClass?->class_name ?? '-',
                'major_name' => $person->activeClassEnrollment?->schoolClass?->major?->name ?? '-',
                'birth_place' => $this->firstNonEmpty($sp?->birth_place, $dc['birth_place'] ?? null),
                'birth_date' => $this->formatIsoDate($sp?->birth_date ?: ($dc['birth_date'] ?? null)),
                'religion' => $this->normalizeReligion($this->firstNonEmpty($sp?->religion, $dc['religion'] ?? null) ?: 'Islam'),
                'phone' => $this->firstNonEmpty($sp?->phone, $person->guardian_phone, $dc['phone'] ?? null),
                'address' => $this->firstNonEmpty($sp?->address, $dc['address'] ?? null),
                'guardian_name' => $this->firstNonEmpty($sp?->guardian_name, $dc['guardian_name'] ?? null),
                'guardian_relation' => $this->firstNonEmpty($sp?->guardian_relation, $dc['guardian_relation'] ?? null) ?: 'Ayah Kandung',
                'guardian_job' => $this->firstNonEmpty($sp?->guardian_job, $dc['guardian_job'] ?? null),
                'guardian_phone' => $this->firstNonEmpty($person->guardian_phone, $dc['guardian_phone'] ?? null, $sp?->phone),
                'sso_account' => $this->firstNonEmpty($sp?->sso_account, $user?->email, $dc['email'] ?? null),
                'rfid_uid' => $person->activeRfidCredential?->credential_value ?? 'BELUM-TAUT',
                'photo_url' => $this->resolvePhotoUrl($sp?->photo ?? $user?->avatar_path),
            ];
        }

        if ($person->person_type === 'STAFF') {
            $person->load(['staffProfile', 'activeRfidCredential']);
            $sf = $person->staffProfile;
            $hasExt = Schema::hasColumn('staff_profiles', 'photo');
            $gender = $this->normalizeGender($person->gender ?: ($dc['gender_code'] ?? null), $person->unit_placement);

            return [
                'person_type' => 'STAFF',
                'full_name' => $this->firstNonEmpty($person->full_name, $dc['full_name'] ?? null) ?: '-',
                'identity_number' => $person->identity_number ?? '-',
                'gender' => $gender,
                'unit_placement' => $person->unit_placement ?: ($gender === 'P' ? 'Putri' : 'Putra'),
                'birth_place' => $this->firstNonEmpty($hasExt ? ($sf?->birth_place ?? null) : null, $dc['birth_place'] ?? null),
                'birth_date' => $this->formatIsoDate(($hasExt ? ($sf?->birth_date ?? null) : null) ?: ($dc['birth_date'] ?? null)),
                'education' => $hasExt ? ($sf?->education ?? '') : '',
                'employment_status' => $hasExt ? ($sf?->employment_status ?? 'Staf Yayasan') : 'Staf Yayasan',
                'main_subject' => $sf?->work_unit ?? 'Tata Usaha & Operasional SMK',
                'role_title' => $sf?->position_title ?? 'Staf Kependidikan',
                'phone' => $this->firstNonEmpty($sf?->phone, $user?->phone, $dc['phone'] ?? null),
                'address' => $this->firstNonEmpty($hasExt ? ($sf?->address ?? null) : null, $dc['address'] ?? null),
                'bio' => $user?->bio ?? '',
                'sso_account' => $this->firstNonEmpty($hasExt ? ($sf?->sso_account ?? null) : null, $user?->email, $dc['email'] ?? null),
                'rfid_uid' => $person->activeRfidCredential?->credential_value ?? 'BELUM-TAUT',
                'photo_url' => $this->resolvePhotoUrl(($hasExt ? ($sf?->photo ?? null) : null) ?? $user?->avatar_path),
            ];
        }

        $person->load(['teacherProfile', 'activeRfidCredential']);
        $tp = $person->teacherProfile;
        $gender = $this->normalizeGender($person->gender ?: ($dc['gender_code'] ?? null), $person->unit_placement);

        return [
            'person_type' => $person->person_type,
            'full_name' => $this->firstNonEmpty($person->full_name, $dc['full_name'] ?? null) ?: '-',
            'identity_number' => $person->identity_number ?? '-',
            'gender' => $gender,
            'unit_placement' => $person->unit_placement ?: ($gender === 'P' ? 'Putri' : 'Putra'),
            'birth_place' => $this->firstNonEmpty($tp?->birth_place, $dc['birth_place'] ?? null),
            'birth_date' => $this->formatIsoDate($tp?->birth_date ?: ($dc['birth_date'] ?? null)),
            'education' => $tp?->education ?? '',
            'employment_status' => $tp?->employment_status ?? '',
            'main_subject' => $tp?->main_subject ?? '',
            'role_title' => $tp?->role_title ?? '',
            'phone' => $this->firstNonEmpty($tp?->phone, $user?->phone, $dc['phone'] ?? null),
            'address' => $this->firstNonEmpty($tp?->address, $dc['address'] ?? null),
            'bio' => $user?->bio ?? '',
            'sso_account' => $this->firstNonEmpty($tp?->sso_account, $user?->email, $dc['email'] ?? null),
            'rfid_uid' => $person->activeRfidCredential?->credential_value ?? 'BELUM-TAUT',
            'photo_url' => $this->resolvePhotoUrl($tp?->photo ?? $user?->avatar_path),
        ];
    }

    /**
     * Bangun payload portal nyata untuk guru langsung dari database SMK Pro.
     *
     * @param  array<string, mixed>  $caps
     * @return array<string, mixed>
     */
    private function buildTeacherPortalPayload(?Person $teacher, ?User $user = null, array $caps = []): array
    {
        if (! $teacher) {
            return $this->buildOperationsPortalPayload(null, $user, 'admin', $caps);
        }

        $teacher->load(['teacherProfile', 'activeRfidCredential.device']);
        $tp = $teacher->teacherProfile;
        $dc = $this->loadDatacenterBiodataFallback($teacher);

        $activeYear = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::query()->latest('id')->first();
        $activeSem = Semester::query()->where('is_active', true)->first()
            ?? Semester::query()->latest('id')->first();

        $baseName = trim(explode(',', (string) $teacher->full_name)[0]);
        $schedules = AcademicSchedule::query()
            ->with(['subject:id,subject_code,subject_name,weekly_hours', 'schoolClass:id,class_name'])
            ->where('status', 'ACTIVE')
            ->where(function ($q) use ($teacher, $baseName): void {
                $q->whereRaw('LOWER(TRIM(teacher_name)) = ?', [strtolower(trim($teacher->full_name))])
                    ->when($baseName !== '', fn ($sq) => $sq->orWhere('teacher_name', 'like', "%{$baseName}%"));
            })
            ->orderBy('id')
            ->get();

        $formattedSchedules = $schedules->map(fn (AcademicSchedule $schedule): array => [
            'id' => $schedule->id,
            'day' => $schedule->day_name,
            'time_range' => $schedule->time_range,
            'subject_code' => $schedule->subject?->subject_code ?? '',
            'subject' => $schedule->subject?->subject_name ?? 'Mata Pelajaran',
            'class_name' => $schedule->schoolClass?->class_name ?? '-',
            'room' => $schedule->room_name ?? 'Ruang Kelas',
            'jp_slot' => $schedule->jp_slot ?? 'JP 1',
            'campus_unit' => $schedule->campus_unit ?? 'Putra',
        ])->values()->all();

        $attendances = Attendance::query()
            ->with(['firstCheckInEvent.device:id,device_name'])
            ->where('person_id', $teacher->id)
            ->orderByDesc('attendance_date')
            ->limit(15)
            ->get();

        $todayWibStr = now('Asia/Jakarta')->toDateString();
        $todayAtt = $attendances->first(fn (Attendance $a): bool => $a->attendance_date?->toDateString() === $todayWibStr);
        $todayStatus = match (strtoupper((string) ($todayAtt?->attendance_status ?? ''))) {
            'PRESENT', 'AUTO' => 'Hadir Tepat Waktu',
            'OFFICIAL_DUTY' => 'Tugas Luar',
            'LATE' => 'Terlambat',
            'IZIN', 'LEAVE', 'EXCUSED', 'PERMISSION' => 'Izin',
            'SAKIT', 'SICK' => 'Sakit',
            'ALPHA', 'ABSENT' => 'Tidak Hadir',
            default => 'Belum Tap Gerbang',
        };
        $todayTimeWib = $todayAtt?->first_check_in_at
            ? $todayAtt->first_check_in_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
            : '--:--:-- WIB';

        $gateLogs = $attendances->map(fn (Attendance $att): array => [
            'date_label' => $att->attendance_date?->locale('id')->translatedFormat('l, d M Y') ?? '-',
            'day_number' => (int) ($att->attendance_date?->day ?? 1),
            'status' => match ($att->attendance_status) {
                'LATE' => 'terlambat',
                'IZIN', 'LEAVE', 'EXCUSED' => 'izin',
                'SAKIT', 'SICK' => 'sakit',
                'ALPHA', 'ABSENT' => 'alpa',
                default => 'hadir',
            },
            'tap_in_wib' => $att->first_check_in_at
                ? $att->first_check_in_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
                : '-',
            'tap_out_wib' => $att->last_check_out_at
                ? $att->last_check_out_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
                : '-',
            'gate_name' => $att->firstCheckInEvent?->device?->device_name ?? 'Gerbang Utama',
            'note' => $att->notes ?: 'Tercatat otomatis oleh sistem gerbang SMK Pro',
        ])->values()->all();

        $instName = (string) (SystemSetting::query()->where('setting_key', 'app_name')->value('setting_value') ?: 'SMK Al-Mujtama\'');

        $teacherGender = $this->normalizeGender($teacher->gender ?: ($dc['gender_code'] ?? null), $teacher->unit_placement);

        return [
            'capabilities' => $caps,
            'teacher' => [
                'id' => $teacher->id,
                'nip' => $teacher->identity_number ?? '-',
                'name' => $teacher->full_name,
                'gender' => $teacherGender,
                'unit' => $teacher->unit_placement ?: ($teacherGender === 'P' ? 'Putri' : 'Putra'),
                'status' => $teacher->status,
                'main_subject' => $tp?->main_subject ?? '-',
                'role_title' => $tp?->role_title ?? 'Guru Pengampu',
                'education' => $tp?->education ?? '-',
                'employment_status' => $tp?->employment_status ?? '-',
                'phone' => $this->firstNonEmpty($tp?->phone, $user?->phone, $dc['phone'] ?? null),
                'address' => $this->firstNonEmpty($tp?->address, $dc['address'] ?? null),
                'birth_place' => $this->firstNonEmpty($tp?->birth_place, $dc['birth_place'] ?? null),
                'birth_date' => $this->formatIsoDate($tp?->birth_date ?: ($dc['birth_date'] ?? null)),
                'sso_account' => $this->firstNonEmpty($tp?->sso_account, $user?->email, $dc['email'] ?? null),
                'rfid_uid' => $teacher->activeRfidCredential?->credential_value ?? 'BELUM-TAUT',
                'today_status' => $todayStatus,
                'today_time_wib' => $todayTimeWib,
                'photo_url' => $this->resolvePhotoUrl($tp?->photo ?? $user?->avatar_path),
            ],
            'weekly_schedule' => $formattedSchedules,
            'gate_logs' => $gateLogs,
            'total_classes' => $schedules->count(),
            'academic_year' => $activeYear?->name ?? '2026/2027',
            'semester' => ucfirst(strtolower($activeSem?->name ?? 'Ganjil')),
            'institution_name' => $instName,
            'institution_address' => 'Pamekasan, Jawa Timur',
        ];
    }

    /**
     * Bangun payload dinamis untuk peran Staf/Tendik & Admin/Pimpinan dari database SMK Pro.
     *
     * @param  array<string, mixed>  $caps
     * @return array<string, mixed>
     */
    private function buildOperationsPortalPayload(
        ?Person $person,
        ?User $user,
        string $role,
        array $caps = [],
    ): array {
        $activeYear = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::query()->latest('id')->first();
        $activeSem = Semester::query()->where('is_active', true)->first()
            ?? Semester::query()->latest('id')->first();
        $instName = (string) (SystemSetting::query()->where('setting_key', 'app_name')->value('setting_value') ?: 'SMK Al-Mujtama\'');

        $todayWibStr = now('Asia/Jakarta')->toDateString();

        $totalStudents = Person::query()->where('person_type', 'STUDENT')->where('status', 'ACTIVE')->count();
        $totalTeachers = Person::query()->where('person_type', 'TEACHER')->where('status', 'ACTIVE')->count();
        $totalStaff = Person::query()->where('person_type', 'STAFF')->where('status', 'ACTIVE')->count();
        $activeClasses = SchoolClass::query()->where('status', 'ACTIVE')->count();
        $activeGates = AttendanceDevice::query()->where('status', 'ACTIVE')->count();

        $todayAttendances = Attendance::query()
            ->join('people as p', 'p.id', '=', 'attendances.person_id')
            ->whereDate('attendances.attendance_date', $todayWibStr)
            ->get(['p.person_type', 'attendances.attendance_status']);

        $presentStudentsToday = $todayAttendances
            ->where('person_type', 'STUDENT')
            ->whereIn('attendance_status', ['PRESENT', 'LATE', 'AUTO', 'OFFICIAL_DUTY'])
            ->count();
        $lateStudentsToday = $todayAttendances
            ->where('person_type', 'STUDENT')
            ->where('attendance_status', 'LATE')
            ->count();
        $presentTeachersToday = $todayAttendances
            ->where('person_type', 'TEACHER')
            ->whereIn('attendance_status', ['PRESENT', 'LATE', 'AUTO', 'OFFICIAL_DUTY'])
            ->count();

        $totalTapsToday = AttendanceEvent::query()
            ->whereDate('event_time', $todayWibStr)
            ->count();

        $pendingPermitsCount = AttendancePermission::query()->where('status', 'SUBMITTED')->count();
        $approvedPermitsCount = AttendancePermission::query()->where('status', 'APPROVED')->count();

        $studentRule = AttendanceRule::query()
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->first();
        $checkInWindow = $studentRule
            ? substr((string) $studentRule->min_check_in, 0, 5).' – '.substr((string) ($studentRule->tolerance_end ?: $studentRule->on_time_end), 0, 5).' WIB'
            : '06:30 – 07:15 WIB';

        $liveGateFeed = [];
        if ($caps['can_view_live_gate_feed'] ?? true) {
            $liveGateFeed = AttendanceEvent::query()
                ->with([
                    'person:id,full_name,person_type,unit_placement',
                    'person.activeClassEnrollment:id,person_id,class_id',
                    'person.activeClassEnrollment.schoolClass:id,class_name',
                    'device:id,device_name',
                ])
                ->orderByDesc('event_time')
                ->orderByDesc('id')
                ->limit(25)
                ->get()
                ->map(function (AttendanceEvent $ev): array {
                    $p = $ev->person;
                    $typeLabel = match ($p?->person_type) {
                        'STUDENT' => 'Siswa',
                        'TEACHER' => 'Guru',
                        'STAFF' => 'Staf',
                        default => 'Civitas',
                    };
                    $unitOrClass = $p?->activeClassEnrollment?->schoolClass?->class_name
                        ?: ('Unit '.($p?->unit_placement ?? 'SMK'));

                    return [
                        'id' => $ev->id,
                        'person_name' => $p?->full_name ?? 'Civitas SMK',
                        'person_type_label' => $typeLabel,
                        'unit_or_class' => $unitOrClass,
                        'device_name' => $ev->device?->device_name ?? 'Gerbang Utama',
                        'event_type' => $ev->event_type === 'CHECK_OUT' ? 'Pulang' : 'Masuk',
                        'validation_status' => $ev->validation_status ?: 'VALID',
                        'time_wib' => $ev->event_time
                            ? $ev->event_time->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
                            : '-',
                        'date_label' => $ev->event_time
                            ? $ev->event_time->timezone('Asia/Jakarta')->locale('id')->translatedFormat('d M Y')
                            : '-',
                    ];
                })
                ->values()
                ->all();
        }

        $hasAttachmentCols = AttendancePermissionService::hasAttachmentColumns();
        $pendingPermissions = [];
        if ($caps['can_manage_permits'] ?? false) {
            $pendingPermissions = AttendancePermission::query()
                ->with([
                    'permissionType:id,name',
                    'persons:id,full_name',
                    'persons.activeClassEnrollment:id,person_id,class_id',
                    'persons.activeClassEnrollment.schoolClass:id,class_name',
                ])
                ->orderByRaw("CASE status WHEN 'SUBMITTED' THEN 0 WHEN 'DRAFT' THEN 1 ELSE 2 END")
                ->orderByDesc('start_at')
                ->orderByDesc('id')
                ->limit(25)
                ->get()
                ->map(function (AttendancePermission $prm) use ($hasAttachmentCols): array {
                    $firstStudent = $prm->persons->first();
                    $s = $prm->start_at?->format('d/m/Y') ?? '-';
                    $e = $prm->end_at?->format('d/m/Y') ?? $s;
                    $attName = $hasAttachmentCols ? ($prm->attachment_name ?: null) : null;
                    $attUrl = $hasAttachmentCols ? AttendancePermissionService::mobileAttachmentUrl($prm) : null;
                    $ext = strtolower((string) pathinfo((string) (($prm->attachment_path ?? '') ?: $attName), PATHINFO_EXTENSION));

                    return [
                        'id' => $prm->id,
                        'code' => $prm->permission_code ?? ('PRZ-'.$prm->id),
                        'student_name' => $firstStudent?->full_name ?? 'Siswa',
                        'class_name' => $firstStudent?->activeClassEnrollment?->schoolClass?->class_name ?? '-',
                        'type_name' => $prm->permissionType?->name ?? $prm->title,
                        'date_range' => $s === $e ? $s : "$s - $e",
                        'reason' => $prm->reason ?: '-',
                        'status' => $prm->status ?: 'SUBMITTED',
                        'attachment_name' => $attName,
                        'attachment_url' => $attUrl,
                        'attachment_is_image' => in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true),
                    ];
                })
                ->values()
                ->all();
        }

        $personalGateLogs = [];
        $todayStatus = $role === 'admin' ? 'Administrator Sistem' : 'Belum Tap Gerbang';
        $todayTimeWib = $role === 'admin' ? 'Aktif Online' : '--:--:-- WIB';

        if ($person) {
            $person->load(['staffProfile', 'teacherProfile', 'activeRfidCredential']);
            $ownAttendances = Attendance::query()
                ->with(['firstCheckInEvent.device:id,device_name'])
                ->where('person_id', $person->id)
                ->orderByDesc('attendance_date')
                ->limit(15)
                ->get();

            $todayOwn = $ownAttendances->first(fn (Attendance $a): bool => $a->attendance_date?->toDateString() === $todayWibStr);
            $todayStatus = match (strtoupper((string) ($todayOwn?->attendance_status ?? ''))) {
                'PRESENT', 'AUTO' => 'Hadir Tepat Waktu',
                'OFFICIAL_DUTY' => 'Tugas Luar',
                'LATE' => 'Terlambat',
                'IZIN', 'LEAVE', 'EXCUSED', 'PERMISSION' => 'Izin',
                'SAKIT', 'SICK' => 'Sakit',
                'ALPHA', 'ABSENT' => 'Tidak Hadir',
                default => 'Belum Tap Gerbang',
            };
            $todayTimeWib = $todayOwn?->first_check_in_at
                ? $todayOwn->first_check_in_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
                : '--:--:-- WIB';

            $personalGateLogs = $ownAttendances->map(fn (Attendance $att): array => [
                'date_label' => $att->attendance_date?->locale('id')->translatedFormat('l, d M Y') ?? '-',
                'day_number' => (int) ($att->attendance_date?->day ?? 1),
                'status' => match ($att->attendance_status) {
                    'LATE' => 'terlambat',
                    'IZIN', 'LEAVE', 'EXCUSED' => 'izin',
                    'SAKIT', 'SICK' => 'sakit',
                    'ALPHA', 'ABSENT' => 'alpa',
                    default => 'hadir',
                },
                'tap_in_wib' => $att->first_check_in_at
                    ? $att->first_check_in_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
                    : '-',
                'tap_out_wib' => $att->last_check_out_at
                    ? $att->last_check_out_at->timezone('Asia/Jakarta')->format('H:i:s').' WIB'
                    : '-',
                'gate_name' => $att->firstCheckInEvent?->device?->device_name ?? 'Gerbang Utama',
                'note' => $att->notes ?: 'Tercatat otomatis oleh sistem gerbang SMK Pro',
            ])->values()->all();
        }

        $detailed = $this->buildDetailedProfile($person, $user, $caps);
        $sf = $person?->staffProfile;
        $hasStaffExt = $person && $person->person_type === 'STAFF' && Schema::hasColumn('staff_profiles', 'photo');

        return [
            'capabilities' => $caps,
            'profile' => [
                'id' => $person?->id ?? ($user?->id ?? 0),
                'name' => $detailed['full_name'],
                'nip' => $detailed['identity_number'],
                'email' => $detailed['sso_account'],
                'username' => $user?->name ?? '',
                'gender' => $detailed['gender'],
                'unit' => $detailed['unit_placement'],
                'role_label' => $caps['role_label'] ?? 'Operasional Sekolah',
                'position_title' => $sf?->position_title ?? ($detailed['role_title'] ?? 'Administrator'),
                'work_unit' => $sf?->work_unit ?? ($detailed['main_subject'] ?: 'Manajemen Pusat'),
                'campus_location' => $sf?->campus_location ?? ($person ? 'Unit SMK '.$person->unit_placement : 'Semua Unit SMK'),
                'phone' => $detailed['phone'],
                'address' => $detailed['address'],
                'birth_place' => $detailed['birth_place'],
                'birth_date' => $detailed['birth_date'],
                'education' => $hasStaffExt ? ($sf?->education ?? '') : ($detailed['education'] ?? ''),
                'rfid_uid' => $detailed['rfid_uid'],
                'today_status' => $todayStatus,
                'today_time_wib' => $todayTimeWib,
                'photo_url' => $detailed['photo_url'],
                'has_person_record' => $person !== null,
            ],
            'school_summary' => [
                'total_students' => $totalStudents,
                'present_students_today' => $presentStudentsToday,
                'late_students_today' => $lateStudentsToday,
                'total_teachers' => $totalTeachers,
                'present_teachers_today' => $presentTeachersToday,
                'total_staff' => $totalStaff,
                'active_classes' => $activeClasses,
                'pending_permits' => $pendingPermitsCount,
                'approved_permits' => $approvedPermitsCount,
                'total_taps_today' => $totalTapsToday,
                'active_gates' => $activeGates,
                'check_in_window' => $checkInWindow,
                'academic_year' => $activeYear?->name ?? '2026/2027',
                'semester' => ucfirst(strtolower($activeSem?->name ?? 'Ganjil')),
                'institution_name' => $instName,
            ],
            'gate_logs' => $personalGateLogs,
            'live_gate_feed' => $liveGateFeed,
            'pending_permissions' => $pendingPermissions,
            'academic_year' => $activeYear?->name ?? '2026/2027',
            'semester' => ucfirst(strtolower($activeSem?->name ?? 'Ganjil')),
            'institution_name' => $instName,
            'institution_address' => 'Pamekasan, Jawa Timur',
        ];
    }
}
