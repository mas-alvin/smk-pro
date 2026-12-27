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
            'schedule_id' => ['nullable', 'integer', 'exists:academic_schedules,id'],
            'meeting_date' => ['nullable', 'date'],
            'journal_topic' => ['nullable', 'string', 'max:500'],
            'learning_objective' => ['nullable', 'string', 'max:500'],
            'entries' => ['required', 'array', 'min:1'],
            'entries.*.person_id' => ['required', 'integer', 'exists:people,id'],
            'entries.*.final_status' => ['required', Rule::in(['HADIR', 'IZIN', 'SAKIT', 'ALPA'])],
            'entries.*.label_ids' => ['nullable', 'array'],
            'entries.*.label_ids.*' => ['integer'],
            'finalize' => ['nullable', 'boolean'],
        ];
    }
}
