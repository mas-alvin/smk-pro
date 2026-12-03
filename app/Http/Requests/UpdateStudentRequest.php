<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStudentRequest extends FormRequest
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
        $studentParam = $this->route('student');
        $studentId = is_object($studentParam) ? $studentParam->id : (int) $studentParam;

        return [
            'full_name' => ['required', 'string', 'max:160'],
            'identity_number' => [
                'required',
                'string',
                'max:50',
                Rule::unique('people', 'identity_number')->ignore($studentId),
            ],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'unit_placement' => ['required', Rule::in(['Putra', 'Putri'])],
            'class_id' => ['required', 'integer', 'exists:classes,id'],
            'status' => ['required', Rule::in(['ACTIVE', 'INACTIVE', 'MUTATED', 'GRADUATED'])],
            'rfid_uid' => ['nullable', 'string', 'max:50'],
            'birth_place' => ['nullable', 'string', 'max:120'],
            'birth_date' => ['nullable', 'string', 'max:60'],
            'religion' => ['nullable', 'string', 'max:40'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
            'entry_year' => ['nullable', 'string', 'max:30'],
            'guardian_name' => ['nullable', 'string', 'max:140'],
            'guardian_relation' => ['nullable', 'string', 'max:60'],
            'guardian_job' => ['nullable', 'string', 'max:100'],
            'guardian_phone' => ['nullable', 'string', 'max:30'],
            'sso_account' => ['nullable', 'string', 'max:160'],
            'photo' => ['nullable', 'string', 'max:350000'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'full_name.required' => 'Nama lengkap siswa wajib diisi.',
            'identity_number.required' => 'NISN siswa wajib diisi.',
            'identity_number.unique' => 'NISN tersebut sudah digunakan oleh siswa lain.',
            'class_id.required' => 'Rombongan belajar penempatan wajib dipilih.',
        ];
    }
}
