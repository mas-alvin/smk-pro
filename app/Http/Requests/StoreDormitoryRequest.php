<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDormitoryRequest extends FormRequest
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
            'code' => ['required', 'string', 'max:30', Rule::unique('dormitories', 'code')],
            'building' => ['required', 'string', 'max:120'],
            'room_name' => ['required', 'string', 'max:140'],
            'campus' => ['required', Rule::in(['Putra', 'Putri'])],
            'capacity' => ['required', 'integer', 'min:1', 'max:100'],
            'occupied' => ['nullable', 'integer', 'min:0', 'max:100'],
            'supervisor' => ['required', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
