<?php

namespace App\Models;

use Database\Factories\AcademicCalendarEventFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class AcademicCalendarEvent extends Model
{
    /** @use HasFactory<AcademicCalendarEventFactory> */
    use HasFactory;

    /**
     * Kolom minimal untuk tampilan daftar dan kalender bulanan.
     *
     * @var array<int, string>
     */
    public const array LIST_COLUMNS = [
        'id',
        'academic_year_id',
        'title',
        'event_type',
        'scope_type',
        'major_id',
        'grade_level',
        'start_date',
        'end_date',
        'affects_attendance',
        'attendance_impact_label',
        'custom_min_check_in',
        'custom_on_time_end',
        'custom_max_check_in',
        'custom_min_check_out',
        'custom_max_check_out',
    ];

    /**
     * Kolom tambahan (lazy-loaded) yang dimuat hanya saat Edit dibuka.
     *
     * @var array<int, string>
     */
    public const array LAZY_DETAIL_COLUMNS = [
        'id',
        'description',
    ];

    /**
     * Kolom lengkap setelah mutasi create/update.
     *
     * @var array<int, string>
     */
    public const array DETAIL_COLUMNS = [
        'id',
        'academic_year_id',
        'title',
        'event_type',
        'scope_type',
        'major_id',
        'grade_level',
        'start_date',
        'end_date',
        'affects_attendance',
        'attendance_impact_label',
        'custom_min_check_in',
        'custom_on_time_end',
        'custom_max_check_in',
        'custom_min_check_out',
        'custom_max_check_out',
        'description',
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'academic_year_id',
        'title',
        'event_type',
        'scope_type',
        'major_id',
        'grade_level',
        'start_date',
        'end_date',
        'affects_attendance',
        'attendance_impact_label',
        'custom_min_check_in',
        'custom_on_time_end',
        'custom_max_check_in',
        'custom_min_check_out',
        'custom_max_check_out',
        'description',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'academic_year_id' => 'integer',
            'major_id' => 'integer',
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'affects_attendance' => 'boolean',
        ];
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
     * @return BelongsToMany<SchoolClass, $this>
     */
    public function targetClasses(): BelongsToMany
    {
        return $this->belongsToMany(
            SchoolClass::class,
            'academic_calendar_event_classes',
            'event_id',
            'class_id',
        );
    }
}
