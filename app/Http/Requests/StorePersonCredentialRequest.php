<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePersonCredentialRequest extends FormRequest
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
            'credential_value' => [
                'required',
                'string',
                'max:150',
                Rule::unique('person_credentials', 'credential_value')->where('credential_type', 'RFID'),
            ],
            'person_id' => ['nullable', 'integer', 'exists:people,id'],
            'device_id' => ['nullable', 'integer', 'exists:attendance_devices,id'],
            'device_ids' => ['nullable', 'array'],
            'device_ids.*' => ['integer', 'exists:attendance_devices,id'],
            'status' => ['sometimes', Rule::in(['ACTIVE', 'UNLINKED', 'BLOCKED', 'LOST'])],
            'block_reason' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'credential_value.required' => 'UID kartu RFID wajib diisi atau dipindai.',
            'credential_value.unique' => 'UID kartu RFID tersebut sudah terdaftar di sistem.',
        ];
    }
}
