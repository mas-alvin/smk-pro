<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="h-full bg-slate-50">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title>{{ $title ?? 'Data Center - E-Al-Mujtama\' Pro' }}</title>

    <!-- Favicon -->
    <link rel="icon" type="image/png" href="{{ asset('images/logo-pesantren.png') }}">
    <link rel="shortcut icon" href="{{ asset('favicon.ico') }}">

    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600,700" rel="stylesheet" />

    <!-- Scripts & Styles -->
    <script>
        // Synchronously check sidebar collapsed state before paint to prevent FOUC
        if (localStorage.getItem('sidebar_collapsed') === 'true') {
            document.documentElement.classList.add('sidebar-is-collapsed');
        }
    </script>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="h-full font-sans antialiased text-slate-800 bg-[#f8fafc]" x-data="dashboard">
    <div class="min-h-full flex flex-row">
        <!-- Desktop Sidebar (Collapsible with static w-64 default) -->
        <div :class="sidebarCollapsed ? 'w-20' : 'w-64'" class="desktop-sidebar-container w-64 hidden lg:block shrink-0 sticky top-0 h-screen z-30 transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]">
            <x-sidebar />
        </div>

        <!-- Mobile Sidebar Drawer (Off-canvas) -->
        <div x-show="mobileSidebarOpen"
             class="fixed inset-0 z-50 lg:hidden flex"
             role="dialog"
             aria-modal="true"
             style="display: none;">
            <!-- Backdrop -->
            <div x-show="mobileSidebarOpen"
                 x-transition:enter="transition-opacity ease-linear duration-200"
                 x-transition:enter-start="opacity-0"
                 x-transition:enter-end="opacity-100"
                 x-transition:leave="transition-opacity ease-linear duration-200"
                 x-transition:leave-start="opacity-100"
                 x-transition:leave-end="opacity-0"
                 @click="mobileSidebarOpen = false"
                 class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"></div>

            <!-- Drawer Content -->
            <div x-show="mobileSidebarOpen"
                 x-transition:enter="transition ease-in-out duration-300 transform"
                 x-transition:enter-start="-translate-x-full"
                 x-transition:enter-end="translate-x-0"
                 x-transition:leave="transition ease-in-out duration-300 transform"
                 x-transition:leave-start="translate-x-0"
                 x-transition:leave-end="-translate-x-full"
                 class="relative mr-16 flex w-full max-w-xs flex-1">
                <x-sidebar />
            </div>
        </div>

        <!-- Main Wrapper -->
        <div class="flex-1 flex flex-col min-w-0 min-h-screen">
            <!-- Navbar -->
            <x-navbar />

            <!-- Main Content Area -->
            <main class="flex-1 p-4 lg:p-6 overflow-y-auto">
                {{ $slot }}
            </main>
        </div>
    </div>

    <!-- Quick Search / Command Palette Modal (Ctrl + K) -->
    <div x-show="searchOpen"
         class="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex items-start justify-center"
         role="dialog"
         aria-modal="true"
         style="display: none;">
        <!-- Backdrop -->
        <div x-show="searchOpen"
             x-transition:enter="ease-out duration-200"
             x-transition:enter-start="opacity-0"
             x-transition:enter-end="opacity-100"
             x-transition:leave="ease-in duration-150"
             x-transition:leave-start="opacity-100"
             x-transition:leave-end="opacity-0"
             @click="searchOpen = false"
             class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"></div>

        <!-- Dialog Card -->
        <div x-show="searchOpen"
             x-transition:enter="ease-out duration-200"
             x-transition:enter-start="opacity-0 scale-95"
             x-transition:enter-end="opacity-100 scale-100"
             x-transition:leave="ease-in duration-150"
             x-transition:leave-start="opacity-100 scale-100"
             x-transition:leave-end="opacity-0 scale-95"
             class="relative z-10 w-full max-w-xl transform overflow-hidden rounded-xl bg-white shadow-2xl border border-slate-200/90 transition-all divide-y divide-slate-100">
            <!-- Search Input Header -->
            <div class="relative flex items-center px-4 bg-white">
                <svg class="w-5 h-5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input id="search-input-modal"
                       type="text"
                       x-model="searchQuery"
                       class="h-13 w-full border-0 bg-transparent pl-3 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-hidden"
                       placeholder="Cari santri, NIS, jadwal, atau sesi KBM..." />
                <button @click="searchOpen = false" class="text-xs text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-md border border-slate-200 font-mono transition-colors cursor-pointer">
                    ESC
                </button>
            </div>

            <!-- Search Quick Suggestions -->
            <div class="max-h-80 overflow-y-auto p-2 text-xs bg-white">
                <p class="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Aksi Cepat & Rekomendasi</p>
                <a href="{{ route('akademik.jadwal') }}" @click="searchOpen = false" class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 text-slate-700 transition-colors">
                    <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm border border-emerald-100 shrink-0">
                        📅
                    </div>
                    <div>
                        <p class="font-semibold text-slate-800 text-xs">Jadwal Mingguan KBM</p>
                        <p class="text-[11px] text-slate-500">Pola jadwal pelajaran per hari & kelas</p>
                    </div>
                </a>
                <a href="{{ route('akademik.rombel') }}" @click="searchOpen = false" class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 text-slate-700 transition-colors">
                    <div class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-sm border border-blue-100 shrink-0">
                        🎓
                    </div>
                    <div>
                        <p class="font-semibold text-slate-800 text-xs">Kelas & Rombongan Belajar</p>
                        <p class="text-[11px] text-slate-500">Manajemen rombel siswa & wali kelas</p>
                    </div>
                </a>
                <a href="{{ route('admin.dashboard') }}" @click="searchOpen = false" class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 text-slate-700 transition-colors">
                    <div class="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center text-sm border border-purple-100 shrink-0">
                        📊
                    </div>
                    <div>
                        <p class="font-semibold text-slate-800 text-xs">Dashboard Pesantren Utama</p>
                        <p class="text-[11px] text-slate-500">Monitoring gerbang & penerimaan santri</p>
                    </div>
                </a>
            </div>

            <!-- Footer Hints -->
            <div class="px-4 py-2.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span class="flex items-center gap-1.5">
                    <span class="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[10px] text-slate-600 shadow-2xs">↵</span>
                    untuk navigasi cepat
                </span>
                <span class="flex items-center gap-1.5">
                    <span class="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[10px] text-slate-600 shadow-2xs">ESC</span>
                    tutup
                </span>
            </div>
        </div>
    </div>
</body>
</html>
