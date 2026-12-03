<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ViolationCategory extends Model
{
    use HasFactory;

    public const LIST_COLUMNS = [
        'id',
        'name',
        'severity',
        'default_points',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'default_sanction',
    ];

    protected $fillable = [
        'name',
        'severity',
        'default_points',
        'default_sanction',
    ];

    protected function casts(): array
    {
        return [
            'default_points' => 'integer',
        ];
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(StudentPointTransaction::class, 'violation_category_id');
    }
}
