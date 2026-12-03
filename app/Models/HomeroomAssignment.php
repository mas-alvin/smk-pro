<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HomeroomAssignment extends Model
{
    use HasFactory;

    public const LIST_COLUMNS = [
        'id',
        'assignment_uuid',
        'class_id',
        'academic_year_id',
        'homeroom_person_id',
        'counselor_person_id',
        'sk_number',
        'start_date',
        'end_date',
        'is_active',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    protected $fillable = [
        'assignment_uuid',
        'class_id',
        'academic_year_id',
        'homeroom_person_id',
        'counselor_person_id',
        'sk_number',
        'start_date',
        'end_date',
        'is_active',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'is_active' => 'boolean',
        ];
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function homeroomPerson(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'homeroom_person_id');
    }

    public function counselorPerson(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'counselor_person_id');
    }
}
