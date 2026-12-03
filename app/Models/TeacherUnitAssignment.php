<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TeacherUnitAssignment extends Model
{
    public const LIST_COLUMNS = [
        'id',
        'person_id',
        'placement_label',
        'morning_unit',
        'morning_time',
        'morning_subject',
        'morning_room',
        'afternoon_unit',
        'afternoon_time',
        'afternoon_subject',
        'afternoon_room',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    protected $fillable = [
        'person_id',
        'placement_label',
        'morning_unit',
        'morning_time',
        'morning_subject',
        'morning_room',
        'afternoon_unit',
        'afternoon_time',
        'afternoon_subject',
        'afternoon_room',
        'notes',
    ];

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }
}
