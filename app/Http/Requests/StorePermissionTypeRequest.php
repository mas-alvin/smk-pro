<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePermissionTypeRequest extends FormRequest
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
            'code' => ['required', 'string', 'max:30', Rule::unique('permission_types', 'code')],
            'name' => ['required', 'string', 'max:120'],
            'attendance_impact' => ['required', 'string', 'max:80'],
            'requires_attachment' => ['required', 'boolean'],
            'free_gate' => ['required', 'boolean'],
            'approver_role' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'code.required' => 'Kode jenis izin wajib diisi.',
            'code.unique' => 'Kode jenis izin tersebut sudah terdaftar.',
            'name.required' => 'Nama jenis perizinan wajib diisi.',
        ];
    }
}
