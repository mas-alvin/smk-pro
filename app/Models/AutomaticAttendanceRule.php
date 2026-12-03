<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutomaticAttendanceRule extends Model
{
    use HasFactory;

    protected $fillable = [
        'activity',
        'days_json',
        'start_date',
        'end_date',
        'is_forever',
        'status_effect',
        'active',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'days_json' => 'array',
            'start_date' => 'date',
            'end_date' => 'date',
            'is_forever' => 'boolean',
            'active' => 'boolean',
        ];
    }

    public function participants(): HasMany
    {
        return $this->hasMany(AutomaticAttendanceRulePerson::class, 'auto_rule_id');
    }
}
