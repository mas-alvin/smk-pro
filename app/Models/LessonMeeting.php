<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LessonMeeting extends Model
{
    use HasFactory;

    protected $fillable = [
        'meeting_uuid',
        'schedule_id',
        'class_id',
        'subject_id',
        'teacher_person_id',
        'teacher_attendance_id',
        'meeting_number',
        'meeting_date',
        'journal_topic',
        'learning_objective',
        'status',
        'teacher_status',
        'substitute_teacher_name',
        'teacher_notes',
    ];

    protected function casts(): array
    {
        return [
            'meeting_number' => 'integer',
            'meeting_date' => 'date',
        ];
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(AcademicSchedule::class, 'schedule_id');
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class, 'subject_id');
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'teacher_person_id');
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(JournalAttendance::class, 'lesson_meeting_id');
    }
}
