<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RbacUserRole extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'rbac_role_id',
        'unit_scope',
        'status',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(RbacRole::class, 'rbac_role_id');
    }
}
