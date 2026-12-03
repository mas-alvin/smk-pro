<?php

namespace App\Http\Requests;

use App\Models\SchoolClass;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSchoolClassRequest extends FormRequest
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
        /** @var SchoolClass|null $schoolClass */
        $schoolClass = $this->route('schoolClass');

        return [
            'academic_year_id' => ['required', 'integer', Rule::exists('academic_years', 'id')],
            'major_id' => ['required', 'integer', Rule::exists('majors', 'id')],
            'class_code' => [
                'required',
                'string',
                'max:40',
                Rule::unique('classes', 'class_code')
                    ->ignore($schoolClass?->id)
                    ->where('academic_year_id', $this->integer('academic_year_id'))
                    ->where('campus_unit', (string) $this->input('campus_unit')),
            ],
            'class_name' => ['required', 'string', 'max:100'],
            'grade_level' => ['required', Rule::in(['X', 'XI', 'XII'])],
            'campus_unit' => ['required', Rule::in(['Putra', 'Putri'])],
            'homeroom_teacher_name' => ['required', 'string', 'max:140'],
            'capacity' => ['required', 'integer', 'min:1', 'max:50'],
            'students_count' => ['required', 'integer', 'min:0', 'max:50'],
            'status' => ['required', Rule::in(['ACTIVE', 'INACTIVE', 'ARCHIVED'])],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'academic_year_id.required' => 'Tahun ajaran wajib dipilih.',
            'major_id.required' => 'Jurusan wajib dipilih.',
            'class_code.required' => 'Kode rombel wajib diisi.',
            'class_code.unique' => 'Kode rombel sudah ada pada tahun ajaran dan unit tersebut.',
            'class_name.required' => 'Nama rombel wajib diisi.',
            'homeroom_teacher_name.required' => 'Nama wali kelas wajib diisi.',
        ];
    }
}
