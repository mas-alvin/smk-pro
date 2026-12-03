<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreManualAttendanceRequest extends FormRequest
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
            'person_id' => ['required', 'integer', 'exists:people,id'],
            'attendance_date' => ['required', 'date'],
            'attendance_status' => ['required', Rule::in(['PRESENT', 'LATE', 'AUTO', 'ABSENT', 'SICK', 'LEAVE', 'OFFICIAL_DUTY', 'EXCUSED'])],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
