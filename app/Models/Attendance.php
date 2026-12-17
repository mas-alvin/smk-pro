<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Attendance extends Model
{
    use HasFactory;

    protected $fillable = [
        'attendance_uuid',
        'person_id',
        'academic_year_id',
        'semester_id',
        'educational_unit_uuid',
        'teacher_unit_assignment_id',
        'attendance_date',
        'first_check_in_event_id',
        'last_check_out_event_id',
        'attendance_rule_id',
        'permission_person_id',
        'auto_rule_person_id',
        'first_check_in_at',
        'last_check_out_at',
        'attendance_status',
        'verification_status',
        'evaluated_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'attendance_date' => 'date',
            'first_check_in_at' => 'datetime',
            'last_check_out_at' => 'datetime',
            'evaluated_at' => 'datetime',
        ];
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'person_id');
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class, 'academic_year_id');
    }

    public function semester(): BelongsTo
    {
        return $this->belongsTo(Semester::class, 'semester_id');
    }

    public function attendanceRule(): BelongsTo
    {
        return $this->belongsTo(AttendanceRule::class, 'attendance_rule_id');
    }

    public function firstCheckInEvent(): BelongsTo
    {
        return $this->belongsTo(AttendanceEvent::class, 'first_check_in_event_id');
    }

    public function lastCheckOutEvent(): BelongsTo
    {
        return $this->belongsTo(AttendanceEvent::class, 'last_check_out_event_id');
    }

    public function autoRulePerson(): BelongsTo
    {
        return $this->belongsTo(AutomaticAttendanceRulePerson::class, 'auto_rule_person_id');
    }
}
