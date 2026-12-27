<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendancePermission;
use App\Models\AttendancePermissionPerson;
use App\Models\AttendancePermissionStatus;
use App\Models\PermissionType;
use App\Models\Person;
use App\Models\Semester;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AttendancePermissionService
{
    public static function hasAttachmentColumns(): bool
    {
        static $cached = null;
        if ($cached !== null) {
            return $cached;
        }

        return $cached = Schema::hasTable('attendance_permissions')
            && Schema::hasColumn('attendance_permissions', 'attachment_path')
            && Schema::hasColumn('attendance_permissions', 'attachment_name');
    }

    /**
     * @return array{name: ?string, path: ?string}
     */
    public static function storeUploadedAttachment(?UploadedFile $file): array
    {
        if (! $file || ! $file->isValid()) {
            return ['name' => null, 'path' => null];
        }

        $origName = pathinfo($file->getClientOriginalName(), PATHINFO_BASENAME);
        $ext = strtolower($file->getClientOriginalExtension() ?: $file->guessExtension() ?: 'jpg');
        if (! in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], true)) {
            $ext = 'jpg';
        }

        $filename = 'izin_'.now()->format('YmdHis').'_'.Str::random(10).'.'.$ext;
        $storedPath = $file->storeAs('permissions', $filename, 'public');

        return [
            'name' => $origName !== '' ? Str::limit($origName, 240, '') : $filename,
            'path' => $storedPath ?: null,
        ];
    }

    /**
     * @return array{name: ?string, path: ?string}
     */
    public static function storeBase64Attachment(?string $rawBase64, ?string $rawName = null): array
    {
        $payload = trim((string) $rawBase64);
        if ($payload === '') {
            return ['name' => null, 'path' => null];
        }

        $detectedExt = null;
        if (preg_match('/^data:([^;]+);base64,(.+)$/s', $payload, $matches)) {
            $mime = strtolower(trim($matches[1]));
            $payload = $matches[2];
            $detectedExt = match ($mime) {
                'image/png' => 'png',
                'image/webp' => 'webp',
                'application/pdf' => 'pdf',
                'image/jpeg', 'image/jpg' => 'jpg',
                default => null,
            };
        }

        $binary = base64_decode($payload, true);
        if ($binary === false || strlen($binary) < 16 || strlen($binary) > 6 * 1024 * 1024) {
            return ['name' => null, 'path' => null];
        }

        if ($detectedExt === null) {
            if (str_starts_with($binary, '%PDF')) {
                $detectedExt = 'pdf';
            } elseif (str_starts_with($binary, "\x89PNG\r\n\x1a\n")) {
                $detectedExt = 'png';
            } elseif (str_starts_with($binary, 'RIFF') && substr($binary, 8, 4) === 'WEBP') {
                $detectedExt = 'webp';
            } elseif (str_starts_with($binary, "\xFF\xD8\xFF")) {
                $detectedExt = 'jpg';
            } else {
                $rawExt = strtolower(pathinfo((string) $rawName, PATHINFO_EXTENSION));
                $detectedExt = in_array($rawExt, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], true) ? $rawExt : 'jpg';
            }
        }

        $filename = 'izin_'.now()->format('YmdHis').'_'.Str::random(10).'.'.$detectedExt;
        $relativePath = 'permissions/'.$filename;
        Storage::disk('public')->put($relativePath, $binary);

        $cleanName = basename(trim((string) $rawName));
        if ($cleanName === '' || $cleanName === '.' || $cleanName === '..') {
            $cleanName = $filename;
        }

        return [
            'name' => Str::limit($cleanName, 240, ''),
            'path' => $relativePath,
        ];
    }

    public static function signedAttachmentSignature(AttendancePermission $permission): string
    {
        return hash_hmac(
            'sha256',
            $permission->id.'|'.ltrim((string) ($permission->attachment_path ?? ''), '/'),
            (string) config('app.key'),
        );
    }

    public static function mobileAttachmentUrl(AttendancePermission $permission): ?string
    {
        $path = ltrim((string) ($permission->attachment_path ?? ''), '/');
        if ($path === '' || ! Storage::disk('public')->exists($path)) {
            return null;
        }

        return url('/api/mobile/v1/permissions/'.$permission->id.'/attachment?sig='.self::signedAttachmentSignature($permission));
    }

    /**
     * Ambil daftar pengajuan perizinan siswa terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, AttendancePermission>,
     *     summary: array<string, int>,
     *     type_options: array<int, array<string, mixed>>,
     *     student_options: array<int, array<string, mixed>>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $status, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedStatus = trim($status);
        $trimmedSearch = trim($search);

        $columns = AttendancePermission::LIST_COLUMNS;
        if (self::hasAttachmentColumns()) {
            $columns = array_merge($columns, ['attachment_name', 'attachment_path']);
        }

        $query = AttendancePermission::query()
            ->select($columns)
            ->with([
                'permissionType:id,code,name,attendance_impact',
                'persons:id,full_name,unit_placement',
                'persons.activeClassEnrollment:id,person_id,class_id',
                'persons.activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->orderByDesc('start_at')
            ->orderByDesc('id');

        if (in_array($trimmedStatus, ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'], true)) {
            $query->where('status', $trimmedStatus);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('permission_code', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('title', 'like', '%'.$trimmedSearch.'%')
                    ->orWhereHas('persons', fn ($q) => $q->where('full_name', 'like', '%'.$trimmedSearch.'%'))
                    ->orWhereHas('permissionType', fn ($q) => $q->where('name', 'like', '%'.$trimmedSearch.'%'));
            });
        }

        $typeOptions = PermissionType::query()
            ->select(['id', 'code', 'name', 'free_gate', 'attendance_impact'])
            ->where('is_active', true)
            ->orderBy('id')
            ->get()
            ->map(fn (PermissionType $t): array => [
                'id' => $t->id,
                'code' => $t->code,
                'name' => $t->name,
                'free_gate' => (bool) $t->free_gate,
                'attendance_impact' => $t->attendance_impact,
            ])
            ->all();

        $studentOptions = Person::query()
            ->select(['id', 'full_name', 'identity_number', 'unit_placement'])
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->with([
                'activeClassEnrollment:id,person_id,class_id',
                'activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->orderBy('full_name')
            ->get()
            ->map(fn (Person $p): array => [
                'id' => $p->id,
                'full_name' => $p->full_name,
                'identity_number' => $p->identity_number,
                'unit_placement' => $p->unit_placement,
                'class_name' => $p->activeClassEnrollment?->schoolClass?->class_name ?? '-',
            ])
            ->all();

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'type_options' => $typeOptions,
            'student_options' => $studentOptions,
            'selected_columns' => AttendancePermission::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil detail alasan, peserta terdaftar, dan riwayat status persetujuan secara lazy.
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(AttendancePermission $permission): array
    {
        $hasAttachments = self::hasAttachmentColumns();
        $columns = AttendancePermission::LAZY_DETAIL_COLUMNS;
        if ($hasAttachments) {
            $columns = array_merge($columns, ['attachment_name', 'attachment_path']);
        }

        $loaded = AttendancePermission::query()
            ->select($columns)
            ->with([
                'persons:id,full_name,identity_number,unit_placement',
                'persons.activeClassEnrollment:id,person_id,class_id',
                'persons.activeClassEnrollment.schoolClass:id,class_name',
                'statuses:id,permission_id,status,notes,changed_by_name,changed_at',
            ])
            ->findOrFail($permission->id);

        $attachmentPath = $hasAttachments ? ($loaded->attachment_path ?? null) : null;
        $attachmentName = $hasAttachments ? ($loaded->attachment_name ?? null) : null;
        $ext = strtolower((string) pathinfo((string) ($attachmentPath ?: $attachmentName), PATHINFO_EXTENSION));

        return [
            'id' => $loaded->id,
            'reason' => $loaded->reason,
            'attachment_name' => $attachmentName,
            'has_attachment' => ! empty($attachmentPath),
            'attachment_url' => ! empty($attachmentPath)
                ? route('kesiswaan.perizinan.attachment', ['permission' => $loaded->id], false)
                : null,
            'attachment_is_image' => in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true),
            'persons' => $loaded->persons->map(fn (Person $p): array => [
                'id' => $p->id,
                'full_name' => $p->full_name,
                'identity_number' => $p->identity_number,
                'unit_placement' => $p->unit_placement,
                'class_name' => $p->activeClassEnrollment?->schoolClass?->class_name ?? '-',
            ])->all(),
            'statuses' => $loaded->statuses->map(fn (AttendancePermissionStatus $s): array => [
                'id' => $s->id,
                'status' => $s->status,
                'notes' => $s->notes,
                'changed_by_name' => $s->changed_by_name,
                'changed_at' => $s->changed_at?->toIso8601String(),
            ])->all(),
            'selected_columns' => $columns,
        ];
    }

    /**
     * Buat pengajuan perizinan baru (personal maupun rombongan) dan catat timeline status.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: AttendancePermission, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function create(array $data, ?string $actorName = null, ?UploadedFile $attachmentFile = null): array
    {
        $created = DB::transaction(function () use ($data, $actorName, $attachmentFile): AttendancePermission {
            $personIds = array_values(array_unique(array_map('intval', (array) $data['person_ids'])));
            $validStudentsCount = Person::query()
                ->whereIn('id', $personIds)
                ->where('person_type', 'STUDENT')
                ->where('status', 'ACTIVE')
                ->count();

            if ($validStudentsCount !== count($personIds)) {
                throw ValidationException::withMessages([
                    'person_ids' => 'Sebagian siswa yang dipilih tidak ditemukan atau tidak berstatus aktif.',
                ]);
            }

            $type = PermissionType::query()->findOrFail((int) $data['permission_type_id']);
            $nextNumber = ((int) AttendancePermission::query()->max('id')) + 1;
            $code = 'PRZ-'.now()->format('Y').'-'.str_pad((string) $nextNumber, 3, '0', STR_PAD_LEFT);
            $title = trim((string) ($data['title'] ?? ''));
            if ($title === '') {
                $title = $type->name;
            }

            $payload = [
                'permission_uuid' => (string) Str::uuid(),
                'permission_code' => $code,
                'permission_type_id' => $type->id,
                'title' => $title,
                'reason' => trim((string) $data['reason']),
                'start_at' => $data['start_at'],
                'end_at' => $data['end_at'],
                'scope_type' => $data['scope_type'] ?? 'FULL_DAY',
                'free_gate' => (bool) $data['free_gate'],
                'status' => 'SUBMITTED',
                'requested_by_person_id' => $personIds[0],
            ];

            if (self::hasAttachmentColumns() && $attachmentFile !== null) {
                $stored = self::storeUploadedAttachment($attachmentFile);
                if ($stored['path'] !== null) {
                    $payload['attachment_name'] = $stored['name'];
                    $payload['attachment_path'] = $stored['path'];
                }
            }

            $permission = AttendancePermission::query()->create($payload);

            foreach ($personIds as $personId) {
                AttendancePermissionPerson::query()->create([
                    'permission_id' => $permission->id,
                    'person_id' => $personId,
                    'created_at' => now(),
                ]);
            }

            AttendancePermissionStatus::query()->create([
                'permission_id' => $permission->id,
                'status' => 'SUBMITTED',
                'notes' => 'Pengajuan perizinan dicatat untuk '.$validStudentsCount.' siswa.',
                'changed_by_name' => $actorName ?: 'Operator Kesiswaan',
                'changed_at' => now(),
                'created_at' => now(),
            ]);

            return $permission;
        });

        return [
            'record' => $this->loadProjected($created->id),
            'detail' => $this->getLazyDetail($created),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Setujui atau tolak pengajuan perizinan secara atomik dan catat riwayat status.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: AttendancePermission, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function decide(AttendancePermission $permission, array $data, ?string $actorName = null): array
    {
        DB::transaction(function () use ($permission, $data, $actorName): void {
            $status = $data['status'];
            $approverName = $actorName ?: 'Waka Kesiswaan / Guru BK';
            $freeGate = array_key_exists('free_gate', $data)
                ? ($status === 'APPROVED' && (bool) $data['free_gate'])
                : ($status === 'APPROVED' && (bool) $permission->free_gate);

            $permission->update([
                'status' => $status,
                'free_gate' => $freeGate,
                'approver_name' => $approverName,
                'approved_at' => now(),
            ]);

            AttendancePermissionStatus::query()->create([
                'permission_id' => $permission->id,
                'status' => $status,
                'notes' => trim((string) ($data['notes'] ?? '')) ?: ($status === 'APPROVED'
                    ? 'Izin disetujui dan disinkronkan ke presensi gerbang & mapel.'
                    : 'Pengajuan izin ditolak oleh verifikator.'),
                'changed_by_name' => $approverName,
                'changed_at' => now(),
                'created_at' => now(),
            ]);

            if ($status === 'APPROVED' && $freeGate) {
                $this->syncPermissionToAttendances($permission->fresh(['permissionType']));
            } elseif ($status === 'REJECTED') {
                $ppIds = AttendancePermissionPerson::query()
                    ->where('permission_id', $permission->id)
                    ->pluck('id')
                    ->all();
                if ($ppIds !== []) {
                    Attendance::query()
                        ->whereIn('permission_person_id', $ppIds)
                        ->whereNull('first_check_in_at')
                        ->delete();
                }
            }
        });

        return [
            'record' => $this->loadProjected($permission->id),
            'detail' => $this->getLazyDetail($permission),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Sinkronkan izin yang sudah disetujui ke tabel attendances (hingga hari ini) agar langsung muncul di Timeline & rekap.
     */
    public function syncPermissionToAttendances(AttendancePermission $permission, ?Carbon $referenceDate = null): int
    {
        if ($permission->status !== 'APPROVED' || ! $permission->free_gate) {
            return 0;
        }

        $permission->loadMissing('permissionType:id,attendance_impact');
        $impact = (string) ($permission->permissionType?->attendance_impact ?? 'LEAVE');
        $mappedStatus = match ($impact) {
            'SICK' => 'SICK',
            'OFFICIAL_DUTY' => 'OFFICIAL_DUTY',
            'EXCUSED' => 'EXCUSED',
            default => 'LEAVE',
        };

        $yearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->value('id');
        $semesterId = $yearId
            ? (Semester::query()->where('academic_year_id', $yearId)->where('is_active', true)->value('id')
                ?? Semester::query()->where('academic_year_id', $yearId)->value('id'))
            : null;

        if (! $yearId || ! $semesterId || ! $permission->start_at || ! $permission->end_at) {
            return 0;
        }

        $now = $referenceDate?->copy() ?? now();
        $startDay = $permission->start_at->copy()->startOfDay();
        $endDay = $permission->end_at->copy()->startOfDay();
        $todayCap = $now->copy()->startOfDay();
        if ($endDay->gt($todayCap)) {
            $endDay = $todayCap;
        }

        if ($startDay->gt($endDay)) {
            return 0;
        }

        $participants = AttendancePermissionPerson::query()
            ->with('person:id,educational_unit_uuid,status')
            ->where('permission_id', $permission->id)
            ->get();

        $synced = 0;
        for ($cursor = $startDay->copy(); $cursor->lte($endDay); $cursor->addDay()) {
            $dateStr = $cursor->toDateString();
            foreach ($participants as $pp) {
                $person = $pp->person;
                if (! $person || $person->status !== 'ACTIVE') {
                    continue;
                }
                $unitUuid = $person->educational_unit_uuid ?: '11111111-1111-4111-8111-111111111101';
                $existing = Attendance::query()
                    ->where('person_id', $person->id)
                    ->whereDate('attendance_date', $dateStr)
                    ->where('educational_unit_uuid', $unitUuid)
                    ->first();

                if (! $existing) {
                    Attendance::query()->create([
                        'attendance_uuid' => (string) Str::uuid(),
                        'person_id' => $person->id,
                        'academic_year_id' => $yearId,
                        'semester_id' => $semesterId,
                        'educational_unit_uuid' => $unitUuid,
                        'attendance_date' => $dateStr,
                        'permission_person_id' => $pp->id,
                        'attendance_status' => $mappedStatus,
                        'verification_status' => 'VERIFIED',
                        'evaluated_at' => $now,
                        'notes' => "Izin Disetujui ({$permission->permission_code}): {$permission->title}",
                    ]);
                    $synced++;
                } elseif ($existing->attendance_status === 'ABSENT' && $existing->first_check_in_at === null) {
                    $existing->update([
                        'permission_person_id' => $pp->id,
                        'attendance_status' => $mappedStatus,
                        'verification_status' => 'VERIFIED',
                        'evaluated_at' => $now,
                        'notes' => "Izin Disetujui ({$permission->permission_code}): {$permission->title}",
                    ]);
                    $synced++;
                }
            }
        }

        return $synced;
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        return [
            'total_requests' => AttendancePermission::query()->count(),
            'approved_count' => AttendancePermission::query()->where('status', 'APPROVED')->count(),
            'pending_count' => AttendancePermission::query()->where('status', 'SUBMITTED')->count(),
            'duty_count' => AttendancePermission::query()
                ->whereHas('permissionType', fn ($q) => $q->whereIn('code', ['TUGAS_LUAR', 'DISPENSASI']))
                ->count(),
        ];
    }

    private function loadProjected(int $id): AttendancePermission
    {
        $columns = AttendancePermission::LIST_COLUMNS;
        if (self::hasAttachmentColumns()) {
            $columns = array_merge($columns, ['attachment_name', 'attachment_path']);
        }

        return AttendancePermission::query()
            ->select($columns)
            ->with([
                'permissionType:id,code,name,attendance_impact',
                'persons:id,full_name,unit_placement',
                'persons.activeClassEnrollment:id,person_id,class_id',
                'persons.activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->findOrFail($id);
    }
}
