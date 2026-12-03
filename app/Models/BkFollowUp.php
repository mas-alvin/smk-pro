<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BkFollowUp extends Model
{
    use HasFactory;

    protected $fillable = [
        'follow_up_uuid',
        'student_person_id',
        'counselor_person_id',
        'class_id',
        'academic_year_id',
        'semester_id',
        'risk_level',
        'action_type',
        'alpha_count',
        'consecutive_alpha',
        'late_count',
        'notes',
        'point_transaction_id',
        'notification_log_id',
        'followed_up_at',
    ];

    protected function casts(): array
    {
        return [
            'alpha_count' => 'integer',
            'consecutive_alpha' => 'integer',
            'late_count' => 'integer',
            'followed_up_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'student_person_id');
    }

    public function counselor(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'counselor_person_id');
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }
}
