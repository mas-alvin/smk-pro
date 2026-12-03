<?php

namespace Database\Seeders;

use App\Models\Major;
use App\Models\Subject;
use Illuminate\Database\Seeder;

class SubjectSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $pplgId = Major::query()->where('code', 'PPLG')->value('id');
        $tbsId = Major::query()->where('code', 'TBS')->value('id');

        $records = [
            ['subject_code' => 'PPLG-301', 'subject_name' => 'Pemrograman Web & Perangkat Bergerak', 'major_id' => $pplgId, 'subject_type' => 'Kejuruan Produktif', 'weekly_hours' => 6, 'lead_teacher_name' => 'Ahmad Fauzi, S.Kom., M.T.', 'status' => 'ACTIVE', 'description' => 'Pengembangan aplikasi Laravel, React, dan Flutter multi-platform.'],
            ['subject_code' => 'PPLG-202', 'subject_name' => 'Basis Data, API & Pemodelan Gim', 'major_id' => $pplgId, 'subject_type' => 'Kejuruan Produktif', 'weekly_hours' => 4, 'lead_teacher_name' => 'Siti Aminah, M.Kom.', 'status' => 'ACTIVE', 'description' => 'Perancangan relasional PostgreSQL, REST API, dan arsitektur gim 2D.'],
            ['subject_code' => 'PPLG-104', 'subject_name' => 'Dasar Pemrograman & Logika Gim', 'major_id' => $pplgId, 'subject_type' => 'Kejuruan Produktif', 'weekly_hours' => 6, 'lead_teacher_name' => 'Budi Santoso, S.T.', 'status' => 'ACTIVE', 'description' => 'Algoritma dasar, struktur data, dan logika pemrograman terstruktur.'],
            ['subject_code' => 'TBS-103', 'subject_name' => 'Desain Busana, Pola Digital & Garmen', 'major_id' => $tbsId, 'subject_type' => 'Kejuruan Produktif', 'weekly_hours' => 6, 'lead_teacher_name' => 'Dewi Sartika, S.Sn.', 'status' => 'ACTIVE', 'description' => 'Pembuatan pola digital CAD dan teknik jahit busana muslimah.'],
            ['subject_code' => 'TBS-205', 'subject_name' => 'Teknologi Menjahit & Produksi Butik', 'major_id' => $tbsId, 'subject_type' => 'Kejuruan Produktif', 'weekly_hours' => 5, 'lead_teacher_name' => 'Fatimah Zahra, M.Pd.', 'status' => 'ACTIVE', 'description' => 'Operasional mesin jahit industri, finishing, dan kontrol kualitas garmen.'],
            ['subject_code' => 'PKK-301', 'subject_name' => 'Proyek Kreatif & Kewirausahaan', 'major_id' => null, 'subject_type' => 'Kejuruan', 'weekly_hours' => 5, 'lead_teacher_name' => 'Hendra Wijaya, S.Pd.', 'status' => 'ACTIVE', 'description' => 'Produksi karya nyata dan simulasi bisnis unit produksi SMK.'],
            ['subject_code' => 'UMUM-01', 'subject_name' => 'Bahasa Indonesia & Literasi Teknis', 'major_id' => null, 'subject_type' => 'Muatan Nasional', 'weekly_hours' => 3, 'lead_teacher_name' => 'Sri Wahyuni, S.Pd.', 'status' => 'ACTIVE', 'description' => 'Penulisan dokumen teknis, laporan PKL, dan komunikasi formal.'],
            ['subject_code' => 'UMUM-02', 'subject_name' => 'Matematika Terapan & Logika Komputasi', 'major_id' => null, 'subject_type' => 'Muatan Nasional', 'weekly_hours' => 4, 'lead_teacher_name' => 'Agus Priyono, M.Si.', 'status' => 'ACTIVE', 'description' => 'Logika matematika, matriks, statistika, dan geometri terapan kejuruan.'],
            ['subject_code' => 'PAI-SMK', 'subject_name' => 'Pendidikan Agama Islam & Budi Pekerti', 'major_id' => null, 'subject_type' => 'Muatan Nasional', 'weekly_hours' => 3, 'lead_teacher_name' => 'Drs. H. Moh. Hasan Basri, M.Pd.I.', 'status' => 'ACTIVE', 'description' => 'Pembinaan akhlak, fikih muamalah, dan integrasi karakter santri SMK.'],
            ['subject_code' => 'ENG-SMK', 'subject_name' => 'Bahasa Inggris Kejuruan & Teknis', 'major_id' => null, 'subject_type' => 'Muatan Nasional', 'weekly_hours' => 3, 'lead_teacher_name' => 'Siti Nurhaliza, S.Pd.', 'status' => 'ACTIVE', 'description' => 'Komunikasi profesional di industri IT dan fashion global.'],
        ];

        foreach ($records as $item) {
            Subject::query()->updateOrCreate(
                ['subject_code' => $item['subject_code']],
                $item,
            );
        }
    }
}
