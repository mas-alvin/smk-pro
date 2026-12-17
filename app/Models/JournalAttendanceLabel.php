<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JournalAttendanceLabel extends Model
{
    protected $fillable = [
        'schedule_id',
        'lesson_meeting_id',
        'person_id',
        'journal_label_id',
        'user_id',
    ];

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(AcademicSchedule::class, 'schedule_id');
    }

    public function meeting(): BelongsTo
    {
        return $this->belongsTo(LessonMeeting::class, 'lesson_meeting_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'person_id');
    }

    public function label(): BelongsTo
    {
        return $this->belongsTo(JournalLabel::class, 'journal_label_id');
    }
}
