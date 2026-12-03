<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AutomaticAttendanceRulePerson extends Model
{
    protected $table = 'automatic_attendance_rule_persons';

    public $timestamps = false;

    protected $fillable = [
        'auto_rule_id',
        'person_id',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public function rule(): BelongsTo
    {
        return $this->belongsTo(AutomaticAttendanceRule::class, 'auto_rule_id');
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'person_id');
    }
}
