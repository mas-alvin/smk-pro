<?php

namespace Database\Seeders;

use App\Services\DatacenterSyncService;
use Illuminate\Database\Seeder;

class BackofficeDatacenterSyncSeeder extends Seeder
{
    /**
     * Tarik dan sinkronkan seluruh data siswa, guru, & staf SMKS-AMT dari Backoffice Data Center (db_simponi),
     * lengkapi data GTK bila perlu, lalu lakukan plotting wali kelas, 1 mapel = 1 guru, dan jadwal pelajaran.
     */
    public function run(): void
    {
        $result = app(DatacenterSyncService::class)->syncAllFromDatacenter(pruneNonMatching: true);

        if (! $result['ok']) {
            $this->command?->warn($result['message']);
        } else {
            $this->command?->info($result['message']);
        }

        $this->call([
            TeacherStaffAndPlottingSeeder::class,
            AcademicScheduleSeeder::class,
        ]);
    }
}
