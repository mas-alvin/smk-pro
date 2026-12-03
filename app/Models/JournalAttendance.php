<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JournalAttendance extends Model
{
    use HasFactory;

    protected $table = 'journal_attendance';

    protected $fillable = [
        'lesson_meeting_id',
        'person_id',
        'attendance_id',
        'recommended_status',
        'final_status',
        'is_overridden',
        'override_reason',
        'verified_by_person_id',
        'verified_at',
    ];

    protected function casts(): array
    {
        return [
            'is_overridden' => 'boolean',
            'verified_at' => 'datetime',
        ];
    }

    public function meeting(): BelongsTo
    {
        return $this->belongsTo(LessonMeeting::class, 'lesson_meeting_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'person_id');
    }

    public function attendance(): BelongsTo
    {
        return $this->belongsTo(Attendance::class, 'attendance_id');
    }
}
