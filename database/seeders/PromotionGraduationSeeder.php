<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\ClassPromotion;
use App\Models\ClassStudent;
use App\Models\GraduationBatch;
use App\Models\GraduationBatchStudent;
use App\Models\Person;
use App\Models\SchoolClass;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class PromotionGraduationSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $activeYearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->first()?->id;

        if (! $activeYearId) {
            return;
        }

        $classesByCode = SchoolClass::query()
            ->where('academic_year_id', $activeYearId)
            ->get()
            ->keyBy('class_code');

        if ($classesByCode->isEmpty()) {
            return;
        }

        $adminPerson = Person::query()->updateOrCreate(
            ['identity_number' => '198604122015031001'],
            [
                'central_user_uuid' => (string) Str::uuid(),
                'educational_unit_uuid' => '11111111-1111-4111-8111-111111111101',
                'unit_code' => 'UNIT-SMK-PA',
                'unit_placement' => 'Lintas Unit Pa/Pi',
                'person_type' => 'TEACHER',
                'full_name' => 'Ahmad Fauzi, S.Kom., M.T.',
                'gender' => 'L',
                'guardian_phone' => '081234560001',
                'status' => 'ACTIVE',
                'notes' => 'Wakil Kepala Bidang Kurikulum SMK Al-Mujtama.',
                'synced_at' => now(),
            ],
        );

        $students = [
            ['nisn' => '0081234567', 'name' => 'Randi Pangalila Putra', 'gender' => 'L', 'unit' => 'Putra', 'class_code' => 'XII-PPLG-1', 'status' => 'ACTIVE'],
            ['nisn' => '0081234568', 'name' => 'Salsa Bila Ramadhani', 'gender' => 'P', 'unit' => 'Putri', 'class_code' => 'XI-PPLG-2', 'status' => 'ACTIVE'],
            ['nisn' => '0081234569', 'name' => 'Muhammad Zaky Al-Faruq', 'gender' => 'L', 'unit' => 'Putra', 'class_code' => 'XII-PPLG-1', 'status' => 'ACTIVE'],
            ['nisn' => '0081234570', 'name' => 'Aulia Rahmaniyah', 'gender' => 'P', 'unit' => 'Putri', 'class_code' => 'XII-TBS-1', 'status' => 'ACTIVE'],
            ['nisn' => '0081234571', 'name' => 'Ahmad Fadhil Hakim', 'gender' => 'L', 'unit' => 'Putra', 'class_code' => 'X-PPLG-1', 'status' => 'ACTIVE'],
            ['nisn' => '0081234572', 'name' => 'Nayla Putri Azzahra', 'gender' => 'P', 'unit' => 'Putri', 'class_code' => 'X-TBS-1', 'status' => 'ACTIVE'],
            ['nisn' => '0081234573', 'name' => 'Bagus Prasetyo Wibowo', 'gender' => 'L', 'unit' => 'Putra', 'class_code' => 'XI-PPLG-1', 'status' => 'ACTIVE'],
            ['nisn' => '0081234574', 'name' => 'Zahra Safira Maulida', 'gender' => 'P', 'unit' => 'Putri', 'class_code' => 'XII-PPLG-2', 'status' => 'ACTIVE'],
            ['nisn' => '0081234575', 'name' => 'Nadia Kartika Sari', 'gender' => 'P', 'unit' => 'Putri', 'class_code' => 'XI-TBS-1', 'status' => 'ACTIVE'],
            ['nisn' => '0081234576', 'name' => 'Dimas Ardiansyah Pratama', 'gender' => 'L', 'unit' => 'Putra', 'class_code' => 'XII-PPLG-1', 'status' => 'ACTIVE'],
            ['nisn' => '0081234577', 'name' => 'Citra Ayu Lestari', 'gender' => 'P', 'unit' => 'Putri', 'class_code' => 'XII-PPLG-2', 'status' => 'ACTIVE'],
            ['nisn' => '0081234578', 'name' => 'Rizka Amelia Putri', 'gender' => 'P', 'unit' => 'Putri', 'class_code' => 'XII-TBS-1', 'status' => 'ACTIVE'],
            ['nisn' => '0081234579', 'name' => 'Fauzan Ramadhan', 'gender' => 'L', 'unit' => 'Putra', 'class_code' => 'X-PPLG-1', 'status' => 'ACTIVE'],
            ['nisn' => '0081234580', 'name' => 'Khumairoh Fitria', 'gender' => 'P', 'unit' => 'Putri', 'class_code' => 'X-PPLG-2', 'status' => 'ACTIVE'],
        ];

        foreach ($students as $student) {
            $class = $classesByCode->get($student['class_code']) ?? $classesByCode->first();
            $isPutra = $student['unit'] === 'Putra';

            $person = Person::query()->updateOrCreate(
                ['identity_number' => $student['nisn']],
                [
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => $isPutra
                        ? '11111111-1111-4111-8111-111111111101'
                        : '22222222-2222-4222-8222-222222222202',
                    'unit_code' => $isPutra ? 'UNIT-SMK-PA' : 'UNIT-SMK-PI',
                    'unit_placement' => $student['unit'],
                    'person_type' => 'STUDENT',
                    'full_name' => $student['name'],
                    'gender' => $student['gender'],
                    'guardian_phone' => '085233445566',
                    'status' => $student['status'],
                    'notes' => 'Peserta didik terdaftar aktif untuk evaluasi kenaikan dan kelulusan.',
                    'synced_at' => now(),
                ],
            );

            ClassStudent::query()->updateOrCreate(
                [
                    'academic_year_id' => $activeYearId,
                    'class_id' => $class->id,
                    'person_id' => $person->id,
                ],
                [
                    'start_date' => '2026-07-13',
                    'end_date' => null,
                    'enrollment_status' => 'ACTIVE',
                ],
            );
        }

        // Seed 3 alumni records for Angkatan sebelumnya
        $alumniData = [
            ['nisn' => '0071234501', 'name' => 'Muhammad Iqbal Maulana', 'gender' => 'L', 'unit' => 'Putra', 'class_code' => 'XII-PPLG-1', 'career' => 'KERJA'],
            ['nisn' => '0071234502', 'name' => 'Siti Rohmah Hidayati', 'gender' => 'P', 'unit' => 'Putri', 'class_code' => 'XII-TBS-1', 'career' => 'WIRAUSAHA'],
            ['nisn' => '0071234503', 'name' => 'Haikal Firdaus', 'gender' => 'L', 'unit' => 'Putra', 'class_code' => 'XII-PPLG-1', 'career' => 'KULIAH'],
        ];

        $batch = GraduationBatch::query()->updateOrCreate(
            [
                'academic_year_id' => $activeYearId,
                'generation_label' => 'Angkatan 2025 (Al-Falah)',
            ],
            [
                'educational_unit_uuid' => null,
                'total_graduated' => count($alumniData),
                'decided_by_person_id' => $adminPerson->id,
                'decided_by_name' => $adminPerson->full_name,
                'graduated_at' => '2026-05-05 09:00:00',
                'notes' => 'Penetapan kelulusan serentak lintas jurusan PPLG & TBS Tahun Sebelumnya.',
            ],
        );

        foreach ($alumniData as $alumni) {
            $class = $classesByCode->get($alumni['class_code']) ?? $classesByCode->first();
            $isPutra = $alumni['unit'] === 'Putra';

            $person = Person::query()->updateOrCreate(
                ['identity_number' => $alumni['nisn']],
                [
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => $isPutra
                        ? '11111111-1111-4111-8111-111111111101'
                        : '22222222-2222-4222-8222-222222222202',
                    'unit_code' => $isPutra ? 'UNIT-SMK-PA' : 'UNIT-SMK-PI',
                    'unit_placement' => $alumni['unit'],
                    'person_type' => 'STUDENT',
                    'full_name' => $alumni['name'],
                    'gender' => $alumni['gender'],
                    'guardian_phone' => '081355667788',
                    'status' => 'GRADUATED',
                    'notes' => 'Alumni terdata tracer study.',
                    'synced_at' => now(),
                ],
            );

            GraduationBatchStudent::query()->updateOrCreate(
                [
                    'graduation_batch_id' => $batch->id,
                    'person_id' => $person->id,
                ],
                [
                    'last_class_id' => $class->id,
                    'career_status' => $alumni['career'],
                    'created_at' => now(),
                ],
            );
        }

        // Seed 1 historical promotion log if both classes exist
        $xPplg1 = $classesByCode->get('X-PPLG-1');
        $xiPplg1 = $classesByCode->get('XI-PPLG-1');
        if ($xPplg1 && $xiPplg1 && ! ClassPromotion::query()->where('academic_year_id', $activeYearId)->exists()) {
            ClassPromotion::query()->create([
                'academic_year_id' => $activeYearId,
                'from_class_id' => $xPplg1->id,
                'to_class_id' => $xiPplg1->id,
                'promoted_count' => 1,
                'executed_by_person_id' => $adminPerson->id,
                'executed_by_name' => $adminPerson->full_name,
                'executed_at' => now()->subDays(10),
                'notes' => 'Berita acara uji kenaikan rombel awal tahun ajaran.',
            ]);
        }
    }
}
