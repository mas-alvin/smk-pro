<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBkFollowUpRequest extends FormRequest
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
            'student_person_id' => ['required', 'integer', 'exists:people,id'],
            'class_id' => ['nullable', 'integer', 'exists:classes,id'],
            'risk_level' => ['required', Rule::in(['CRITICAL', 'WARNING', 'SAFE'])],
            'action_type' => ['required', 'string', 'max:80'],
            'alpha_count' => ['nullable', 'integer', 'min:0'],
            'consecutive_alpha' => ['nullable', 'integer', 'min:0'],
            'late_count' => ['nullable', 'integer', 'min:0'],
            'notes' => ['required', 'string', 'max:1000'],
        ];
    }
}
