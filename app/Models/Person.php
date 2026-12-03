<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Person extends Model
{
    use HasFactory;

    /**
     * Kolom ringkas yang aman diproyeksikan untuk daftar kandidat kenaikan & kelulusan.
     *
     * @var array<int, string>
     */
    public const PROMOTION_LIST_COLUMNS = [
        'id',
        'full_name',
        'identity_number',
        'unit_placement',
        'status',
    ];

    /**
     * Kolom tambahan detail yang di-load lazy hanya saat dibutuhkan.
     *
     * @var array<int, string>
     */
    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    protected $table = 'people';

    protected $fillable = [
        'central_user_uuid',
        'educational_unit_uuid',
        'unit_code',
        'unit_placement',
        'person_type',
        'full_name',
        'gender',
        'identity_number',
        'guardian_phone',
        'status',
        'notes',
        'synced_at',
    ];

    protected function casts(): array
    {
        return [
            'synced_at' => 'datetime',
        ];
    }

    public function classEnrollments(): HasMany
    {
        return $this->hasMany(ClassStudent::class, 'person_id');
    }

    public function activeClassEnrollment(): HasOne
    {
        return $this->hasOne(ClassStudent::class, 'person_id')
            ->where('enrollment_status', 'ACTIVE')
            ->latestOfMany('id');
    }

    public function graduationRecords(): HasMany
    {
        return $this->hasMany(GraduationBatchStudent::class, 'person_id');
    }
}
