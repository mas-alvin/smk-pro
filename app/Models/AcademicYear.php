<?php

namespace App\Models;

use Database\Factories\AcademicYearFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class AcademicYear extends Model
{
    /** @use HasFactory<AcademicYearFactory> */
    use HasFactory;

    /**
     * Kolom minimal yang diizinkan untuk query daftar (mencegah SELECT *).
     *
     * @var array<int, string>
     */
    public const array LIST_COLUMNS = [
        'id',
        'uuid',
        'name',
        'start_date',
        'end_date',
        'is_active',
        'status',
    ];

    /**
     * Kolom tambahan (lazy-loaded) yang tidak ikut dimuat di daftar utama.
     *
     * @var array<int, string>
     */
    public const array LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    /**
     * Kolom lengkap setelah mutasi create/update.
     *
     * @var array<int, string>
     */
    public const array DETAIL_COLUMNS = [
        'id',
        'uuid',
        'name',
        'start_date',
        'end_date',
        'is_active',
        'status',
        'notes',
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'uuid',
        'name',
        'start_date',
        'end_date',
        'is_active',
        'status',
        'notes',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'is_active' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (AcademicYear $academicYear): void {
            if (empty($academicYear->uuid)) {
                $academicYear->uuid = (string) Str::uuid();
            }
        });
    }
}
