<?php

namespace App\Services;

use App\Models\InstitutionUnit;
use App\Models\SatelliteApp;
use App\Models\SystemSetting;
use Illuminate\Support\Facades\DB;

class SystemSettingService
{
    /**
     * @return array<string, mixed>
     */
    public function getInstitutionUnits(): array
    {
        $units = InstitutionUnit::query()
            ->select(['id', 'code', 'kind', 'name', 'npsn', 'level', 'leader', 'address', 'students_count', 'status'])
            ->orderBy('id')
            ->get();

        return [
            'campuses' => $units->where('kind', 'CAMPUS')->values()->all(),
            'units' => $units->where('kind', 'UNIT')->values()->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function createInstitutionUnit(array $data): array
    {
        $created = DB::transaction(fn (): InstitutionUnit => InstitutionUnit::query()->create([
            'code' => $data['code'],
            'kind' => $data['kind'],
            'name' => $data['name'],
            'npsn' => $data['npsn'] ?? null,
            'level' => $data['level'] ?? null,
            'leader' => $data['leader'] ?? null,
            'address' => $data['address'] ?? null,
            'students_count' => (int) ($data['students_count'] ?? 0),
            'status' => $data['status'] ?? 'ACTIVE',
        ]));

        return ['record' => $created];
    }

    public function deleteInstitutionUnit(InstitutionUnit $unit): int
    {
        $id = $unit->id;
        DB::transaction(fn () => $unit->delete());

        return $id;
    }

    /**
     * @return array<string, mixed>
     */
    public function getSatelliteApps(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));

        $paginator = SatelliteApp::query()
            ->select(['id', 'code', 'name', 'client_id', 'redirect_uri', 'scope', 'connected_devices', 'status'])
            ->when($search !== '', fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('client_id', 'like', "%{$search}%"))
            ->orderBy('id')
            ->paginate($perPage);

        return ['paginator' => $paginator];
    }

    /**
     * @return array<string, mixed>
     */
    public function createSatelliteApp(array $data): array
    {
        $created = DB::transaction(fn (): SatelliteApp => SatelliteApp::query()->create([
            'code' => $data['code'],
            'name' => $data['name'],
            'client_id' => $data['client_id'],
            'redirect_uri' => $data['redirect_uri'],
            'scope' => $data['scope'],
            'connected_devices' => $data['connected_devices'] ?? 'Web App',
            'status' => $data['status'] ?? 'ACTIVE',
        ]));

        return ['record' => $created];
    }

    public function toggleSatelliteStatus(SatelliteApp $app): SatelliteApp
    {
        return DB::transaction(function () use ($app): SatelliteApp {
            $app->update(['status' => $app->status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE']);

            return $app->fresh();
        });
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function getSystemSettings(): array
    {
        return SystemSetting::query()
            ->select(['id', 'setting_key', 'setting_group', 'label', 'setting_value', 'value_type'])
            ->orderBy('setting_group')
            ->orderBy('id')
            ->get()
            ->toArray();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function updateSettings(array $settings): array
    {
        DB::transaction(function () use ($settings): void {
            foreach ($settings as $row) {
                SystemSetting::query()
                    ->where('setting_key', $row['setting_key'])
                    ->update(['setting_value' => (string) ($row['setting_value'] ?? '')]);
            }
        });

        return $this->getSystemSettings();
    }
}
