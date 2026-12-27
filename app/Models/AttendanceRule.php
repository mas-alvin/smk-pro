<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AttendanceRule extends Model
{
    use HasFactory;

    public const array SCHEDULE_MODES = ['FIXED', 'SCHEDULE_BASED'];

    protected $fillable = [
        'educational_unit_uuid',
        'rule_code',
        'person_type',
        'schedule_mode',
        'early_check_in_minutes',
        'late_tolerance_minutes',
        'max_late_minutes',
        'min_check_in',
        'on_time_end',
        'tolerance_end',
        'max_check_in',
        'min_check_out',
        'max_check_out',
        'night_curfew',
        'debounce_seconds',
        'status',
        'auto_alpha_enabled',
        'auto_alpha_cron',
        'curfew_check_enabled',
        'curfew_cron',
        'notify_guardian_on_alpha',
        'last_cron_run_at',
        'last_cron_summary',
    ];

    protected function casts(): array
    {
        return [
            'early_check_in_minutes' => 'integer',
            'late_tolerance_minutes' => 'integer',
            'max_late_minutes' => 'integer',
            'debounce_seconds' => 'integer',
            'auto_alpha_enabled' => 'boolean',
            'curfew_check_enabled' => 'boolean',
            'notify_guardian_on_alpha' => 'boolean',
            'last_cron_run_at' => 'datetime',
        ];
    }
}
