<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class InstitutionUnit extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'kind',
        'name',
        'npsn',
        'level',
        'leader',
        'address',
        'students_count',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'students_count' => 'integer',
        ];
    }
}
