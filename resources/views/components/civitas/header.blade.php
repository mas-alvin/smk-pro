@props([
    'stats' => [],
])

<div class="space-y-4">
    <!-- Top Header Title & Actions -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-lg border border-slate-200/90 shadow-2xs">
        <div>
            <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Module: Data Center 1.0 (Identitas & Civitas)
                </span>
                <span class="text-xs text-slate-400">•</span>
                <span class="text-xs font-medium text-slate-500">Single Sign-On & Roster</span>
            </div>
            <h2 class="text-lg font-bold text-slate-800 tracking-tight mt-1 flex items-center gap-2">
                Manajemen Pengguna & Civitas
            </h2>
            <p class="text-xs text-slate-500 mt-0.5">
                Pusat data induk seluruh santri, siswa, dewan asatidz, pendidik SMK, dan staf operasional multi-kampus.
            </p>
        </div>

        <div class="flex items-center gap-2 shrink-0">
            <!-- Sync Status Badge -->
            <div class="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-md bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-800">
                <span class="relative flex h-2 w-2">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span class="font-medium text-[11px]">SSO & RFID Sync Active</span>
            </div>

            <!-- Quick Action Button -->
            <a href="{{ route('admin.dashboard') }}" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer">
                <svg class="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span>Dashboard Utama</span>
            </a>
        </div>
    </div>

    <!-- 4 Civitas KPI Stat Cards (Straight Left Border Accent) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <!-- Stat 1: Total Siswa -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all duration-200 flex overflow-hidden">
            <div class="w-[3px] shrink-0 bg-emerald-500"></div>
            <div class="p-3.5 flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[10px] font-bold tracking-wider uppercase text-slate-400 truncate">TOTAL SISWA AKTIF</span>
                    <span class="p-1.5 rounded-md bg-emerald-50 text-emerald-600 shrink-0">
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                    </span>
                </div>
                <div class="mt-1 flex items-baseline gap-2">
                    <span class="text-xl font-bold text-slate-800">{{ $stats['total_siswa'] ?? 542 }}</span>
                    <span class="text-[11px] font-medium text-emerald-600">Siswa</span>
                </div>
                <p class="text-[11px] text-slate-500 mt-1 truncate">
                    {{ $stats['siswa_putra'] ?? 312 }} Putra • {{ $stats['siswa_putri'] ?? 230 }} Putri
                </p>
            </div>
        </div>

        <!-- Stat 2: RFID Coverage -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all duration-200 flex overflow-hidden">
            <div class="w-[3px] shrink-0 bg-blue-500"></div>
            <div class="p-3.5 flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[10px] font-bold tracking-wider uppercase text-slate-400 truncate">KARTU PINTAR RFID</span>
                    <span class="p-1.5 rounded-md bg-blue-50 text-blue-600 shrink-0">
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                        </svg>
                    </span>
                </div>
                <div class="mt-1 flex items-baseline gap-2">
                    <span class="text-xl font-bold text-slate-800">{{ $stats['rfid_terdaftar'] ?? 538 }}</span>
                    <span class="text-[11px] font-medium text-blue-600">{{ $stats['rfid_coverage'] ?? '99.2%' }} Coverage</span>
                </div>
                <p class="text-[11px] text-slate-500 mt-1 truncate">
                    Mifare Classic & Terminal Gate Sync
                </p>
            </div>
        </div>

        <!-- Stat 3: Total Guru & Pendidik -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all duration-200 flex overflow-hidden">
            <div class="w-[3px] shrink-0 bg-purple-500"></div>
            <div class="p-3.5 flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[10px] font-bold tracking-wider uppercase text-slate-400 truncate">GURU & ASATIDZ</span>
                    <span class="p-1.5 rounded-md bg-purple-50 text-purple-600 shrink-0">
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                        </svg>
                    </span>
                </div>
                <div class="mt-1 flex items-baseline gap-2">
                    <span class="text-xl font-bold text-slate-800">{{ $stats['total_guru'] ?? 48 }}</span>
                    <span class="text-[11px] font-medium text-purple-600">Pendidik</span>
                </div>
                <p class="text-[11px] text-slate-500 mt-1 truncate">
                    {{ $stats['guru_lintas_kampus'] ?? 6 }} Penugasan Lintas Kampus
                </p>
            </div>
        </div>

        <!-- Stat 4: Staf & Pengurus -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all duration-200 flex overflow-hidden">
            <div class="w-[3px] shrink-0 bg-amber-500"></div>
            <div class="p-3.5 flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[10px] font-bold tracking-wider uppercase text-slate-400 truncate">STAF OPERASIONAL</span>
                    <span class="p-1.5 rounded-md bg-amber-50 text-amber-600 shrink-0">
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                        </svg>
                    </span>
                </div>
                <div class="mt-1 flex items-baseline gap-2">
                    <span class="text-xl font-bold text-slate-800">{{ $stats['total_staf'] ?? 28 }}</span>
                    <span class="text-[11px] font-medium text-amber-600">Pegawai</span>
                </div>
                <p class="text-[11px] text-slate-500 mt-1 truncate">
                    Tata Usaha, IT, Gerbang & Asrama
                </p>
            </div>
        </div>
    </div>
</div>
