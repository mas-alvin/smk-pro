<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAutomaticAttendanceRuleRequest extends FormRequest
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
            'activity' => ['required', 'string', 'max:160'],
            'days_json' => ['required', 'array', 'min:1'],
            'days_json.*' => ['required', 'string', 'max:20'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'is_forever' => ['required', 'boolean'],
            'status_effect' => ['required', Rule::in(['AUTO', 'OFFICIAL_DUTY', 'EXCUSED', 'PRESENT'])],
            'active' => ['nullable', 'boolean'],
            'person_ids' => ['required', 'array', 'min:1'],
            'person_ids.*' => ['required', 'integer', 'exists:people,id'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
