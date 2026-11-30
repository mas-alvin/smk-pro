<aside class="w-full bg-white border-r border-slate-200/90 flex flex-col h-screen shrink-0 overflow-hidden select-none">
    <!-- Brand / Header with Logo Lembaga -->
    <div class="h-16 flex items-center border-b border-slate-100 shrink-0"
         :class="sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-4'">
        <a href="{{ url('/') }}" class="flex items-center group overflow-hidden"
           :class="sidebarCollapsed ? 'justify-center w-full' : 'gap-3'">
            <!-- Logo Lembaga Al-Mujtama' -->
            <img src="{{ asset('images/logo-almujtama.png') }}"
                 alt="Logo Lembaga Al-Mujtama'"
                 class="w-9 h-9 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105" />

            <!-- Brand Texts (Smooth slide and fade) -->
            <div class="overflow-hidden whitespace-nowrap"
                 :class="sidebarCollapsed ? 'hidden' : 'block'">
                <h1 class="font-bold text-slate-900 text-sm tracking-tight truncate flex items-center gap-1 group-hover:text-emerald-700 transition-colors">
                    E-Al-Mujtama' <span class="text-emerald-600 font-semibold text-xs">Pro</span>
                </h1>
                <p class="text-[9px] font-semibold tracking-wider text-emerald-700/80 uppercase truncate">
                    Sistem Akademik Pusat
                </p>
            </div>
        </a>

        <!-- Mobile close button -->
        <button @click="mobileSidebarOpen = false" class="ml-auto lg:hidden text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>
    </div>

    <!-- Navigation Items -->
    <div class="flex-1 overflow-y-auto space-y-1 text-xs"
         :class="sidebarCollapsed ? 'px-2 py-3' : 'px-2.5 py-2'">
        <!-- Section 1: NAVIGASI UTAMA -->
        <div class="px-2 pt-3 pb-1" :class="sidebarCollapsed ? 'hidden' : 'block'">
            <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">NAVIGASI UTAMA</p>
        </div>
        <x-nav-item href="{{ route('admin.dashboard') }}" :active="request()->routeIs('admin.dashboard') || request()->is('/')" title="Dashboard Utama">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
            </x-slot:icon>
            Dashboard Utama
        </x-nav-item>

        <!-- Section 2: AKADEMIK & PEMBELAJARAN (Interactive Dropdown Group) -->
        <div class="px-2 pt-3 pb-1" :class="sidebarCollapsed ? 'hidden' : 'block'">
            <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">AKADEMIK & PEMBELAJARAN</p>
        </div>
        <x-nav-group title="SMK Akademik" :active="request()->routeIs('akademik.*')" :open="request()->routeIs('akademik.*')">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="{{ route('akademik.sesi') }}" :active="request()->routeIs('akademik.sesi') || request()->routeIs('akademik.index')">
                Sesi KBM & Jurnal
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('akademik.jadwal') }}" :active="request()->routeIs('akademik.jadwal')">
                Jadwal Mingguan
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('akademik.rombel') }}" :active="request()->routeIs('akademik.rombel')">
                Kelas & Rombel
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('akademik.mapel') }}" :active="request()->routeIs('akademik.mapel')">
                Mata Pelajaran
            </x-nav-sub-item>
        </x-nav-group>

        <x-nav-item href="{{ route('akademik.kalender') }}" :active="request()->routeIs('akademik.kalender')" title="Kalender Global">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            </x-slot:icon>
            Kalender Global
        </x-nav-item>

        <!-- Section 3: MANAJEMEN PENGGUNA & CIVITAS -->
        <div class="px-2 pt-3 pb-1" :class="sidebarCollapsed ? 'hidden' : 'block'">
            <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">MANAJEMEN PENGGUNA & CIVITAS</p>
        </div>

        <!-- 1. Manajemen Siswa -->
        <x-nav-group title="Manajemen Siswa" :active="request()->routeIs('civitas.siswa.*')" :open="request()->routeIs('civitas.siswa.*')">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="{{ route('civitas.siswa.index') }}" :active="request()->routeIs('civitas.siswa.index')">
                Daftar Siswa Aktif
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('civitas.siswa.rfid') }}" :active="request()->routeIs('civitas.siswa.rfid')">
                Kartu RFID Siswa
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('civitas.siswa.mutasi') }}" :active="request()->routeIs('civitas.siswa.mutasi')">
                Mutasi & Alumni
            </x-nav-sub-item>
        </x-nav-group>

        <!-- 2. Guru & Asatidz -->
        <x-nav-group title="Guru & Asatidz" :active="request()->routeIs('civitas.guru.*')" :open="request()->routeIs('civitas.guru.*')">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="{{ route('civitas.guru.index') }}" :active="request()->routeIs('civitas.guru.index')">
                Data Induk Pendidik
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('civitas.guru.penugasan') }}" :active="request()->routeIs('civitas.guru.penugasan')">
                Penugasan Kampus
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('civitas.guru.wali-bk') }}" :active="request()->routeIs('civitas.guru.wali-bk')">
                Wali Kelas & BK
            </x-nav-sub-item>
        </x-nav-group>

        <!-- 3. Pengurus & Staf -->
        <x-nav-item href="{{ route('civitas.staf.index') }}" :active="request()->routeIs('civitas.staf.*')" title="Pengurus & Staf">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                </svg>
            </x-slot:icon>
            Pengurus & Staf
        </x-nav-item>

        <!-- Section 4: KESISWAAN & KEPONDOKAN -->
        <div class="px-2 pt-3 pb-1" :class="sidebarCollapsed ? 'hidden' : 'block'">
            <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">KESISWAAN & KEPONDOKAN</p>
        </div>
        <x-nav-item href="#" :hasSubmenu="true" title="Penerimaan Siswa (PSB)">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
            </x-slot:icon>
            Penerimaan Siswa (PSB)
        </x-nav-item>
        <x-nav-group title="E-Perizinan & Tugas">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="#">Pengajuan Izin</x-nav-sub-item>
            <x-nav-sub-item href="#">Tugas Luar & Piket</x-nav-sub-item>
            <x-nav-sub-item href="#">Persetujuan / Approval</x-nav-sub-item>
        </x-nav-group>
        <x-nav-item href="#" :hasSubmenu="true" title="Disiplin & Takzir">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
            </x-slot:icon>
            Disiplin & Takzir
        </x-nav-item>

        <!-- Section 5: PRESENSI & KARTU PINTAR -->
        <div class="px-2 pt-3 pb-1" :class="sidebarCollapsed ? 'hidden' : 'block'">
            <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">PRESENSI & KARTU PINTAR</p>
        </div>
        <x-nav-group title="Presensi Gerbang">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="#">Rekap Harian Siswa</x-nav-sub-item>
            <x-nav-sub-item href="#">Kehadiran Guru/Staf</x-nav-sub-item>
            <x-nav-sub-item href="#">Log Tap Realtime</x-nav-sub-item>
        </x-nav-group>
        <x-nav-item href="#" title="Terminal Gate Satpam">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
                </svg>
            </x-slot:icon>
            Terminal Gate Satpam
        </x-nav-item>

        <!-- Section 6: PENGATURAN & MASTER SISTEM -->
        <div class="px-2 pt-3 pb-1" :class="sidebarCollapsed ? 'hidden' : 'block'">
            <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">PENGATURAN & MASTER</p>
        </div>
        <x-nav-item href="#" title="Lembaga & Unit Kerja">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
            </x-slot:icon>
            Lembaga & Unit Kerja
        </x-nav-item>
        <x-nav-item href="#" title="Aplikasi Satelit (OAuth)">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z" />
                </svg>
            </x-slot:icon>
            Aplikasi Satelit (OAuth)
        </x-nav-item>
    </div>
</aside>
