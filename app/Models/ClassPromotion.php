<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClassPromotion extends Model
{
    use HasFactory;

    /**
     * Kolom proyeksi minimal untuk daftar riwayat kenaikan kelas.
     *
     * @var array<int, string>
     */
    public const LIST_COLUMNS = [
        'id',
        'academic_year_id',
        'from_class_id',
        'to_class_id',
        'promoted_count',
        'executed_by_person_id',
        'executed_by_name',
        'executed_at',
    ];

    /**
     * Kolom tambahan lazy detail riwayat kenaikan kelas.
     *
     * @var array<int, string>
     */
    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    protected $fillable = [
        'academic_year_id',
        'from_class_id',
        'to_class_id',
        'promoted_count',
        'executed_by_person_id',
        'executed_by_name',
        'executed_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'promoted_count' => 'integer',
            'executed_at' => 'datetime',
        ];
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function fromClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'from_class_id');
    }

    public function toClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'to_class_id');
    }

    public function executedByPerson(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'executed_by_person_id');
    }
}
