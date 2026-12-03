<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AttendanceRule extends Model
{
    use HasFactory;

    protected $fillable = [
        'educational_unit_uuid',
        'rule_code',
        'person_type',
        'min_check_in',
        'on_time_end',
        'max_check_in',
        'min_check_out',
        'max_check_out',
        'night_curfew',
        'debounce_seconds',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'debounce_seconds' => 'integer',
        ];
    }
}
