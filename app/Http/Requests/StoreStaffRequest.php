<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStaffRequest extends FormRequest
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
            'full_name' => ['required', 'string', 'max:160'],
            'position_title' => ['required', 'string', 'max:140'],
            'work_unit' => ['required', 'string', 'max:120'],
            'sso_role' => ['nullable', 'string', 'max:120'],
            'campus_location' => ['required', 'string', 'max:120'],
            'duty_status' => ['required', Rule::in(['Aktif', 'Bertugas', 'Nonaktif'])],
            'phone' => ['nullable', 'string', 'max:30'],
            'rfid_uid' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'full_name.required' => 'Nama lengkap dan gelar staf wajib diisi.',
            'position_title.required' => 'Jabatan staf wajib diisi.',
            'work_unit.required' => 'Unit kerja wajib diisi.',
        ];
    }
}
