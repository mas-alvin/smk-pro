<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreLessonMeetingRequest extends FormRequest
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
            'schedule_id' => ['required', 'integer', 'exists:academic_schedules,id'],
            'meeting_number' => ['required', 'integer', 'min:1', 'max:40'],
            'meeting_date' => ['required', 'date'],
            'journal_topic' => ['nullable', 'string', 'max:500'],
            'learning_objective' => ['nullable', 'string', 'max:500'],
            'teacher_status' => ['nullable', 'in:HADIR,DIGANTIKAN,TIDAK_HADIR'],
            'substitute_teacher_name' => ['nullable', 'string', 'max:160'],
            'teacher_notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
