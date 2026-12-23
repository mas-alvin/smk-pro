<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdatePasswordRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Models\Person;
use App\Models\RbacUserRole;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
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

    private function resolveLinkedPerson(User $user): ?Person
    {
        $email = strtolower(trim((string) $user->email));
        $name = strtolower(trim((string) $user->name));

        $person = Person::query()
            ->with(['teacherProfile', 'staffProfile', 'activeRfidCredential:id,person_id,credential_value'])
            ->whereIn('person_type', ['TEACHER', 'STAFF'])
            ->where('status', 'ACTIVE')
            ->where(function (Builder $q) use ($email): void {
                if ($email === '') {
                    $q->whereRaw('1 = 0');
                    return;
                }
                $q->whereHas('teacherProfile', fn (Builder $tp) => $tp->whereRaw('LOWER(sso_account) = ?', [$email]))
                    ->orWhereHas('staffProfile', fn (Builder $sp) => $sp->whereRaw('LOWER(sso_account) = ?', [$email]));
            })
            ->first();

        if (! $person && $name !== '') {
            $person = Person::query()
                ->with(['teacherProfile', 'staffProfile', 'activeRfidCredential:id,person_id,credential_value'])
                ->whereIn('person_type', ['TEACHER', 'STAFF'])
                ->where('status', 'ACTIVE')
                ->whereRaw('LOWER(TRIM(full_name)) = ?', [$name])
                ->first();
        }

        return $person;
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

        $person = $this->resolveLinkedPerson($user);
        $teacherProfile = $person?->teacherProfile;
        $staffProfile = $person?->staffProfile;
        $civitas = $teacherProfile ?? $staffProfile;

        $personBiodata = $person ? [
            'person_id' => $person->id,
            'person_type' => $person->person_type,
            'identity_number' => $person->identity_number ?? '-',
            'gender' => $person->gender ?? 'L',
            'unit_placement' => $person->unit_placement ?? '-',
            'birth_place' => $civitas?->birth_place ?? '',
            'birth_date' => $civitas?->birth_date ? (string) $civitas->birth_date : '',
            'education' => $civitas?->education ?? '',
            'address' => $civitas?->address ?? '',
            'employment_status' => $civitas?->employment_status ?? '-',
            'role_title' => $teacherProfile?->role_title ?? $staffProfile?->position_title ?? '-',
            'division_or_subject' => $teacherProfile?->main_subject ?? $staffProfile?->work_unit ?? '-',
            'sso_account' => $civitas?->sso_account ?? $user->email,
            'rfid_uid' => $person->activeRfidCredential?->credential_value ?? 'Belum Tertaut',
        ] : null;

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone ?: ($teacherProfile?->phone ?? $staffProfile?->phone ?? ''),
            'bio' => $user->bio ?? '',
            'avatar_url' => $user->avatar_path ?: ($civitas?->photo ?? null),
            'role' => $assignment?->role?->role_name ?? 'Administrator Pusat',
            'role_code' => $assignment?->role?->role_code ?? 'SUPER_ADMIN',
            'unit_scope' => $assignment?->unit_scope ?? 'Semua Unit',
            'permissions' => $assignment?->role?->permissions_json ?? [],
            'person_biodata' => $personBiodata,
            'sso_connected' => session()->has('sso_access_token'),
            'sso_profile_url' => session('sso_profile_url', rtrim((string) config('sso.auth_url'), '/').'/profile'),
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

        // Sinkronkan juga ke data Civitas (Guru / Staf) bila akun tertaut
        $person = $this->resolveLinkedPerson($user);
        if ($person) {
            $personUpdates = ['full_name' => $data['name']];
            if (! empty($data['gender'])) {
                $personUpdates['gender'] = $data['gender'];
            }
            $person->update($personUpdates);

            $civitasPayload = array_filter([
                'phone' => $data['phone'] ?? null,
                'birth_place' => $data['birth_place'] ?? null,
                'birth_date' => $data['birth_date'] ?? null,
                'education' => $data['education'] ?? null,
                'address' => $data['address'] ?? null,
            ], fn ($v) => $v !== null);

            if (array_key_exists('avatar', $data) || filter_var($data['remove_avatar'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
                $civitasPayload['photo'] = $avatarPath;
            }

            if ($person->teacherProfile && $civitasPayload !== []) {
                $person->teacherProfile->update($civitasPayload);
            }
            if ($person->staffProfile && $civitasPayload !== []) {
                $person->staffProfile->update($civitasPayload);
            }
        }

        return response()->json([
            'message' => 'Profil akun & biodata berhasil diperbarui.',
            'data' => $this->formatProfilePayload($user->fresh()),
        ]);
    }

    public function updatePassword(UpdatePasswordRequest $request): JsonResponse
    {
        $user = $this->resolveActiveUser($request);
        $data = $request->validated();
        $isSsoSession = $request->session()->has('sso_access_token');

        if (! $isSsoSession && empty($data['current_password'])) {
            throw ValidationException::withMessages([
                'current_password' => ['Sesi SSO tidak terdeteksi. Masukkan password lokal saat ini untuk verifikasi, atau ubah password utama Anda melalui Portal Akun SSO Pusat.'],
            ]);
        }

        if (! empty($data['current_password']) && ! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Password lokal saat ini tidak sesuai. Jika Anda biasa login lewat SSO, silakan ubah password melalui Portal Akun SSO Pusat.'],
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
