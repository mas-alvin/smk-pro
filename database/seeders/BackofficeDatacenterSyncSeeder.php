<?php

namespace Database\Seeders;

use App\Services\DatacenterSyncService;
use Illuminate\Database\Seeder;

class BackofficeDatacenterSyncSeeder extends Seeder
{
    /**
     * Tarik dan sinkronkan seluruh data siswa & guru SMKS-AMT dari Backoffice Data Center (db_simponi).
     */
    public function run(): void
    {
        $result = app(DatacenterSyncService::class)->syncAllFromDatacenter(pruneNonMatching: true);

        if (! $result['ok']) {
            $this->command?->warn($result['message']);

            return;
        }

        $this->command?->info($result['message']);
    }
}
