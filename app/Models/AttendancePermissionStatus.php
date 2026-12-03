<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AttendancePermissionStatus extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'permission_id',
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

    public function permission(): BelongsTo
    {
        return $this->belongsTo(AttendancePermission::class, 'permission_id');
    }
}
