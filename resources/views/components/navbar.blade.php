<header class="h-16 bg-white border-b border-slate-200/90 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
    <!-- Left Section: Toggle & Breadcrumb -->
    <div class="flex items-center gap-3">
        <!-- Universal Hamburger Menu Button (Collapses/Expands sidebar on desktop, opens drawer on mobile) -->
        <button @click="if (window.innerWidth < 1024) { mobileSidebarOpen = true } else { sidebarCollapsed = !sidebarCollapsed }"
                type="button"
                class="p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Collapse / Expand Sidebar">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
        </button>

        <!-- Breadcrumb -->
        <nav class="flex items-center gap-2 text-xs font-medium text-slate-500">
            <a href="{{ url('/') }}" class="flex items-center gap-1.5 hover:text-slate-800 transition-colors">
                <svg class="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span>Beranda</span>
            </a>
            <svg class="w-3.5 h-3.5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
            <span class="text-slate-800 font-semibold truncate">
                @if(request()->routeIs('akademik.*'))
                    SMK Akademik
                @else
                    Dashboard Utama
                @endif
            </span>
        </nav>
    </div>

    <!-- Right Section: Search & Actions -->
    <div class="flex items-center gap-3">
        <!-- Quick Search Bar (triggers modal or input) -->
        <button @click="searchOpen = true"
                type="button"
                class="hidden md:flex items-center gap-2.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/90 rounded-md text-xs text-slate-400 transition-all duration-150 w-44 lg:w-56 focus:outline-hidden cursor-pointer">
            <svg class="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span class="truncate">Cari santri...</span>
            <span class="ml-auto flex items-center gap-0.5 text-[10px] font-mono text-slate-400 bg-white border border-slate-200 rounded px-1.5 py-0.5 shadow-2xs">
                Ctrl K
            </span>
        </button>

        <!-- Academic Year Badge -->
        <div class="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50/80 border border-emerald-200/90 rounded-md text-emerald-800 text-xs font-medium">
            <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>T.A. 2026/2027 - Sem 1</span>
        </div>

        <!-- Aplikasi Terhubung Dropdown (Smooth) -->
        <div x-data="{ open: false }" class="relative" @click.outside="open = false">
            <button @click="open = !open"
                    type="button"
                    class="flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-700 transition-colors cursor-pointer">
                <svg class="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                <span class="hidden md:inline">Aplikasi Terhubung</span>
                <svg class="w-3.5 h-3.5 text-slate-400 transition-transform duration-200" :class="{ 'rotate-180': open }" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            <!-- Dropdown Menu -->
            <div x-show="open"
                 x-transition:enter="transition cubic-bezier(0.16, 1, 0.3, 1) duration-200"
                 x-transition:enter-start="opacity-0 -translate-y-1 scale-[0.98]"
                 x-transition:enter-end="opacity-100 translate-y-0 scale-100"
                 x-transition:leave="transition ease-in duration-120"
                 x-transition:leave-start="opacity-100 translate-y-0 scale-100"
                 x-transition:leave-end="opacity-0 -translate-y-1 scale-[0.98]"
                 class="absolute right-0 mt-1.5 w-56 bg-white rounded-lg shadow-lg border border-slate-200/90 ring-1 ring-black/5 py-1 z-30"
                 style="display: none;">
                <div class="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Sistem & Ekosistem Terkoneksi
                </div>
                <a href="{{ route('akademik.sesi') }}" class="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-emerald-700">
                    <div class="w-2 h-2 rounded-full bg-emerald-500"></div>
                    <div>
                        <p class="font-medium">SMK Akademik KBM</p>
                        <p class="text-[10px] text-slate-400">Jurnal & Absensi Kelas</p>
                    </div>
                </a>
                <a href="#" class="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-emerald-700">
                    <div class="w-2 h-2 rounded-full bg-blue-500"></div>
                    <div>
                        <p class="font-medium">Terminal Gate Satpam</p>
                        <p class="text-[10px] text-slate-400">RFID & QR Scanner Gerbang</p>
                    </div>
                </a>
                <a href="#" class="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-emerald-700">
                    <div class="w-2 h-2 rounded-full bg-purple-500"></div>
                    <div>
                        <p class="font-medium">Portal PSB Mandiri</p>
                        <p class="text-[10px] text-slate-400">Pendaftaran Online</p>
                    </div>
                </a>
            </div>
        </div>

        <!-- User Profile Dropdown (Smooth) -->
        <div x-data="{ open: false }" class="relative" @click.outside="open = false">
            <button @click="open = !open"
                    type="button"
                    class="flex items-center gap-2.5 p-1 rounded-md hover:bg-slate-100/70 transition-colors focus:outline-hidden cursor-pointer">
                <div class="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-semibold text-xs border border-slate-300/60 overflow-hidden">
                    <svg class="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                </div>
                <div class="hidden xl:block text-left">
                    <p class="text-xs font-semibold text-slate-800 leading-tight">Super Administrator Pesantren</p>
                    <p class="text-[10px] font-semibold text-emerald-600 leading-tight">BSC-001 (SUPERADMIN)</p>
                </div>
                <svg class="w-3.5 h-3.5 text-slate-400 hidden sm:block transition-transform duration-200" :class="{ 'rotate-180': open }" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            <!-- User Menu -->
            <div x-show="open"
                 x-transition:enter="transition cubic-bezier(0.16, 1, 0.3, 1) duration-200"
                 x-transition:enter-start="opacity-0 -translate-y-1 scale-[0.98]"
                 x-transition:enter-end="opacity-100 translate-y-0 scale-100"
                 x-transition:leave="transition ease-in duration-120"
                 x-transition:leave-start="opacity-100 translate-y-0 scale-100"
                 x-transition:leave-end="opacity-0 -translate-y-1 scale-[0.98]"
                 class="absolute right-0 mt-1.5 w-56 bg-white rounded-lg shadow-lg border border-slate-200/90 ring-1 ring-black/5 py-1 z-30"
                 style="display: none;">
                <div class="px-3 py-2 border-b border-slate-100">
                    <p class="text-xs font-semibold text-slate-800">Super Administrator</p>
                    <p class="text-[10px] text-slate-500">admin@almujtama-pro.sch.id</p>
                </div>
                <a href="#" class="flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50">
                    <svg class="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    Profil Akun
                </a>
                <a href="#" class="flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50">
                    <svg class="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Pengaturan Sistem
                </a>
                <div class="border-t border-slate-100 my-1"></div>
                <a href="#" class="flex items-center gap-2 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50">
                    <svg class="w-4 h-4 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Keluar Sistem
                </a>
            </div>
        </div>
    </div>
</header>
