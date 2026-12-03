<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AchievementCategory extends Model
{
    use HasFactory;

    public const LIST_COLUMNS = [
        'id',
        'name',
        'level',
        'default_points',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'description',
    ];

    protected $fillable = [
        'name',
        'level',
        'default_points',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'default_points' => 'integer',
        ];
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(StudentPointTransaction::class, 'achievement_category_id');
    }
}
