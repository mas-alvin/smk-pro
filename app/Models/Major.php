<?php

namespace App\Models;

use Database\Factories\MajorFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Major extends Model
{
    /** @use HasFactory<MajorFactory> */
    use HasFactory;

    /**
     * Kolom minimal untuk tampilan tabel daftar jurusan.
     *
     * @var array<int, string>
     */
    public const array LIST_COLUMNS = [
        'id',
        'uuid',
        'code',
        'name',
        'field',
        'campus_scope',
        'head_name',
        'accreditation',
        'spmb_quota',
        'status',
    ];

    /**
     * Kolom tambahan (lazy-loaded) yang dimuat hanya saat Edit dibuka.
     *
     * @var array<int, string>
     */
    public const array LAZY_DETAIL_COLUMNS = [
        'id',
        'description',
    ];

    /**
     * Kolom lengkap setelah mutasi create/update.
     *
     * @var array<int, string>
     */
    public const array DETAIL_COLUMNS = [
        'id',
        'uuid',
        'code',
        'name',
        'field',
        'campus_scope',
        'head_name',
        'accreditation',
        'spmb_quota',
        'status',
        'description',
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'uuid',
        'code',
        'name',
        'field',
        'campus_scope',
        'head_name',
        'accreditation',
        'spmb_quota',
        'status',
        'description',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'spmb_quota' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Major $major): void {
            if (empty($major->uuid)) {
                $major->uuid = (string) Str::uuid();
            }
        });
    }

    /**
     * @return HasMany<SchoolClass, $this>
     */
    public function schoolClasses(): HasMany
    {
        return $this->hasMany(SchoolClass::class, 'major_id');
    }
}
