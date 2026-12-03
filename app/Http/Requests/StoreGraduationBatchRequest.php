<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreGraduationBatchRequest extends FormRequest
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
            'select_all_grade12' => ['sometimes', 'boolean'],
            'person_ids' => ['required_unless:select_all_grade12,true', 'array'],
            'person_ids.*' => ['integer', 'distinct', 'exists:people,id'],
            'generation_label' => ['required', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'generation_label.required' => 'Label angkatan kelulusan wajib diisi.',
            'person_ids.required_unless' => 'Pilih minimal satu kandidat tingkat XII yang ditetapkan lulus.',
        ];
    }
}
