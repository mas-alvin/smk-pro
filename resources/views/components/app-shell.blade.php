@props([
    'title' => null,
    'systemIssue' => null,
    'breadcrumb' => [],
])

@php
    $institutionName = config('institution.name', "E-Al-Mujtama'");
    $pageTitle = $title ? "{$title} — {$institutionName}" : $institutionName;
    $studentDirRoute = route('civitas.siswa.index');
    $studentDirLabel = config('institution.terms.student_directory', 'Direktori Siswa');
@endphp

<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="h-full bg-slate-50">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title>{{ $pageTitle }}</title>

    <link rel="icon" type="image/png" href="{{ asset('images/logo-pesantren.png') }}">
    <link rel="shortcut icon" href="{{ asset('favicon.ico') }}">

    <script>
        (function () {
            const saved = localStorage.getItem('sidebar_collapsed');
            const isTablet = window.innerWidth >= 1024 && window.innerWidth < 1280;
            if (saved === 'true' || (saved === null && isTablet)) {
                document.documentElement.classList.add('sidebar-is-collapsed');
            }
        })();
    </script>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="h-full font-sans antialiased text-slate-800 bg-slate-50" x-data="dashboard">
    <div class="min-h-full flex flex-row">
        <!-- Desktop & Tablet Sidebar (240px expanded, 64px compact) -->
        <div :class="sidebarCollapsed ? 'w-16' : 'w-[240px]'"
             class="desktop-sidebar-container w-[240px] hidden lg:block shrink-0 sticky top-0 h-screen z-30 transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]">
            <x-sidebar />
        </div>

        <!-- Mobile Off-Canvas Sidebar Drawer (< 1024px) -->
        <div x-show="mobileSidebarOpen"
             class="fixed inset-0 z-50 lg:hidden flex"
             role="dialog"
             aria-modal="true"
             style="display: none;">
            <div x-show="mobileSidebarOpen"
                 x-transition:enter="transition-opacity ease-linear duration-200"
                 x-transition:enter-start="opacity-0"
                 x-transition:enter-end="opacity-100"
                 x-transition:leave="transition-opacity ease-linear duration-200"
                 x-transition:leave-start="opacity-100"
                 x-transition:leave-end="opacity-0"
                 @click="mobileSidebarOpen = false"
                 class="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"></div>

            <div x-show="mobileSidebarOpen"
                 x-transition:enter="transition ease-in-out duration-300 transform"
                 x-transition:enter-start="-translate-x-full"
                 x-transition:enter-end="translate-x-0"
                 x-transition:leave="transition ease-in-out duration-300 transform"
                 x-transition:leave-start="translate-x-0"
                 x-transition:leave-end="-translate-x-full"
                 class="relative mr-16 flex w-[240px] flex-1 max-w-[240px]">
                <x-sidebar :mobile="true" />
            </div>
        </div>

        <!-- Main Application Column -->
        <div class="flex-1 flex flex-col min-w-0 min-h-screen">
            <x-top-bar :systemIssue="$systemIssue" :breadcrumb="$breadcrumb" />

            <!-- Main Content Area (Max 1440px, centered, 24px desktop / 16px tablet & mobile padding) -->
            <main class="flex-1">
                <div class="max-w-[1440px] mx-auto w-full px-4 xl:px-6 py-6 space-y-6">
                    {{ $slot }}
                </div>
            </main>

            <x-footer />
        </div>
    </div>

    <!-- Global Command Palette Modal (Ctrl + K) -->
    <div x-show="searchOpen"
         class="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex items-start justify-center"
         role="dialog"
         aria-modal="true"
         style="display: none;">
        <div x-show="searchOpen"
             x-transition:enter="ease-out duration-200"
             x-transition:enter-start="opacity-0"
             x-transition:enter-end="opacity-100"
             x-transition:leave="ease-in duration-150"
             x-transition:leave-start="opacity-100"
             x-transition:leave-end="opacity-0"
             @click="searchOpen = false"
             class="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"></div>

        <div x-show="searchOpen"
             x-transition:enter="ease-out duration-200"
             x-transition:enter-start="opacity-0 scale-95"
             x-transition:enter-end="opacity-100 scale-100"
             x-transition:leave="ease-in duration-150"
             x-transition:leave-start="opacity-100 scale-100"
             x-transition:leave-end="opacity-0 scale-95"
             class="relative z-10 w-full max-w-xl transform overflow-hidden rounded-xl bg-white shadow-2xl border border-slate-200/90 transition-all divide-y divide-slate-100">
            <div class="relative flex items-center px-4 bg-white">
                <svg class="w-5 h-5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input id="search-input-modal"
                       type="text"
                       x-model="searchQuery"
                       class="h-13 w-full border-0 bg-transparent pl-3 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-hidden"
                       placeholder="Cari {{ strtolower(config('institution.terms.student', 'Siswa')) }}, jadwal, atau halaman..." />
                <button @click="searchOpen = false" type="button" class="text-xs text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-md border border-slate-200 font-mono transition-colors cursor-pointer">
                    ESC
                </button>
            </div>

            <div class="max-h-80 overflow-y-auto p-2 text-xs bg-white">
                <p class="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Navigasi Cepat</p>
                <a href="{{ $studentDirRoute }}" @click="searchOpen = false" class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 text-slate-700 transition-colors">
                    <span class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shrink-0">
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                    </span>
                    <div>
                        <p class="font-semibold text-slate-800 text-xs">{{ $studentDirLabel }}</p>
                        <p class="text-[11px] text-slate-500">Daftar induk dan profil lengkap</p>
                    </div>
                </a>
                <a href="{{ route('akademik.jadwal') }}" @click="searchOpen = false" class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 text-slate-700 transition-colors">
                    <span class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shrink-0">
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </span>
                    <div>
                        <p class="font-semibold text-slate-800 text-xs">Jadwal Pelajaran</p>
                        <p class="text-[11px] text-slate-500">Matriks jadwal mingguan per kelas</p>
                    </div>
                </a>
                <a href="{{ route('presensi.index') }}" @click="searchOpen = false" class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 text-slate-700 transition-colors">
                    <span class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shrink-0">
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                    </span>
                    <div>
                        <p class="font-semibold text-slate-800 text-xs">Monitoring Presensi</p>
                        <p class="text-[11px] text-slate-500">Log tap gerbang dan rekap kehadiran</p>
                    </div>
                </a>
                <a href="{{ route('pengaturan.rbac') }}" @click="searchOpen = false" class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 text-slate-700 transition-colors">
                    <span class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shrink-0">
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                    </span>
                    <div>
                        <p class="font-semibold text-slate-800 text-xs">Role &amp; Hak Akses</p>
                        <p class="text-[11px] text-slate-500">Pengaturan RBAC, permission modul, dan multi-role SSO</p>
                    </div>
                </a>
            </div>

            <div class="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>Tekan <kbd class="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[10px]">Ctrl K</kbd> kapan saja</span>
                <span><kbd class="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[10px]">ESC</kbd> tutup</span>
            </div>
        </div>
    </div>
</body>
</html>
