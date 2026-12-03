<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStudentPointTransactionRequest extends FormRequest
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
            'kind' => ['required', Rule::in(['PRESTASI', 'PELANGGARAN'])],
            'category_id' => ['nullable', 'integer'],
            'title' => ['required', 'string', 'max:200'],
            'points' => ['required', 'integer', 'min:1', 'max:500'],
            'handler_name' => ['nullable', 'string', 'max:140'],
            'sanction' => ['nullable', 'string', 'max:500'],
            'recorded_at' => ['nullable', 'date'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'person_id.required' => 'Siswa wajib dipilih.',
            'title.required' => 'Deskripsi atau judul catatan wajib diisi.',
            'points.required' => 'Bobot poin wajib diisi.',
        ];
    }
}
