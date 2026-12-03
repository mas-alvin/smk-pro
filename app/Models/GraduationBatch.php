<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GraduationBatch extends Model
{
    use HasFactory;

    /**
     * Kolom proyeksi minimal untuk daftar riwayat kelulusan.
     *
     * @var array<int, string>
     */
    public const LIST_COLUMNS = [
        'id',
        'academic_year_id',
        'generation_label',
        'total_graduated',
        'decided_by_person_id',
        'decided_by_name',
        'graduated_at',
    ];

    /**
     * Kolom tambahan lazy detail angkatan kelulusan.
     *
     * @var array<int, string>
     */
    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'notes',
    ];

    protected $fillable = [
        'academic_year_id',
        'educational_unit_uuid',
        'generation_label',
        'total_graduated',
        'decided_by_person_id',
        'decided_by_name',
        'graduated_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'total_graduated' => 'integer',
            'graduated_at' => 'datetime',
        ];
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function decidedByPerson(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'decided_by_person_id');
    }

    public function students(): HasMany
    {
        return $this->hasMany(GraduationBatchStudent::class, 'graduation_batch_id');
    }
}
