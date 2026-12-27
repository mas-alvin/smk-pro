<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAttendancePermissionRequest extends FormRequest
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
            'permission_type_id' => ['required', 'integer', 'exists:permission_types,id'],
            'person_ids' => ['required', 'array', 'min:1'],
            'person_ids.*' => ['required', 'integer', 'distinct', 'exists:people,id'],
            'title' => ['nullable', 'string', 'max:160'],
            'start_at' => ['required', 'date'],
            'end_at' => ['required', 'date', 'after_or_equal:start_at'],
            'scope_type' => ['sometimes', Rule::in(['FULL_DAY', 'PARTIAL_HOURS'])],
            'free_gate' => ['required', 'boolean'],
            'reason' => ['required', 'string', 'max:1000'],
            'attachment' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'permission_type_id.required' => 'Jenis perizinan wajib dipilih.',
            'person_ids.required' => 'Pilih minimal satu siswa untuk pengajuan izin.',
            'person_ids.min' => 'Pilih minimal satu siswa untuk pengajuan izin.',
            'start_at.required' => 'Waktu mulai izin wajib diisi.',
            'end_at.after_or_equal' => 'Waktu selesai izin tidak boleh mendahului waktu mulai.',
            'reason.required' => 'Alasan atau keterangan izin wajib diisi.',
            'attachment.mimes' => 'Lampiran harus berupa gambar (JPG/PNG/WEBP) atau dokumen PDF.',
            'attachment.max' => 'Ukuran lampiran maksimal 5 MB.',
        ];
    }
}
