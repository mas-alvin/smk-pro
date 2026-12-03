<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AcademicYearSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $records = [
            ['name' => '2027/2028', 'start_date' => '2027-07-12', 'end_date' => '2028-06-17', 'is_active' => false, 'status' => 'SCHEDULED', 'notes' => 'Perencanaan periode akademik tahun depan (PPLG & TBS).'],
            ['name' => '2026/2027', 'start_date' => '2026-07-13', 'end_date' => '2027-06-19', 'is_active' => true, 'status' => 'ACTIVE', 'notes' => 'Tahun ajaran aktif berjalan untuk Unit SMK Putra & Putri.'],
            ['name' => '2025/2026', 'start_date' => '2025-07-14', 'end_date' => '2026-06-20', 'is_active' => false, 'status' => 'ARCHIVED', 'notes' => 'Periode kelulusan Angkatan 2026.'],
            ['name' => '2024/2025', 'start_date' => '2024-07-15', 'end_date' => '2025-06-21', 'is_active' => false, 'status' => 'ARCHIVED', 'notes' => 'Arsip data kurikulum merdeka gelombang awal.'],
            ['name' => '2023/2024', 'start_date' => '2023-07-17', 'end_date' => '2024-06-22', 'is_active' => false, 'status' => 'ARCHIVED', 'notes' => 'Arsip tahun ajaran 2023/2024.'],
            ['name' => '2022/2023', 'start_date' => '2022-07-18', 'end_date' => '2023-06-24', 'is_active' => false, 'status' => 'ARCHIVED', 'notes' => 'Arsip tahun ajaran 2022/2023.'],
            ['name' => '2021/2022', 'start_date' => '2021-07-12', 'end_date' => '2022-06-18', 'is_active' => false, 'status' => 'ARCHIVED', 'notes' => 'Arsip tahun ajaran 2021/2022.'],
            ['name' => '2020/2021', 'start_date' => '2020-07-13', 'end_date' => '2021-06-19', 'is_active' => false, 'status' => 'ARCHIVED', 'notes' => 'Arsip pembelajaran adaptif pandemi.'],
            ['name' => '2019/2020', 'start_date' => '2019-07-15', 'end_date' => '2020-06-20', 'is_active' => false, 'status' => 'ARCHIVED', 'notes' => 'Arsip tahun ajaran 2019/2020.'],
            ['name' => '2018/2019', 'start_date' => '2018-07-16', 'end_date' => '2019-06-22', 'is_active' => false, 'status' => 'ARCHIVED', 'notes' => 'Arsip tahun ajaran 2018/2019.'],
            ['name' => '2017/2018', 'start_date' => '2017-07-17', 'end_date' => '2018-06-23', 'is_active' => false, 'status' => 'ARCHIVED', 'notes' => 'Arsip tahun ajaran 2017/2018.'],
            ['name' => '2016/2017', 'start_date' => '2016-07-18', 'end_date' => '2017-06-17', 'is_active' => false, 'status' => 'ARCHIVED', 'notes' => 'Arsip tahun ajaran 2016/2017.'],
        ];

        foreach ($records as $item) {
            AcademicYear::query()->updateOrCreate(
                ['name' => $item['name']],
                [
                    'uuid' => (string) Str::uuid(),
                    'start_date' => $item['start_date'],
                    'end_date' => $item['end_date'],
                    'is_active' => $item['is_active'],
                    'status' => $item['status'],
                    'notes' => $item['notes'],
                ],
            );
        }
    }
}
