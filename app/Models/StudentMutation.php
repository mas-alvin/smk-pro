<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudentMutation extends Model
{
    use HasFactory;

    public const LIST_COLUMNS = [
        'id',
        'mutation_uuid',
        'person_id',
        'academic_year_id',
        'from_class_id',
        'target_class_id',
        'mutation_type',
        'effective_date',
        'external_school_name',
        'certificate_number',
        'verification_status',
        'recorded_by_name',
        'approved_at',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'reason',
    ];

    protected $fillable = [
        'mutation_uuid',
        'person_id',
        'academic_year_id',
        'from_class_id',
        'target_class_id',
        'mutation_type',
        'effective_date',
        'external_school_name',
        'certificate_number',
        'reason',
        'verification_status',
        'recorded_by_person_id',
        'recorded_by_name',
        'approved_by_person_id',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'effective_date' => 'date:Y-m-d',
            'approved_at' => 'datetime',
        ];
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function fromClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'from_class_id');
    }

    public function targetClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'target_class_id');
    }

    public function statuses(): HasMany
    {
        return $this->hasMany(StudentMutationStatus::class, 'mutation_id')->orderByDesc('changed_at')->orderByDesc('id');
    }
}
