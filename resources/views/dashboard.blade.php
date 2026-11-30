<x-layouts.app>
    <div class="space-y-5">
        <!-- Main Content Header -->
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <!-- Title & Subtitle -->
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 shadow-2xs border border-emerald-100">
                    <!-- Trending / Activity Pulse Icon -->
                    <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                </div>
                <div>
                    <h2 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Dashboard Pesantren</h2>
                    <p class="text-xs text-slate-500 mt-0.5">Pusat monitoring ekosistem santri, asrama, perizinan, dan penerimaan santri baru</p>
                </div>
            </div>

            <!-- Top Header Actions -->
            <div class="flex flex-wrap items-center gap-2.5">
                <!-- Dropdown Filter: Tahun Ajaran -->
                <div class="relative" x-data="{ open: false }">
                    <button @click="open = !open"
                            @click.outside="open = false"
                            type="button"
                            class="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-md text-xs font-medium text-slate-700 transition-colors shadow-2xs cursor-pointer">
                        <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                        </svg>
                        <span>T.A: Semua Tahun Ajaran</span>
                        <svg class="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>
                    <div x-show="open"
                         x-transition
                         class="absolute right-0 mt-1.5 w-48 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-30 text-xs"
                         style="display: none;">
                        <button type="button" @click="open = false" class="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-emerald-700 font-semibold bg-emerald-50/50 cursor-pointer">
                            Semua Tahun Ajaran
                        </button>
                        <button type="button" @click="open = false" class="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-slate-700 cursor-pointer">
                            T.A. 2026/2027 - Ganjil
                        </button>
                        <button type="button" @click="open = false" class="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-slate-700 cursor-pointer">
                            T.A. 2025/2026 - Genap
                        </button>
                    </div>
                </div>

                <!-- Green Action Button: Kelola Santri -->
                <button type="button"
                        class="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-md text-xs font-semibold shadow-xs transition-colors cursor-pointer">
                    <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    <span>Kelola Santri</span>
                </button>

                <!-- White Outline Action Button: Verifikasi PSB -->
                <button type="button"
                        class="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-emerald-50/60 border border-emerald-600/80 text-emerald-700 rounded-md text-xs font-semibold shadow-2xs transition-colors cursor-pointer">
                    <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Verifikasi PSB</span>
                </button>
            </div>
        </div>

        <!-- Metric Stat Cards Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <!-- Card 1: Total Santri Aktif -->
            <x-stat-card title="TOTAL SANTRI AKTIF"
                         value="108"
                         unit="Santri"
                         subtitle="86 Mukim • 22 Non-Mukim"
                         color="blue">
                <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
            </x-stat-card>

            <!-- Card 2: Pendaftar PSB -->
            <x-stat-card title="PENDAFTAR PSB"
                         value="4"
                         unit="Berkas"
                         subtitle="Jalur Mandiri & Loket"
                         color="emerald">
                <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
            </x-stat-card>

            <!-- Card 3: Kamar Asrama -->
            <x-stat-card title="KAMAR ASRAMA"
                         value="10"
                         unit="Kamar"
                         subtitle="Kapasitas Pondok Putra & Putri"
                         color="purple">
                <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
            </x-stat-card>

            <!-- Card 4: E-Perizinan Keluar -->
            <x-stat-card title="E-PERIZINAN KELUAR"
                         value="2"
                         unit="Pengajuan"
                         subtitle="Terhubung ke Gerbang Gate"
                         color="orange">
                <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
            </x-stat-card>
        </div>

        <!-- Charts Row -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <!-- Left Chart: TanStack Bar Chart (Col 1-8) -->
            <div class="lg:col-span-8">
                <x-charts.bar-chart />
            </div>

            <!-- Right Chart: Shadcn Interactive Donut Chart (Col 9-12) -->
            <div class="lg:col-span-4">
                <x-charts.donut-chart />
            </div>
        </div>

        <!-- Bottom Grid: Recent Santri & Gate Integration -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <!-- Recent Santri List -->
            <x-recent-santri />

            <!-- Gate & M2M API Integration -->
            <x-m2m-status />
        </div>
    </div>
</x-layouts.app>
