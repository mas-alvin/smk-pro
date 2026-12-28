<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TeacherProfile extends Model
{
    public const LIST_COLUMNS = [
        'id',
        'person_id',
        'teacher_category',
        'main_subject',
        'role_title',
        'phone',
        'sso_account',
        'cross_campus',
        'photo',
    ];

    public const LAZY_DETAIL_COLUMNS = [
        'id',
        'person_id',
        'education',
        'employment_status',
        'join_year',
        'birth_place',
        'birth_date',
        'address',
        'photo',
    ];

    protected $fillable = [
        'person_id',
        'teacher_category',
        'main_subject',
        'role_title',
        'phone',
        'education',
        'employment_status',
        'join_year',
        'birth_place',
        'birth_date',
        'address',
        'sso_account',
        'cross_campus',
        'photo',
    ];

    protected function casts(): array
    {
        return [
            'cross_campus' => 'boolean',
        ];
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }
}
