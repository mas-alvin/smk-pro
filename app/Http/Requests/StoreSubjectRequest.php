<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSubjectRequest extends FormRequest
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
            'subject_code' => ['required', 'string', 'max:40', Rule::unique('subjects', 'subject_code')],
            'subject_name' => ['required', 'string', 'max:120'],
            'major_id' => ['nullable', 'integer', Rule::exists('majors', 'id')],
            'subject_type' => ['required', Rule::in(['Kejuruan Produktif', 'Muatan Nasional', 'Kejuruan', 'Mulok'])],
            'weekly_hours' => ['required', 'integer', 'min:1', 'max:16'],
            'lead_teacher_name' => ['required', 'string', 'max:140'],
            'status' => ['required', Rule::in(['ACTIVE', 'INACTIVE'])],
            'description' => ['nullable', 'string', 'max:1500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'subject_code.required' => 'Kode mata pelajaran wajib diisi.',
            'subject_code.unique' => 'Kode mata pelajaran sudah terdaftar.',
            'subject_name.required' => 'Nama mata pelajaran wajib diisi.',
            'lead_teacher_name.required' => 'Nama guru pengampu utama wajib diisi.',
        ];
    }
}
