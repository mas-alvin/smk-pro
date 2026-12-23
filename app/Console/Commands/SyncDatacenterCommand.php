<?php

namespace App\Console\Commands;

use App\Services\DatacenterSyncService;
use Illuminate\Console\Command;

class SyncDatacenterCommand extends Command
{
    protected $signature = 'datacenter:sync {--prune : Nonaktifkan/hapus data lokal yang tidak ada di backoffice}';

    protected $description = 'Sinkronkan data siswa, guru, dan staf dari database pusat backoffice (db_simponi) ke smk_pro';

    public function handle(DatacenterSyncService $syncService): int
    {
        $prune = (bool) $this->option('prune');
        $result = $syncService->syncAllFromDatacenter($prune);

        if (! ($result['ok'] ?? false)) {
            $this->error($result['message'] ?? 'Sinkronisasi datacenter gagal.');

            return self::FAILURE;
        }

        $this->info(sprintf(
            'Sinkronisasi selesai: %d siswa, %d guru, %d staf (pruned: %d).',
            $result['students'] ?? 0,
            $result['teachers'] ?? 0,
            $result['staff'] ?? 0,
            $result['pruned'] ?? 0,
        ));

        return self::SUCCESS;
    }
}
