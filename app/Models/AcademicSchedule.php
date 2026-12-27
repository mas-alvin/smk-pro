<?php

namespace App\Models;

use Database\Factories\AcademicScheduleFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class AcademicSchedule extends Model
{
    /** @use HasFactory<AcademicScheduleFactory> */
    use HasFactory;

    /**
     * Kolom minimal untuk tampilan matriks dan daftar tabel jadwal KBM.
     *
     * @var array<int, string>
     */
    public const array LIST_COLUMNS = [
        'id',
        'schedule_uuid',
        'academic_year_id',
        'class_id',
        'subject_id',
        'teacher_name',
        'campus_unit',
        'day_name',
        'jp_slot',
        'time_range',
        'jp_count',
        'category',
        'room_name',
        'status',
    ];

    /**
     * Kolom tambahan (lazy-loaded) yang dimuat hanya saat Edit dibuka.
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
        'schedule_uuid',
        'academic_year_id',
        'class_id',
        'subject_id',
        'teacher_name',
        'campus_unit',
        'day_name',
        'jp_slot',
        'time_range',
        'jp_count',
        'total_meetings',
        'uts_meeting_number',
        'uas_meeting_number',
        'category',
        'room_name',
        'notes',
        'status',
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'schedule_uuid',
        'academic_year_id',
        'class_id',
        'subject_id',
        'teacher_name',
        'campus_unit',
        'day_name',
        'jp_slot',
        'time_range',
        'jp_count',
        'total_meetings',
        'uts_meeting_number',
        'uas_meeting_number',
        'category',
        'room_name',
        'notes',
        'status',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'academic_year_id' => 'integer',
            'class_id' => 'integer',
            'subject_id' => 'integer',
            'jp_count' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (AcademicSchedule $schedule): void {
            if (empty($schedule->schedule_uuid)) {
                $schedule->schedule_uuid = (string) Str::uuid();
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
     * @return BelongsTo<SchoolClass, $this>
     */
    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    /**
     * @return BelongsTo<Subject, $this>
     */
    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    /**
     * @return HasMany<LessonMeeting, $this>
     */
    public function lessonMeetings(): HasMany
    {
        return $this->hasMany(LessonMeeting::class, 'schedule_id');
    }
}
