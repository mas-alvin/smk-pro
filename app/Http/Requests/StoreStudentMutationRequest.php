<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStudentMutationRequest extends FormRequest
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
            'mutation_type' => ['required', Rule::in(['MUTATION_IN', 'MUTATION_OUT', 'INTERNAL_TRANSFER'])],
            'person_id' => ['required_unless:mutation_type,MUTATION_IN', 'nullable', 'integer', 'exists:people,id'],
            'full_name' => ['required_if:mutation_type,MUTATION_IN', 'nullable', 'string', 'max:160'],
            'identity_number' => ['nullable', 'string', 'max:50'],
            'unit_placement' => ['nullable', Rule::in(['Putra', 'Putri'])],
            'target_class_id' => ['required_unless:mutation_type,MUTATION_OUT', 'nullable', 'integer', 'exists:classes,id'],
            'external_school_name' => ['required_unless:mutation_type,INTERNAL_TRANSFER', 'nullable', 'string', 'max:180'],
            'certificate_number' => ['nullable', 'string', 'max:100'],
            'effective_date' => ['required', 'date'],
            'verification_status' => ['nullable', Rule::in(['PENDING', 'VERIFIED', 'COMPLETED', 'REJECTED'])],
            'reason' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'full_name.required_if' => 'Nama lengkap siswa wajib diisi untuk Mutasi Masuk.',
            'person_id.required_unless' => 'Siswa aktif wajib dipilih terlebih dahulu.',
            'target_class_id.required_unless' => 'Rombel tujuan wajib dipilih.',
            'external_school_name.required_unless' => 'Nama sekolah asal atau sekolah tujuan wajib diisi.',
            'effective_date.required' => 'Tanggal efektif mutasi wajib diisi.',
        ];
    }
}
