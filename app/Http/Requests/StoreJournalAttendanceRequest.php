<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreJournalAttendanceRequest extends FormRequest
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
            'entries' => ['required', 'array', 'min:1'],
            'entries.*.person_id' => ['required', 'integer', 'exists:people,id'],
            'entries.*.final_status' => ['required', Rule::in(['HADIR', 'IZIN', 'SAKIT', 'ALPA'])],
            'entries.*.override_reason' => ['nullable', 'string', 'max:300'],
            'finalize' => ['nullable', 'boolean'],
        ];
    }
}
