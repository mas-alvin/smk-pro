<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreRbacRoleRequest extends FormRequest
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
            'role_code' => ['required', 'string', 'max:50'],
            'role_name' => ['required', 'string', 'max:100'],
            'scope_label' => ['required', 'string', 'max:120'],
            'permissions_json' => ['required', 'array', 'min:1'],
            'permissions_json.*' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:500'],
        ];
    }
}
