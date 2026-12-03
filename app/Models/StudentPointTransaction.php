<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentPointTransaction extends Model
{
    public const LIST_COLUMNS = [
        'id',
        'student_point_id',
        'person_id',
        'class_id',
        'academic_year_id',
        'semester_id',
        'is_positive',
        'kind',
        'achievement_category_id',
        'violation_category_id',
        'title',
        'points',
        'handler_name',
        'status',
        'recorded_at',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'sanction',
    ];

    protected $fillable = [
        'student_point_id',
        'person_id',
        'class_id',
        'academic_year_id',
        'semester_id',
        'is_positive',
        'kind',
        'achievement_category_id',
        'violation_category_id',
        'title',
        'points',
        'handler_person_id',
        'handler_name',
        'sanction',
        'status',
        'recorded_at',
    ];

    protected function casts(): array
    {
        return [
            'is_positive' => 'boolean',
            'points' => 'integer',
            'recorded_at' => 'date:Y-m-d',
        ];
    }

    public function studentPoint(): BelongsTo
    {
        return $this->belongsTo(StudentPoint::class, 'student_point_id');
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    public function achievementCategory(): BelongsTo
    {
        return $this->belongsTo(AchievementCategory::class, 'achievement_category_id');
    }

    public function violationCategory(): BelongsTo
    {
        return $this->belongsTo(ViolationCategory::class, 'violation_category_id');
    }
}
