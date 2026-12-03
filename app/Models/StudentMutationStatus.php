<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentMutationStatus extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'mutation_id',
        'status',
        'notes',
        'changed_by_person_id',
        'changed_by_name',
        'changed_at',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'changed_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function mutation(): BelongsTo
    {
        return $this->belongsTo(StudentMutation::class, 'mutation_id');
    }

    public function changedByPerson(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'changed_by_person_id');
    }
}
