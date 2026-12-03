<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAttendanceRuleRequest extends FormRequest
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
            'rule_code' => ['required', 'string', 'max:50'],
            'person_type' => ['required', Rule::in(['STUDENT', 'TEACHER', 'STAFF'])],
            'min_check_in' => ['required', 'string', 'max:8'],
            'on_time_end' => ['required', 'string', 'max:8'],
            'max_check_in' => ['required', 'string', 'max:8'],
            'min_check_out' => ['required', 'string', 'max:8'],
            'max_check_out' => ['required', 'string', 'max:8'],
            'night_curfew' => ['nullable', 'string', 'max:8'],
            'debounce_seconds' => ['required', 'integer', 'min:1', 'max:300'],
            'status' => ['nullable', Rule::in(['ACTIVE', 'INACTIVE'])],
            'auto_alpha_enabled' => ['nullable', 'boolean'],
            'auto_alpha_cron' => ['nullable', 'string', 'max:60'],
            'curfew_check_enabled' => ['nullable', 'boolean'],
            'curfew_cron' => ['nullable', 'string', 'max:60'],
            'notify_guardian_on_alpha' => ['nullable', 'boolean'],
        ];
    }
}
