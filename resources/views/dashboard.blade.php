@php
    $terms = config('institution.terms');
    $studentSingular = $terms['student'];
    $dormBoarder = $terms['dorm_boarder'];
    $dormDay = $terms['dorm_day'];
@endphp

<x-app-shell
    title="Dashboard"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Dashboard'],
    ]"
>
    <x-page-header
        variant="hub"
        title="Dashboard"
        description="Ringkasan data {{ strtolower($studentSingular) }}, kependidikan, kehadiran gerbang, dan aktivitas harian lembaga."
        :primaryAction="['label' => 'Kelola ' . $studentSingular, 'href' => route('civitas.siswa.index')]"
        :secondaryActions="[
            ['label' => 'Monitoring Presensi', 'href' => route('presensi.index')],
            ['label' => 'Jadwal Pelajaran', 'href' => route('akademik.jadwal')],
        ]"
    />

    <!-- Metric Stat Cards Grid (gap-4 = 16px) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <x-stat-card title="TOTAL {{ strtoupper($studentSingular) }} AKTIF"
                     value="108"
                     unit="{{ $studentSingular }}"
                     subtitle="86 {{ $dormBoarder }} • 22 {{ $dormDay }}"
                     color="blue">
            <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
        </x-stat-card>

        <x-stat-card title="KEHADIRAN HARI INI"
                     value="96.8%"
                     unit=""
                     subtitle="Tap RFID Gerbang Putra & Putri"
                     color="emerald">
            <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
        </x-stat-card>

        <x-stat-card title="KAMAR {{ strtoupper($terms['dorm_section']) }}"
                     value="10"
                     unit="Kamar"
                     subtitle="Kapasitas Kampus Putra & Putri"
                     color="purple">
            <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
        </x-stat-card>

        <x-stat-card title="{{ strtoupper($terms['permit_menu']) }}"
                     value="2"
                     unit="Pengajuan"
                     subtitle="Terhubung ke Gerbang Gate"
                     color="orange">
            <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
        </x-stat-card>
    </div>

    <!-- Charts Row (gap-6 = 24px) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-8">
            <x-charts.bar-chart />
        </div>
        <div class="lg:col-span-4">
            <x-charts.donut-chart />
        </div>
    </div>

    <!-- Bottom Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <x-recent-santri />
        <x-m2m-status />
    </div>
</x-app-shell>
