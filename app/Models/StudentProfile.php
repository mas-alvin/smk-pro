<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentProfile extends Model
{
    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'person_id',
        'birth_place',
        'birth_date',
        'religion',
        'phone',
        'address',
        'entry_year',
        'guardian_name',
        'guardian_relation',
        'guardian_job',
        'sso_account',
        'photo',
    ];

    protected $fillable = [
        'person_id',
        'birth_place',
        'birth_date',
        'religion',
        'phone',
        'address',
        'entry_year',
        'guardian_name',
        'guardian_relation',
        'guardian_job',
        'sso_account',
        'photo',
    ];

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }
}
