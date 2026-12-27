<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AttendancePermission extends Model
{
    use HasFactory;

    public const LIST_COLUMNS = [
        'id',
        'permission_uuid',
        'permission_code',
        'permission_type_id',
        'title',
        'start_at',
        'end_at',
        'scope_type',
        'free_gate',
        'status',
        'approver_name',
        'approved_at',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'reason',
    ];

    protected $fillable = [
        'permission_uuid',
        'permission_code',
        'permission_type_id',
        'title',
        'reason',
        'attachment_name',
        'attachment_path',
        'start_at',
        'end_at',
        'scope_type',
        'free_gate',
        'status',
        'requested_by_person_id',
        'approved_by_person_id',
        'approver_name',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'start_at' => 'datetime',
            'end_at' => 'datetime',
            'free_gate' => 'boolean',
            'approved_at' => 'datetime',
        ];
    }

    public function permissionType(): BelongsTo
    {
        return $this->belongsTo(PermissionType::class, 'permission_type_id');
    }

    public function persons(): BelongsToMany
    {
        return $this->belongsToMany(Person::class, 'attendance_permission_persons', 'permission_id', 'person_id')
            ->withPivot(['notes', 'created_at']);
    }

    public function permissionPersons(): HasMany
    {
        return $this->hasMany(AttendancePermissionPerson::class, 'permission_id');
    }

    public function statuses(): HasMany
    {
        return $this->hasMany(AttendancePermissionStatus::class, 'permission_id')->orderByDesc('changed_at')->orderByDesc('id');
    }
}
