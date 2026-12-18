<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStaffRequest extends FormRequest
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
        $param = $this->route('staff');
        $staffId = is_object($param) ? $param->id : (int) $param;

        return [
            'full_name' => ['required', 'string', 'max:160'],
            'identity_number' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('people', 'identity_number')->ignore($staffId),
            ],
            'gender' => ['nullable', Rule::in(['L', 'P'])],
            'position_title' => ['required', 'string', 'max:140'],
            'work_unit' => ['required', 'string', 'max:120'],
            'sso_role' => ['nullable', 'string', 'max:120'],
            'campus_location' => ['required', 'string', 'max:120'],
            'duty_status' => ['required', Rule::in(['Aktif', 'Bertugas', 'Nonaktif'])],
            'phone' => ['nullable', 'string', 'max:30'],
            'birth_place' => ['nullable', 'string', 'max:120'],
            'birth_date' => ['nullable', 'string', 'max:60'],
            'education' => ['nullable', 'string', 'max:120'],
            'address' => ['nullable', 'string', 'max:255'],
            'employment_status' => ['nullable', 'string', 'max:80'],
            'join_year' => ['nullable', 'string', 'max:20'],
            'sso_account' => ['nullable', 'string', 'max:160'],
            'rfid_uid' => ['nullable', 'string', 'max:50'],
            'photo' => ['nullable', 'string', 'max:350000'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
