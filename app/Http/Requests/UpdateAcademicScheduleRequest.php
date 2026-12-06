<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAcademicScheduleRequest extends FormRequest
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
            'academic_year_id' => ['required', 'integer', Rule::exists('academic_years', 'id')],
            'class_id' => ['required', 'integer', Rule::exists('classes', 'id')],
            'subject_id' => ['required', 'integer', Rule::exists('subjects', 'id')],
            'teacher_name' => ['required', 'string', 'max:140'],
            'campus_unit' => ['required', Rule::in(['Putra', 'Putri'])],
            'day_name' => ['required', Rule::in(['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'])],
            'jp_slot' => ['required', 'string', 'max:20', 'regex:/^[A-Z0-9_]+$/'],
            'jp_count' => ['nullable', 'integer', 'min:1', 'max:6'],
            'category' => ['required', Rule::in(['PRODUKTIF', 'NORMATIF', 'ADAPTIF', 'MULOK'])],
            'room_name' => ['required', 'string', 'max:80'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'class_id.required' => 'Rombel wajib dipilih.',
            'subject_id.required' => 'Mata pelajaran wajib dipilih.',
            'teacher_name.required' => 'Nama guru pengampu wajib diisi.',
            'room_name.required' => 'Ruangan / laboratorium wajib diisi.',
        ];
    }
}
