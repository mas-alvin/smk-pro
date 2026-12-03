<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CardTemplate extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'orientation',
        'target_type',
        'background_image_path',
        'layout_config_json',
        'is_active',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'layout_config_json' => 'array',
            'is_active' => 'boolean',
        ];
    }
}
