@props([
    'activeTab' => 'sesi',
    'stats',
    'activeYear',
    'campuses'
])

<div class="space-y-4">
    <!-- Top Banner Header -->
    <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <!-- Left: Title & Subtitle -->
        <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-xs border border-emerald-400/30">
                <!-- Academic Graduation / Book Icon -->
                <svg class="w-5 h-5 text-emerald-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
            </div>
            <div>
                <div class="flex items-center gap-2 flex-wrap">
                    <h2 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">SMK Akademik & Kurikulum</h2>
                    <span class="text-[10px] font-mono px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-md font-semibold">
                        Module: Academic 2.0
                    </span>
                </div>
                <p class="text-xs text-slate-500 mt-0.5">
                    Pengelolaan kurikulum, mata pelajaran, pembagian rombel, penetapan guru pengampu, dan matriks jadwal mingguan.
                </p>
            </div>
        </div>

        <!-- Right: Interactive Dropdowns & Quick Actions -->
        <div class="flex flex-wrap items-center gap-2.5" x-data="{ selectedYear: '2026/2027 - Ganjil', selectedCampusLabel: 'Semua Kampus' }">
            <!-- Dropdown 1: Tahun Ajaran & Semester Filter -->
            <x-dropdown align="right" width="w-56">
                <x-slot:trigger>
                    <button type="button"
                            class="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-md text-xs font-medium text-slate-700 transition-colors shadow-2xs cursor-pointer">
                        <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span class="truncate" x-text="'T.A: ' + selectedYear">T.A: 2026/2027 - Ganjil</span>
                        <svg class="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>
                </x-slot:trigger>

                <x-slot:content>
                    <div class="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Pilih Tahun Ajaran
                    </div>
                    <button type="button"
                            @click="selectedYear = '2026/2027 - Ganjil'"
                            class="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-slate-50 transition-colors flex items-center justify-between"
                            :class="selectedYear === '2026/2027 - Ganjil' ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700'">
                        <span>2026/2027 - Ganjil</span>
                        <span class="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold">AKTIF</span>
                    </button>
                    <button type="button"
                            @click="selectedYear = '2025/2026 - Genap'"
                            class="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-slate-50 transition-colors flex items-center justify-between"
                            :class="selectedYear === '2025/2026 - Genap' ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700'">
                        <span>2025/2026 - Genap</span>
                        <span class="text-[10px] text-slate-400">Arsip</span>
                    </button>
                </x-slot:content>
            </x-dropdown>

            <!-- Dropdown 2: Kampus / Unit Filter -->
            <x-dropdown align="right" width="w-52">
                <x-slot:trigger>
                    <button type="button"
                            class="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-md text-xs font-medium text-slate-700 transition-colors shadow-2xs cursor-pointer">
                        <svg class="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        <span class="truncate" x-text="selectedCampusLabel">Semua Kampus</span>
                        <svg class="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>
                </x-slot:trigger>

                <x-slot:content>
                    <div class="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Lokasi Kampus
                    </div>
                    <button type="button"
                            @click="selectedCampusLabel = 'Semua Kampus'"
                            class="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-slate-50 transition-colors"
                            :class="selectedCampusLabel === 'Semua Kampus' ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700'">
                        Semua Kampus (Putra & Putri)
                    </button>
                    <button type="button"
                            @click="selectedCampusLabel = 'SMK Putra'"
                            class="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-slate-50 transition-colors"
                            :class="selectedCampusLabel === 'SMK Putra' ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700'">
                        SMK Kampus Putra
                    </button>
                    <button type="button"
                            @click="selectedCampusLabel = 'SMK Putri'"
                            class="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-slate-50 transition-colors"
                            :class="selectedCampusLabel === 'SMK Putri' ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700'">
                        SMK Kampus Putri
                    </button>
                </x-slot:content>
            </x-dropdown>

            <!-- Primary Action Button -->
            <button type="button"
                    class="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors cursor-pointer">
                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                <span>+ Tambah Jadwal</span>
            </button>
        </div>
    </div>

    <!-- 4 KPI Metrics Grid (Using straight uncurved left border) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Card 1: Total Rombel / Kelas -->
        <x-stat-card title="TOTAL KELAS & ROMBEL"
                     value="{{ $stats['total_classes'] }}"
                     unit="Rombel"
                     subtitle="Tingkat X, XI, XII SMK"
                     color="blue">
            <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
        </x-stat-card>

        <!-- Card 2: Mata Pelajaran Aktif -->
        <x-stat-card title="MATA PELAJARAN"
                     value="{{ $stats['total_subjects'] }}"
                     unit="Mapel"
                     subtitle="Kejuruan & Muatan Umum"
                     color="emerald">
            <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
        </x-stat-card>

        <!-- Card 3: Guru Pengampu -->
        <x-stat-card title="GURU PENGAMPU"
                     value="{{ $stats['active_teachers'] ?? 28 }}"
                     unit="Guru"
                     subtitle="Pendidik Kejuruan & Umum"
                     color="purple">
            <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
        </x-stat-card>

        <!-- Card 4: Jadwal Mingguan -->
        <x-stat-card title="JADWAL MINGGUAN"
                     value="{{ $stats['weekly_schedules'] ?? 72 }}"
                     unit="Jadwal"
                     subtitle="Matriks Jam Belajar KBM"
                     color="orange">
            <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
        </x-stat-card>
    </div>
    </div>
</div>
