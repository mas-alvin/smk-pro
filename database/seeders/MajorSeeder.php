<?php

namespace Database\Seeders;

use App\Models\Major;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class MajorSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $records = [
            [
                'code' => 'PPLG',
                'name' => 'Pengembangan Perangkat Lunak dan Gim',
                'field' => 'Teknologi Informasi & Rekayasa Perangkat Lunak',
                'campus_scope' => 'Putra & Putri',
                'head_name' => 'Ahmad Fauzi, S.Kom., M.T.',
                'accreditation' => 'A (Unggul)',
                'spmb_quota' => 120,
                'status' => 'ACTIVE',
                'description' => 'Konsentrasi keahlian rekayasa perangkat lunak web, aplikasi mobile Flutter, basis data, dan pengembangan gim edukasi.',
            ],
            [
                'code' => 'TBS',
                'name' => 'Tata Busana',
                'field' => 'Seni, Desain Mode & Industri Garmen',
                'campus_scope' => 'Putri',
                'head_name' => 'Dewi Sartika, S.Sn.',
                'accreditation' => 'A (Unggul)',
                'spmb_quota' => 90,
                'status' => 'ACTIVE',
                'description' => 'Konsentrasi keahlian desain busana muslimah modern, pembuatan pola digital, teknik jahit industri, dan manajemen butik.',
            ],
            [
                'code' => 'TJKT',
                'name' => 'Teknik Jaringan Komputer dan Telekomunikasi',
                'field' => 'Teknologi Informasi & Rekayasa Perangkat Lunak',
                'campus_scope' => 'Putra',
                'head_name' => 'Budi Santoso, S.T.',
                'accreditation' => 'A (Unggul)',
                'spmb_quota' => 72,
                'status' => 'INACTIVE',
                'description' => 'Rencana pembukaan program keahlian infrastruktur jaringan fiber optik dan administrasi server sekolah.',
            ],
            [
                'code' => 'DKV',
                'name' => 'Desain Komunikasi Visual',
                'field' => 'Seni, Desain Mode & Industri Kreatif',
                'campus_scope' => 'Putra & Putri',
                'head_name' => 'Siti Aminah, M.Kom.',
                'accreditation' => 'B (Baik)',
                'spmb_quota' => 64,
                'status' => 'INACTIVE',
                'description' => 'Program rintisan multimedia dakwah, fotografi produk, videografi, dan desain antarmuka digital.',
            ],
            [
                'code' => 'BD',
                'name' => 'Bisnis Digital',
                'field' => 'Bisnis, Pemasaran & Kewirausahaan',
                'campus_scope' => 'Putri',
                'head_name' => 'Rina Kurniawati, S.Pd.',
                'accreditation' => 'B (Baik)',
                'spmb_quota' => 60,
                'status' => 'INACTIVE',
                'description' => 'Kurikulum rintisan e-commerce pesantren, digital marketing, dan manajemen toko daring.',
            ],
            [
                'code' => 'MPLB',
                'name' => 'Manajemen Perkantoran dan Layanan Bisnis',
                'field' => 'Bisnis, Pemasaran & Kewirausahaan',
                'campus_scope' => 'Putri',
                'head_name' => 'Fatimah Zahra, M.Pd.',
                'accreditation' => 'B (Baik)',
                'spmb_quota' => 60,
                'status' => 'INACTIVE',
                'description' => 'Persiapan unit keahlian administrasi perkantoran digital dan kearsipan modern.',
            ],
            [
                'code' => 'AKL',
                'name' => 'Akuntansi dan Keuangan Lembaga',
                'field' => 'Bisnis, Pemasaran & Kewirausahaan',
                'campus_scope' => 'Putri',
                'head_name' => 'Nur Lailatul, S.Pd.',
                'accreditation' => 'A (Unggul)',
                'spmb_quota' => 72,
                'status' => 'INACTIVE',
                'description' => 'Persiapan kompetensi akuntansi syariah dan pengelolaan keuangan lembaga pendidikan.',
            ],
        ];

        foreach ($records as $item) {
            Major::query()->updateOrCreate(
                ['code' => $item['code']],
                [
                    'uuid' => (string) Str::uuid(),
                    'name' => $item['name'],
                    'field' => $item['field'],
                    'campus_scope' => $item['campus_scope'],
                    'head_name' => $item['head_name'],
                    'accreditation' => $item['accreditation'],
                    'spmb_quota' => $item['spmb_quota'],
                    'status' => $item['status'],
                    'description' => $item['description'],
                ],
            );
        }
    }
}
