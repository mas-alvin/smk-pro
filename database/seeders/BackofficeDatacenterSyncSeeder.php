<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\HomeroomAssignment;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Services\DatacenterSyncService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class BackofficeDatacenterSyncSeeder extends Seeder
{
    /**
     * Tarik dan sinkronkan seluruh data siswa & guru SMKS-AMT dari Backoffice Data Center (db_simponi),
     * serta perbarui wali kelas dan jadwal pelajaran untuk rombel yang tersinkronisasi.
     */
    public function run(): void
    {
        $result = app(DatacenterSyncService::class)->syncAllFromDatacenter(pruneNonMatching: true);

        if (! $result['ok']) {
            $this->command?->warn($result['message']);

            return;
        }

        $currYear = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::query()->first();
        $teachers = Person::query()->where('person_type', 'TEACHER')->where('status', 'ACTIVE')->orderBy('id')->get();

        if ($currYear && $teachers->isNotEmpty()) {
            $activeClasses = SchoolClass::query()
                ->where('academic_year_id', $currYear->id)
                ->where('status', 'ACTIVE')
                ->orderBy('id')
                ->get();

            $counselor = $teachers->last();
            foreach ($activeClasses as $cIdx => $schoolClass) {
                $teacher = $teachers[$cIdx % $teachers->count()];
                if ($schoolClass->homeroom_teacher_name === 'Belum Ditentukan') {
                    $schoolClass->update(['homeroom_teacher_name' => $teacher->full_name]);
                }

                HomeroomAssignment::query()->firstOrCreate(
                    ['class_id' => $schoolClass->id, 'academic_year_id' => $currYear->id],
                    [
                        'assignment_uuid' => (string) Str::uuid(),
                        'homeroom_person_id' => $teacher->id,
                        'counselor_person_id' => $counselor->id,
                        'sk_number' => 'SK-WK/26/0'.($cIdx + 1),
                        'start_date' => $currYear->start_date,
                        'end_date' => $currYear->end_date,
                        'is_active' => true,
                    ],
                );
            }
        }

        $this->call(AcademicScheduleSeeder::class);

        $this->command?->info($result['message']);
    }
}
