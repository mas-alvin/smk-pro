<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTeacherRequest extends FormRequest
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
        $param = $this->route('teacher');
        $teacherId = is_object($param) ? $param->id : (int) $param;

        return [
            'full_name' => ['required', 'string', 'max:160'],
            'identity_number' => [
                'required',
                'string',
                'max:50',
                Rule::unique('people', 'identity_number')->ignore($teacherId),
            ],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'unit_placement' => ['required', Rule::in(['Putra', 'Putri', 'Lintas Unit Pa/Pi'])],
            'status' => ['required', Rule::in(['ACTIVE', 'INACTIVE'])],
            'teacher_category' => ['required', 'string', 'max:80'],
            'main_subject' => ['required', 'string', 'max:140'],
            'role_title' => ['nullable', 'string', 'max:140'],
            'phone' => ['nullable', 'string', 'max:30'],
            'education' => ['nullable', 'string', 'max:120'],
            'employment_status' => ['nullable', 'string', 'max:80'],
            'join_year' => ['nullable', 'string', 'max:20'],
            'birth_place' => ['nullable', 'string', 'max:120'],
            'birth_date' => ['nullable', 'string', 'max:60'],
            'address' => ['nullable', 'string', 'max:255'],
            'sso_account' => ['nullable', 'string', 'max:160'],
            'rfid_uid' => ['nullable', 'string', 'max:50'],
            'cross_campus' => ['sometimes', 'boolean'],
            'photo' => ['nullable', 'string', 'max:350000'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
