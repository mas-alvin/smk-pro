<?php

namespace App\Models;

use Database\Factories\SchoolClassFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class SchoolClass extends Model
{
    /** @use HasFactory<SchoolClassFactory> */
    use HasFactory;

    protected $table = 'classes';

    /**
     * Kolom minimal untuk tampilan tabel daftar rombel.
     *
     * @var array<int, string>
     */
    public const array LIST_COLUMNS = [
        'id',
        'class_uuid',
        'academic_year_id',
        'major_id',
        'class_code',
        'class_name',
        'grade_level',
        'campus_unit',
        'homeroom_teacher_name',
        'capacity',
        'students_count',
        'status',
    ];

    /**
     * Kolom tambahan (lazy-loaded) yang diambil hanya saat Edit dibuka.
     *
     * @var array<int, string>
     */
    public const array LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    /**
     * Kolom lengkap setelah mutasi create/update.
     *
     * @var array<int, string>
     */
    public const array DETAIL_COLUMNS = [
        'id',
        'class_uuid',
        'academic_year_id',
        'major_id',
        'class_code',
        'class_name',
        'grade_level',
        'campus_unit',
        'homeroom_teacher_name',
        'capacity',
        'students_count',
        'status',
        'notes',
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'class_uuid',
        'academic_year_id',
        'major_id',
        'class_code',
        'class_name',
        'grade_level',
        'campus_unit',
        'homeroom_teacher_name',
        'capacity',
        'students_count',
        'status',
        'notes',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'academic_year_id' => 'integer',
            'major_id' => 'integer',
            'capacity' => 'integer',
            'students_count' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (SchoolClass $schoolClass): void {
            if (empty($schoolClass->class_uuid)) {
                $schoolClass->class_uuid = (string) Str::uuid();
            }
        });
    }

    /**
     * @return BelongsTo<AcademicYear, $this>
     */
    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    /**
     * @return BelongsTo<Major, $this>
     */
    public function major(): BelongsTo
    {
        return $this->belongsTo(Major::class);
    }

    /**
     * @return HasMany<ClassStudent, $this>
     */
    public function enrollments(): HasMany
    {
        return $this->hasMany(ClassStudent::class, 'class_id');
    }
}
