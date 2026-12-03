<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSatelliteAppRequest extends FormRequest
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
            'code' => ['required', 'string', 'max:50'],
            'name' => ['required', 'string', 'max:160'],
            'client_id' => ['required', 'string', 'max:120'],
            'redirect_uri' => ['required', 'string', 'max:255'],
            'scope' => ['required', 'string', 'max:255'],
            'connected_devices' => ['nullable', 'string', 'max:80'],
            'status' => ['nullable', Rule::in(['ACTIVE', 'INACTIVE'])],
        ];
    }
}
