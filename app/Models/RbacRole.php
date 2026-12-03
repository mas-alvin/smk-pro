<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RbacRole extends Model
{
    use HasFactory;

    protected $fillable = [
        'role_code',
        'role_name',
        'scope_label',
        'permissions_json',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'permissions_json' => 'array',
        ];
    }

    public function userRoles(): HasMany
    {
        return $this->hasMany(RbacUserRole::class, 'rbac_role_id');
    }
}
