<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreInstitutionUnitRequest extends FormRequest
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
            'code' => ['required', 'string', 'max:40'],
            'kind' => ['required', Rule::in(['CAMPUS', 'UNIT'])],
            'name' => ['required', 'string', 'max:160'],
            'npsn' => ['nullable', 'string', 'max:40'],
            'level' => ['nullable', 'string', 'max:120'],
            'leader' => ['nullable', 'string', 'max:120'],
            'address' => ['nullable', 'string', 'max:255'],
            'students_count' => ['nullable', 'integer', 'min:0'],
            'status' => ['nullable', Rule::in(['ACTIVE', 'INACTIVE'])],
        ];
    }
}
