<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreClassPromotionRequest extends FormRequest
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
            'person_ids' => ['required', 'array', 'min:1'],
            'person_ids.*' => ['required', 'integer', 'distinct', 'exists:people,id'],
            'to_class_id' => ['required', 'integer', 'exists:classes,id'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'person_ids.required' => 'Pilih minimal satu siswa yang akan dinaikkan kelasnya.',
            'person_ids.min' => 'Pilih minimal satu siswa yang akan dinaikkan kelasnya.',
            'to_class_id.required' => 'Rombel tujuan kenaikan wajib dipilih.',
            'to_class_id.exists' => 'Rombel tujuan tidak ditemukan.',
        ];
    }
}
