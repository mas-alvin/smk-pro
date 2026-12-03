<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreHomeroomAssignmentRequest extends FormRequest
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
            'class_id' => ['required', 'integer', 'exists:classes,id'],
            'academic_year_id' => ['required', 'integer', 'exists:academic_years,id'],
            'homeroom_person_id' => ['required', 'integer', 'exists:people,id'],
            'counselor_person_id' => ['required', 'integer', 'exists:people,id'],
            'sk_number' => ['nullable', 'string', 'max:100'],
            'start_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'class_id.required' => 'Rombel tujuan plotting wajib dipilih.',
            'homeroom_person_id.required' => 'Wali Kelas aktif wajib dipilih.',
            'counselor_person_id.required' => 'Konselor BK pendamping wajib dipilih.',
        ];
    }
}
