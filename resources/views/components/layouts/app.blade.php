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
        <div :class="sidebarCollapsed ? 'w-20' : 'w-64'" class="w-64 hidden lg:block shrink-0 sticky top-0 h-screen z-30 transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)]">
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
         class="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20"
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
             class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>

        <!-- Dialog Card -->
        <div x-show="searchOpen"
             x-transition:enter="ease-out duration-200"
             x-transition:enter-start="opacity-0 scale-95"
             x-transition:enter-end="opacity-100 scale-100"
             x-transition:leave="ease-in duration-150"
             x-transition:leave-start="opacity-100 scale-100"
             x-transition:leave-end="opacity-0 scale-95"
             class="mx-auto max-w-xl transform divide-y divide-slate-100 overflow-hidden rounded-lg bg-white shadow-2xl ring-1 ring-black/5 transition-all">
            <div class="relative flex items-center px-4">
                <svg class="w-5 h-5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input id="search-input-modal"
                       type="text"
                       x-model="searchQuery"
                       class="h-12 w-full border-0 bg-transparent pl-3 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-hidden"
                       placeholder="Cari santri, NIS, jadwal, atau sesi KBM..." />
                <button @click="searchOpen = false" class="text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 font-mono">
                    ESC
                </button>
            </div>

            <!-- Search Quick Suggestions -->
            <div class="max-h-72 overflow-y-auto p-2 text-xs">
                <p class="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Aksi Cepat & Rekomendasi</p>
                <a href="{{ route('akademik.sesi') }}" class="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 text-slate-700">
                    <div class="w-6 h-6 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs">
                        🎓
                    </div>
                    <div>
                        <p class="font-medium">Sesi KBM Hari Ini</p>
                        <p class="text-[11px] text-slate-400">Verifikasi absensi kelas & jurnal mengajar</p>
                    </div>
                </a>
                <a href="{{ route('akademik.jadwal') }}" class="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 text-slate-700">
                    <div class="w-6 h-6 rounded bg-blue-50 text-blue-600 flex items-center justify-center text-xs">
                        📅
                    </div>
                    <div>
                        <p class="font-medium">Jadwal Mingguan KBM</p>
                        <p class="text-[11px] text-slate-400">Pola jadwal pelajaran per hari & kelas</p>
                    </div>
                </a>
                <a href="{{ route('admin.dashboard') }}" class="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 text-slate-700">
                    <div class="w-6 h-6 rounded bg-purple-50 text-purple-600 flex items-center justify-center text-xs">
                        📊
                    </div>
                    <div>
                        <p class="font-medium">Dashboard Pesantren Utama</p>
                        <p class="text-[11px] text-slate-400">Monitoring gerbang & penerimaan santri</p>
                    </div>
                </a>
            </div>
        </div>
    </div>
</body>
</html>
