<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GraduationBatchStudent extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'graduation_batch_id',
        'person_id',
        'last_class_id',
        'career_status',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public function graduationBatch(): BelongsTo
    {
        return $this->belongsTo(GraduationBatch::class);
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function lastClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'last_class_id');
    }
}
