<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdatePasswordRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Models\RbacUserRole;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    private function resolveActiveUser(Request $request): User
    {
        return $request->user()
            ?? User::query()->orderBy('id')->firstOrCreate(
                ['email' => 'admin@smkpro.sch.id'],
                ['name' => 'Super Admin', 'password' => Hash::make('password')],
            );
    }

    /**
     * @return array<string, mixed>
     */
    private function formatProfilePayload(User $user): array
    {
        $assignment = RbacUserRole::query()
            ->with('role:id,role_code,role_name,permissions_json')
            ->where('user_id', $user->id)
            ->where('status', 'ACTIVE')
            ->first();

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone ?? '',
            'bio' => $user->bio ?? '',
            'avatar_url' => $user->avatar_path,
            'role' => $assignment?->role?->role_name ?? 'Administrator Pusat',
            'role_code' => $assignment?->role?->role_code ?? 'SUPER_ADMIN',
            'unit_scope' => $assignment?->unit_scope ?? 'Semua Unit',
            'permissions' => $assignment?->role?->permissions_json ?? [],
            'updated_at' => $user->updated_at?->toDateTimeString(),
        ];
    }

    public function index(Request $request): Response
    {
        $user = $this->resolveActiveUser($request);

        return Inertia::render('Profil/Index', [
            'profile' => $this->formatProfilePayload($user),
        ]);
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $this->resolveActiveUser($request);
        $data = $request->validated();

        $avatarPath = $user->avatar_path;
        if (filter_var($data['remove_avatar'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
            if ($avatarPath && str_starts_with($avatarPath, '/storage/')) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $avatarPath));
            }
            $avatarPath = null;
        } elseif ($request->hasFile('avatar')) {
            if ($avatarPath && str_starts_with($avatarPath, '/storage/')) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $avatarPath));
            }
            $stored = $request->file('avatar')->store('avatars', 'public');
            $avatarPath = '/storage/'.$stored;
        }

        $user->update([
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'bio' => $data['bio'] ?? null,
            'avatar_path' => $avatarPath,
        ]);

        return response()->json([
            'message' => 'Profil akun berhasil diperbarui.',
            'data' => $this->formatProfilePayload($user->fresh()),
        ]);
    }

    public function updatePassword(UpdatePasswordRequest $request): JsonResponse
    {
        $user = $this->resolveActiveUser($request);
        $data = $request->validated();

        if (! empty($data['current_password']) && ! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Password saat ini tidak sesuai.'],
            ]);
        }

        $user->update([
            'password' => Hash::make($data['password']),
        ]);

        return response()->json([
            'message' => 'Password akun berhasil diperbarui.',
        ]);
    }
}
