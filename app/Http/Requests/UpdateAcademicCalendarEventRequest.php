<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAcademicCalendarEventRequest extends FormRequest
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
            'academic_year_id' => ['nullable', 'integer', Rule::exists('academic_years', 'id')],
            'title' => ['required', 'string', 'max:160'],
            'event_type' => ['required', Rule::in(['PKL', 'EXAM', 'HOLIDAY', 'EVENT'])],
            'scope_type' => ['required', Rule::in(['ALL', 'JURUSAN', 'TINGKAT', 'ROMBEL'])],
            'major_id' => ['nullable', 'integer', Rule::exists('majors', 'id'), 'required_if:scope_type,JURUSAN'],
            'grade_level' => ['nullable', Rule::in(['X', 'XI', 'XII']), 'required_if:scope_type,TINGKAT'],
            'class_ids' => ['nullable', 'array', 'required_if:scope_type,ROMBEL'],
            'class_ids.*' => ['integer', Rule::exists('classes', 'id')],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'affects_attendance' => ['required', 'boolean'],
            'attendance_impact_label' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:1500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'Judul agenda wajib diisi.',
            'end_date.after_or_equal' => 'Tanggal berakhir harus sama atau setelah tanggal mulai.',
            'major_id.required_if' => 'Jurusan sasaran wajib dipilih.',
            'grade_level.required_if' => 'Tingkat kelas wajib dipilih.',
            'class_ids.required_if' => 'Minimal satu rombel sasaran wajib dipilih.',
        ];
    }
}
