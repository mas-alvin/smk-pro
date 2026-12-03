<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreTeacherUnitAssignmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'person_id' => ['required', 'integer', 'exists:people,id'],
            'placement_label' => ['required', 'string', 'max:60'],
            'morning_unit' => ['required', 'string', 'max:60'],
            'morning_time' => ['required', 'string', 'max:60'],
            'morning_subject' => ['required', 'string', 'max:160'],
            'morning_room' => ['required', 'string', 'max:100'],
            'afternoon_unit' => ['nullable', 'string', 'max:60'],
            'afternoon_time' => ['nullable', 'string', 'max:60'],
            'afternoon_subject' => ['nullable', 'string', 'max:160'],
            'afternoon_room' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
