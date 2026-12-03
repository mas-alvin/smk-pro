<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePersonCredentialRequest extends FormRequest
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
        $param = $this->route('credential');
        $credentialId = is_object($param) ? $param->id : (int) $param;

        return [
            'credential_value' => [
                'required',
                'string',
                'max:150',
                Rule::unique('person_credentials', 'credential_value')
                    ->where('credential_type', 'RFID')
                    ->ignore($credentialId),
            ],
            'person_id' => ['nullable', 'integer', 'exists:people,id'],
            'device_id' => ['nullable', 'integer', 'exists:attendance_devices,id'],
            'device_ids' => ['nullable', 'array'],
            'device_ids.*' => ['integer', 'exists:attendance_devices,id'],
            'status' => ['required', Rule::in(['ACTIVE', 'UNLINKED', 'BLOCKED', 'LOST'])],
            'block_reason' => ['nullable', 'string', 'max:500'],
        ];
    }
}
