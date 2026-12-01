@props([
    'mobile' => false,
])

@php
    $institutionName = config('institution.name', "E-Al-Mujtama'");
    $institutionSubtitle = config('institution.subtitle', 'Sistem Informasi SMK');
    $terms = config('institution.terms');
@endphp

<aside class="w-full bg-white border-r border-slate-200/90 text-slate-700 flex flex-col h-screen shrink-0 overflow-hidden select-none">
    <!-- Brand / Logo Lembaga -->
    <div class="desktop-sidebar-brand-header h-14 flex items-center justify-between border-b border-slate-100 shrink-0 px-4 transition-all duration-300">
        <a href="{{ route('admin.dashboard') }}" class="desktop-sidebar-brand-link flex items-center gap-3 group overflow-hidden transition-all duration-300">
            <img src="{{ asset('images/logo-almujtama.png') }}"
                 alt="Logo {{ $institutionName }}"
                 class="w-8 h-8 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105" />

            <div class="desktop-sidebar-hide-collapsed overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] max-w-[165px] opacity-100 translate-x-0">
                <h1 class="font-bold text-slate-900 text-sm tracking-tight truncate flex items-center gap-1 group-hover:text-emerald-700 transition-colors">
                    {{ $institutionName }} <span class="text-emerald-600 font-semibold text-xs">Pro</span>
                </h1>
                <p class="text-[9px] font-semibold tracking-wider text-emerald-700/80 uppercase truncate">
                    {{ $institutionSubtitle }}
                </p>
            </div>
        </a>

        @if($mobile)
            <button @click="mobileSidebarOpen = false" type="button" aria-label="Tutup Sidebar" class="ml-auto lg:hidden text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        @endif
    </div>

    <!-- Navigation Items -->
    <div class="desktop-sidebar-nav-container flex-1 overflow-y-auto space-y-1 text-xs px-2.5 py-2 transition-all duration-300">

        <!-- Group 1: UTAMA -->
        <div class="px-2 pt-2 pb-1 overflow-hidden">
            <p class="desktop-sidebar-hide-collapsed text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap transition-all duration-300 max-w-xs max-h-5 opacity-100 translate-x-0">
                UTAMA
            </p>
            <div class="sidebar-divider w-0 opacity-0 h-0 my-0 overflow-hidden pointer-events-none bg-slate-200/80 mx-auto transition-all duration-300"></div>
        </div>
        <x-nav-item href="{{ route('admin.dashboard') }}" :active="request()->routeIs('admin.dashboard') || request()->is('/')" title="Dashboard">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
            </x-slot:icon>
            Dashboard
        </x-nav-item>

        <!-- Group 2: AKADEMIK & JADWAL -->
        <div class="px-2 pt-3 pb-1 overflow-hidden">
            <p class="desktop-sidebar-hide-collapsed text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap transition-all duration-300 max-w-xs max-h-5 opacity-100 translate-x-0">
                AKADEMIK &amp; JADWAL
            </p>
            <div class="sidebar-divider w-0 opacity-0 h-0 my-0 overflow-hidden pointer-events-none bg-slate-200/80 mx-auto transition-all duration-300"></div>
        </div>
        <x-nav-group title="SMK Akademik" :active="request()->routeIs('akademik.jadwal') || request()->routeIs('akademik.index') || request()->routeIs('akademik.rombel') || request()->routeIs('akademik.mapel')" :open="request()->routeIs('akademik.*')">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="{{ route('akademik.jadwal') }}" :active="request()->routeIs('akademik.jadwal') || request()->routeIs('akademik.index')">
                Jadwal Pelajaran
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('akademik.rombel') }}" :active="request()->routeIs('akademik.rombel')">
                Kelas &amp; Rombel
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('akademik.mapel') }}" :active="request()->routeIs('akademik.mapel')">
                Mata Pelajaran
            </x-nav-sub-item>
        </x-nav-group>

        <x-nav-item href="{{ route('akademik.kalender') }}" :active="request()->routeIs('akademik.kalender')" title="Kalender Akademik">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            </x-slot:icon>
            Kalender Akademik
        </x-nav-item>

        <!-- Group 3: MANAJEMEN SISWA / SANTRI -->
        <div class="px-2 pt-3 pb-1 overflow-hidden">
            <p class="desktop-sidebar-hide-collapsed text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap transition-all duration-300 max-w-xs max-h-5 opacity-100 translate-x-0">
                {{ strtoupper($terms['student_group']) }}
            </p>
            <div class="sidebar-divider w-0 opacity-0 h-0 my-0 overflow-hidden pointer-events-none bg-slate-200/80 mx-auto transition-all duration-300"></div>
        </div>
        <x-nav-group title="{{ $terms['student_group'] }}" :active="request()->routeIs('civitas.siswa.*')" :open="request()->routeIs('civitas.siswa.*')">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="{{ route('civitas.siswa.index') }}" :active="request()->routeIs('civitas.siswa.index') || request()->routeIs('civitas.siswa.show')">
                {{ $terms['student_directory'] }}
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('civitas.siswa.rfid') }}" :active="request()->routeIs('civitas.siswa.rfid')">
                Kartu RFID
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('civitas.siswa.mutasi') }}" :active="request()->routeIs('civitas.siswa.mutasi')">
                Mutasi &amp; Alumni
            </x-nav-sub-item>
        </x-nav-group>

        <!-- Group 4: GURU & STAF -->
        <div class="px-2 pt-3 pb-1 overflow-hidden">
            <p class="desktop-sidebar-hide-collapsed text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap transition-all duration-300 max-w-xs max-h-5 opacity-100 translate-x-0">
                GURU &amp; STAF
            </p>
            <div class="sidebar-divider w-0 opacity-0 h-0 my-0 overflow-hidden pointer-events-none bg-slate-200/80 mx-auto transition-all duration-300"></div>
        </div>
        <x-nav-group title="Guru & {{ $terms['teacher_label'] }}" :active="request()->routeIs('civitas.guru.*')" :open="request()->routeIs('civitas.guru.*')">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="{{ route('civitas.guru.index') }}" :active="request()->routeIs('civitas.guru.index')">
                Direktori Guru
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('civitas.guru.penugasan') }}" :active="request()->routeIs('civitas.guru.penugasan')">
                Penugasan Kampus
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('civitas.guru.wali-bk') }}" :active="request()->routeIs('civitas.guru.wali-bk')">
                Wali Kelas &amp; BK
            </x-nav-sub-item>
        </x-nav-group>

        <x-nav-item href="{{ route('civitas.staf.index') }}" :active="request()->routeIs('civitas.staf.*')" title="Direktori Staf">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                </svg>
            </x-slot:icon>
            Direktori Staf
        </x-nav-item>

        <!-- Group 5: KESISWAAN -->
        <div class="px-2 pt-3 pb-1 overflow-hidden">
            <p class="desktop-sidebar-hide-collapsed text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap transition-all duration-300 max-w-xs max-h-5 opacity-100 translate-x-0">
                KESISWAAN
            </p>
            <div class="sidebar-divider w-0 opacity-0 h-0 my-0 overflow-hidden pointer-events-none bg-slate-200/80 mx-auto transition-all duration-300"></div>
        </div>
        <x-nav-item href="{{ route('kesiswaan.perizinan') }}" :active="request()->routeIs('kesiswaan.perizinan')" title="{{ $terms['permit_menu'] }}">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
            </x-slot:icon>
            {{ $terms['permit_menu'] }}
        </x-nav-item>
        <x-nav-item href="{{ route('kesiswaan.prestasi') }}" :active="request()->routeIs('kesiswaan.prestasi')" title="Prestasi & Pelanggaran">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
            </x-slot:icon>
            Prestasi &amp; Pelanggaran
        </x-nav-item>
        <x-nav-item href="{{ route('kesiswaan.takzir') }}" :active="request()->routeIs('kesiswaan.takzir')" title="{{ $terms['discipline_menu'] }}">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
            </x-slot:icon>
            {{ $terms['discipline_menu'] }}
        </x-nav-item>
        <x-nav-item href="{{ route('kesiswaan.asrama') }}" :active="request()->routeIs('kesiswaan.asrama')" title="{{ $terms['dorm_section'] }}">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
            </x-slot:icon>
            {{ $terms['dorm_section'] }}
        </x-nav-item>

        <!-- Group 6: PRESENSI TERPADU -->
        <div class="px-2 pt-3 pb-1 overflow-hidden">
            <p class="desktop-sidebar-hide-collapsed text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap transition-all duration-300 max-w-xs max-h-5 opacity-100 translate-x-0">
                PRESENSI
            </p>
            <div class="sidebar-divider w-0 opacity-0 h-0 my-0 overflow-hidden pointer-events-none bg-slate-200/80 mx-auto transition-all duration-300"></div>
        </div>
        <x-nav-item href="{{ route('presensi.index') }}" :active="request()->routeIs('presensi.index')" title="Monitoring Presensi">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
            </x-slot:icon>
            Monitoring Presensi
        </x-nav-item>
        <x-nav-group title="Presensi Harian & Mapel" :active="request()->routeIs('presensi.siswa') || request()->routeIs('presensi.guru') || request()->routeIs('presensi.mapel*')" :open="request()->routeIs('presensi.siswa') || request()->routeIs('presensi.guru') || request()->routeIs('presensi.mapel*')">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="{{ route('presensi.siswa') }}" :active="request()->routeIs('presensi.siswa')">
                Presensi Siswa
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('presensi.guru') }}" :active="request()->routeIs('presensi.guru')">
                Presensi Guru &amp; Staf
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('presensi.mapel') }}" :active="request()->routeIs('presensi.mapel*')">
                Absensi &amp; Jurnal Mapel
            </x-nav-sub-item>
        </x-nav-group>
        <x-nav-group title="RFID & Mesin Gerbang" :active="request()->routeIs('presensi.rfid') || request()->routeIs('presensi.gate')" :open="request()->routeIs('presensi.rfid') || request()->routeIs('presensi.gate')">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="{{ route('presensi.rfid') }}" :active="request()->routeIs('presensi.rfid')">
                Presensi RFID Gerbang
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('presensi.gate') }}" :active="request()->routeIs('presensi.gate')">
                Terminal Gerbang
            </x-nav-sub-item>
        </x-nav-group>
        <x-nav-group title="Jadwal & Otomatisasi" :active="request()->routeIs('presensi.otomatis') || request()->routeIs('presensi.jadwal') || request()->routeIs('presensi.notifikasi')" :open="request()->routeIs('presensi.otomatis') || request()->routeIs('presensi.jadwal') || request()->routeIs('presensi.notifikasi')">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </x-slot:icon>
            <x-nav-sub-item href="{{ route('presensi.jadwal') }}" :active="request()->routeIs('presensi.jadwal')">
                Jadwal Presensi &amp; Jam
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('presensi.otomatis') }}" :active="request()->routeIs('presensi.otomatis')">
                Presensi Otomatis (Piket)
            </x-nav-sub-item>
            <x-nav-sub-item href="{{ route('presensi.notifikasi') }}" :active="request()->routeIs('presensi.notifikasi')">
                Notifikasi Wali &amp; Pesan
            </x-nav-sub-item>
        </x-nav-group>

        <!-- Group 7: PENGATURAN -->
        <div class="px-2 pt-3 pb-1 overflow-hidden">
            <p class="desktop-sidebar-hide-collapsed text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap transition-all duration-300 max-w-xs max-h-5 opacity-100 translate-x-0">
                PENGATURAN
            </p>
            <div class="sidebar-divider w-0 opacity-0 h-0 my-0 overflow-hidden pointer-events-none bg-slate-200/80 mx-auto transition-all duration-300"></div>
        </div>
        <x-nav-item href="{{ route('pengaturan.lembaga') }}" :active="request()->routeIs('pengaturan.lembaga')" title="Lembaga & Unit">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
            </x-slot:icon>
            Lembaga &amp; Unit
        </x-nav-item>
        <x-nav-item href="{{ route('pengaturan.satelit') }}" :active="request()->routeIs('pengaturan.satelit')" title="Aplikasi Satelit">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z" />
                </svg>
            </x-slot:icon>
            Aplikasi Satelit
        </x-nav-item>
        <x-nav-item href="{{ route('pengaturan.rbac') }}" :active="request()->routeIs('pengaturan.rbac')" title="Role & Hak Akses">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
            </x-slot:icon>
            Role &amp; Hak Akses
        </x-nav-item>
        <x-nav-item href="{{ route('pengaturan.setting') }}" :active="request()->routeIs('pengaturan.setting')" title="Pengaturan Sistem">
            <x-slot:icon>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
            </x-slot:icon>
            Pengaturan Sistem
        </x-nav-item>
    </div>

    <!-- User Profile + Exit Action at Bottom of Sidebar -->
    <div class="p-3 border-t border-slate-100 shrink-0 bg-slate-50/50 transition-all duration-300">
        <div class="desktop-sidebar-profile-wrap flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
                <div class="relative shrink-0" :title="sidebarCollapsed ? 'Super Admin • Administrator Pusat' : ''">
                    <div class="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow-xs ring-2 ring-emerald-500/20">
                        SA
                    </div>
                    <span class="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
                </div>

                <div class="desktop-sidebar-hide-collapsed overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] max-w-[125px] opacity-100 translate-x-0">
                    <p class="font-bold text-xs text-slate-800 truncate leading-tight">Super Admin</p>
                    <p class="text-[10px] text-emerald-700 font-semibold truncate leading-tight mt-0.5">Administrator Pusat</p>
                </div>
            </div>

            <!-- Logout / Exit Button -->
            <a href="{{ route('home') }}"
               title="Keluar Sistem"
               aria-label="Keluar Sistem"
               class="desktop-sidebar-hide-collapsed p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0 inline-flex">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
            </a>
        </div>
    </div>
</aside>
