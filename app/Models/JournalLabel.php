<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class JournalLabel extends Model
{
    public const array SEVERITIES = ['warning', 'danger', 'info', 'success', 'neutral'];

    protected $fillable = [
        'user_id',
        'schedule_id',
        'name',
        'severity',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(AcademicSchedule::class, 'schedule_id');
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(JournalAttendanceLabel::class, 'journal_label_id');
    }
}
