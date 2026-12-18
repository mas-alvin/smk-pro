<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffProfile extends Model
{
    public const LIST_COLUMNS = [
        'id',
        'person_id',
        'position_title',
        'work_unit',
        'sso_role',
        'campus_location',
        'duty_status',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'person_id',
        'phone',
        'birth_place',
        'birth_date',
        'education',
        'address',
        'employment_status',
        'join_year',
        'sso_account',
        'photo',
    ];

    protected $fillable = [
        'person_id',
        'position_title',
        'work_unit',
        'sso_role',
        'campus_location',
        'duty_status',
        'phone',
        'birth_place',
        'birth_date',
        'education',
        'address',
        'employment_status',
        'join_year',
        'sso_account',
        'photo',
    ];

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }
}
