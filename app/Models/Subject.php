<?php

namespace App\Models;

use Database\Factories\SubjectFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Subject extends Model
{
    /** @use HasFactory<SubjectFactory> */
    use HasFactory;

    /**
     * Kolom minimal untuk daftar tabel mata pelajaran.
     *
     * @var array<int, string>
     */
    public const array LIST_COLUMNS = [
        'id',
        'subject_code',
        'subject_name',
        'major_id',
        'subject_type',
        'weekly_hours',
        'lead_teacher_name',
        'status',
    ];

    /**
     * Kolom tambahan (lazy-loaded) yang diambil hanya saat Edit dibuka.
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
        'subject_code',
        'subject_name',
        'major_id',
        'subject_type',
        'weekly_hours',
        'lead_teacher_name',
        'description',
        'status',
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'subject_code',
        'subject_name',
        'major_id',
        'subject_type',
        'weekly_hours',
        'lead_teacher_name',
        'description',
        'status',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'major_id' => 'integer',
            'weekly_hours' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Major, $this>
     */
    public function major(): BelongsTo
    {
        return $this->belongsTo(Major::class);
    }
}
