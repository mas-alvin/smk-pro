<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class PersonCredential extends Model
{
    use HasFactory;

    public const LIST_COLUMNS = [
        'id',
        'person_id',
        'device_id',
        'credential_type',
        'credential_value',
        'status',
        'is_active',
        'issued_at',
        'blocked_at',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'block_reason',
    ];

    protected $fillable = [
        'person_id',
        'device_id',
        'credential_type',
        'credential_value',
        'status',
        'is_active',
        'block_reason',
        'issued_at',
        'blocked_at',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'issued_at' => 'datetime',
            'blocked_at' => 'datetime',
        ];
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function device(): BelongsTo
    {
        return $this->belongsTo(AttendanceDevice::class, 'device_id');
    }

    public function allowedDevices(): BelongsToMany
    {
        return $this->belongsToMany(
            AttendanceDevice::class,
            'person_credential_devices',
            'credential_id',
            'device_id',
        );
    }
}
