<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudentPoint extends Model
{
    public const LIST_COLUMNS = [
        'id',
        'person_id',
        'academic_year_id',
        'semester_id',
        'achievement_points',
        'violation_points',
        'net_points',
    ];

    protected $fillable = [
        'person_id',
        'academic_year_id',
        'semester_id',
        'achievement_points',
        'violation_points',
        'net_points',
    ];

    protected function casts(): array
    {
        return [
            'achievement_points' => 'integer',
            'violation_points' => 'integer',
            'net_points' => 'integer',
        ];
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(StudentPointTransaction::class, 'student_point_id');
    }
}
