<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AttendanceDevice extends Model
{
    public const OPTION_COLUMNS = [
        'id',
        'device_code',
        'device_name',
        'device_type',
        'location_description',
        'status',
    ];

    protected $fillable = [
        'educational_unit_uuid',
        'device_code',
        'device_name',
        'device_type',
        'device_token_hash',
        'ip_address',
        'location_description',
        'last_seen_at',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'last_seen_at' => 'datetime',
        ];
    }

    public function credentials(): HasMany
    {
        return $this->hasMany(PersonCredential::class, 'device_id');
    }

    public function allowedCredentials(): BelongsToMany
    {
        return $this->belongsToMany(
            PersonCredential::class,
            'person_credential_devices',
            'device_id',
            'credential_id',
        );
    }
}
