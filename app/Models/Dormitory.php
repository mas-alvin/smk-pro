<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Dormitory extends Model
{
    use HasFactory;

    public const LIST_COLUMNS = [
        'id',
        'code',
        'building',
        'room_name',
        'campus',
        'capacity',
        'occupied',
        'supervisor',
        'status',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    protected $fillable = [
        'code',
        'building',
        'room_name',
        'campus',
        'capacity',
        'occupied',
        'supervisor',
        'status',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'capacity' => 'integer',
            'occupied' => 'integer',
        ];
    }
}
