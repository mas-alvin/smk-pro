<?php

$type = env('INSTITUTION_TYPE', 'smk');

$terminologies = [
    'smk' => [
        'student' => 'Siswa',
        'student_plural' => 'Siswa',
        'student_group' => 'Manajemen Siswa',
        'student_directory' => 'Direktori Siswa',
        'dorm_boarder' => 'Tinggal di Asrama',
        'dorm_day' => 'Reguler (Non-Asrama)',
        'dorm_section' => 'Asrama',
        'permit_menu' => 'E-Perizinan',
        'discipline_menu' => 'Pelanggaran & Disiplin',
        'teacher_label' => 'Guru',
    ],
    'pesantren' => [
        'student' => 'Santri',
        'student_plural' => 'Santri',
        'student_group' => 'Manajemen Santri',
        'student_directory' => 'Direktori Santri',
        'dorm_boarder' => 'Mukim (Asrama)',
        'dorm_day' => 'Non-Mukim',
        'dorm_section' => 'Asrama',
        'permit_menu' => 'E-Perizinan',
        'discipline_menu' => 'Pelanggaran & Disiplin',
        'teacher_label' => 'Asatidz',
    ],
];

return [
    'name' => env('INSTITUTION_NAME', 'e-SMK MT Pro'),
    'subtitle' => env('INSTITUTION_SUBTITLE', $type === 'smk' ? 'Sistem Informasi Akademik' : 'Sistem Informasi Pesantren'),
    'type' => $type,
    'copyright' => 'Hak Cipta © 2026 E-SMK AMT | All rights reserved. | Built by Pesantren Dev',
    'academic_context' => env('ACADEMIC_CONTEXT', 'T.A. 2026/2027 • Semester Ganjil'),
    'terms' => $terminologies[$type] ?? $terminologies['smk'],
];
