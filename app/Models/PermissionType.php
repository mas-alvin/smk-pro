<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PermissionType extends Model
{
    use HasFactory;

    public const LIST_COLUMNS = [
        'id',
        'code',
        'name',
        'attendance_impact',
        'requires_attachment',
        'free_gate',
        'approver_role',
        'is_active',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'description',
    ];

    protected $fillable = [
        'code',
        'name',
        'attendance_impact',
        'requires_attachment',
        'free_gate',
        'approver_role',
        'description',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'requires_attachment' => 'boolean',
            'free_gate' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function permissions(): HasMany
    {
        return $this->hasMany(AttendancePermission::class, 'permission_type_id');
    }
}
