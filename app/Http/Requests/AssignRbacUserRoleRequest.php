<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AssignRbacUserRoleRequest extends FormRequest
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
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'rbac_role_id' => ['required_without:rbac_role_ids', 'nullable', 'integer', 'exists:rbac_roles,id'],
            'rbac_role_ids' => ['required_without:rbac_role_id', 'nullable', 'array', 'min:1'],
            'rbac_role_ids.*' => ['integer', 'exists:rbac_roles,id'],
            'unit_scope' => ['required', 'string', 'max:80'],
        ];
    }
}
