<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TapGateRequest extends FormRequest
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
            'card_uid' => ['required', 'string', 'max:80'],
            'device_id' => ['nullable', 'integer', 'exists:attendance_devices,id'],
            'event_type' => ['required', Rule::in(['CHECK_IN', 'CHECK_OUT'])],
            'source' => ['nullable', Rule::in(['RFID', 'FINGERPRINT', 'FACE_ID', 'PIN', 'MANUAL'])],
        ];
    }
}
