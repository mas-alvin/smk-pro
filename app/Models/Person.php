<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Person extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * Kolom ringkas yang aman diproyeksikan untuk daftar kandidat kenaikan & kelulusan.
     *
     * @var array<int, string>
     */
    public const PROMOTION_LIST_COLUMNS = [
        'id',
        'full_name',
        'identity_number',
        'unit_placement',
        'status',
    ];

    /**
     * Kolom tambahan detail yang di-load lazy hanya saat dibutuhkan.
     *
     * @var array<int, string>
     */
    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    /**
     * Kolom proyeksi minimal untuk daftar Siswa (Buku Induk).
     *
     * @var array<int, string>
     */
    public const STUDENT_LIST_COLUMNS = [
        'people.id',
        'people.full_name',
        'people.identity_number',
        'people.gender',
        'people.unit_placement',
        'people.status',
    ];

    /**
     * Kolom tambahan lazy detail profil siswa.
     *
     * @var array<int, string>
     */
    public const STUDENT_LAZY_DETAIL_COLUMNS = [
        'id',
        'guardian_phone',
        'notes',
    ];

    /**
     * Kolom proyeksi minimal untuk daftar Guru & Asatidz.
     *
     * @var array<int, string>
     */
    public const TEACHER_LIST_COLUMNS = [
        'people.id',
        'people.full_name',
        'people.identity_number',
        'people.gender',
        'people.unit_placement',
        'people.status',
    ];

    /**
     * Kolom tambahan lazy detail profil guru.
     *
     * @var array<int, string>
     */
    public const TEACHER_LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    /**
     * Kolom proyeksi minimal untuk daftar Staf & Pengurus.
     *
     * @var array<int, string>
     */
    public const STAFF_LIST_COLUMNS = [
        'people.id',
        'people.full_name',
        'people.identity_number',
        'people.unit_placement',
        'people.status',
    ];

    /**
     * Kolom tambahan lazy detail staf.
     *
     * @var array<int, string>
     */
    public const STAFF_LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    protected $table = 'people';

    protected $fillable = [
        'central_user_uuid',
        'educational_unit_uuid',
        'unit_code',
        'unit_placement',
        'person_type',
        'full_name',
        'gender',
        'identity_number',
        'guardian_phone',
        'status',
        'notes',
        'synced_at',
    ];

    protected function casts(): array
    {
        return [
            'synced_at' => 'datetime',
        ];
    }

    /**
     * Nama panggilan untuk label ringkas (kata terakhir, sama seperti portal mobile).
     */
    public function shortName(): string
    {
        $parts = preg_split('/\s+/', trim((string) $this->full_name)) ?: [];

        return (string) (end($parts) ?: $this->full_name);
    }

    public function classEnrollments(): HasMany
    {
        return $this->hasMany(ClassStudent::class, 'person_id');
    }

    public function activeClassEnrollment(): HasOne
    {
        return $this->hasOne(ClassStudent::class, 'person_id')
            ->where('enrollment_status', 'ACTIVE')
            ->latestOfMany('id');
    }

    public function graduationRecords(): HasMany
    {
        return $this->hasMany(GraduationBatchStudent::class, 'person_id');
    }

    public function studentProfile(): HasOne
    {
        return $this->hasOne(StudentProfile::class, 'person_id');
    }

    public function credentials(): HasMany
    {
        return $this->hasMany(PersonCredential::class, 'person_id');
    }

    public function activeRfidCredential(): HasOne
    {
        return $this->hasOne(PersonCredential::class, 'person_id')
            ->where('credential_type', 'RFID')
            ->where('is_active', true)
            ->latestOfMany('id');
    }

    public function mutations(): HasMany
    {
        return $this->hasMany(StudentMutation::class, 'person_id');
    }

    public function teacherProfile(): HasOne
    {
        return $this->hasOne(TeacherProfile::class, 'person_id');
    }

    public function teacherUnitAssignment(): HasOne
    {
        return $this->hasOne(TeacherUnitAssignment::class, 'person_id');
    }

    public function homeroomAssignments(): HasMany
    {
        return $this->hasMany(HomeroomAssignment::class, 'homeroom_person_id');
    }

    public function staffProfile(): HasOne
    {
        return $this->hasOne(StaffProfile::class, 'person_id');
    }
}