<?php

namespace App\Http\Requests;

use App\Models\Major;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMajorRequest extends FormRequest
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
        /** @var Major|null $major */
        $major = $this->route('major');

        return [
            'code' => ['required', 'string', 'max:20', Rule::unique('majors', 'code')->ignore($major?->id)],
            'name' => ['required', 'string', 'max:150'],
            'field' => ['nullable', 'string', 'max:120'],
            'campus_scope' => ['required', Rule::in(['Putra & Putri', 'Putra', 'Putri'])],
            'head_name' => ['required', 'string', 'max:150'],
            'accreditation' => ['required', 'string', 'max:30'],
            'spmb_quota' => ['required', 'integer', 'min:1', 'max:500'],
            'status' => ['required', Rule::in(['ACTIVE', 'INACTIVE'])],
            'description' => ['nullable', 'string', 'max:1500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'code.required' => 'Kode jurusan wajib diisi.',
            'code.unique' => 'Kode jurusan sudah digunakan.',
            'name.required' => 'Nama kompetensi keahlian wajib diisi.',
            'head_name.required' => 'Nama Ketua Program Keahlian wajib diisi.',
            'spmb_quota.min' => 'Kuota SPMB minimal 1 siswa.',
        ];
    }
}
