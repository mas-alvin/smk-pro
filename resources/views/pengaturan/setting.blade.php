<x-layouts.app :title="'Setting & Konfigurasi Sistem - Pengaturan Master'">
    <div class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-xs border border-emerald-400/30">
                    <svg class="w-5 h-5 text-emerald-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                </div>
                <div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <h2 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Pengaturan & Konfigurasi Sistem</h2>
                        <span class="text-[10px] font-mono px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-md font-semibold">
                            Core Preferences
                        </span>
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">
                        Konfigurasi ambang batas kehadiran gerbang RFID, sinkronisasi Dapodik, dan parameter server data center.
                    </p>
                </div>
            </div>

            <button type="button" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-colors self-start lg:self-auto">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
                <span>Simpan Perubahan</span>
            </button>
        </div>

        <!-- Setting Sections -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <!-- Left 2 Cols: Form Parameters -->
            <div class="lg:col-span-2 space-y-4">
                <!-- Box 1: Kebijakan Jam Gerbang RFID -->
                <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 space-y-4">
                    <div class="border-b border-slate-100 pb-3">
                        <h3 class="font-bold text-slate-800 text-sm md:text-base">Kebijakan Jam Gerbang & Toleransi Keterlambatan</h3>
                        <p class="text-xs text-slate-500">Parameter yang dievaluasi mesin absensi saat kartu RFID ditempelkan di terminal.</p>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Jam Buka Gerbang Pagi</label>
                            <input type="time" value="{{ $settings['gate_open_time'] }}" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Batas Masuk Tepat Waktu (On-Time)</label>
                            <input type="time" value="{{ $settings['gate_ontime_limit'] }}" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Toleransi Keterlambatan (Menit)</label>
                            <input type="number" value="{{ $settings['gate_tolerance_minutes'] }}" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                            <p class="text-[10px] text-slate-400 mt-1">Lewat batas toleransi otomatis ditandai status LATE.</p>
                        </div>
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Jam Malam Tutup Gerbang (Curfew)</label>
                            <input type="time" value="{{ $settings['gate_night_curfew'] }}" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                    </div>
                </div>

                <!-- Box 2: Aturan Hardware & Anti-Duplikasi Tap -->
                <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 space-y-4">
                    <div class="border-b border-slate-100 pb-3">
                        <h3 class="font-bold text-slate-800 text-sm md:text-base">Aturan Debounce & Keamanan Perangkat</h3>
                        <p class="text-xs text-slate-500">Mencegah double-tap kartu yang tidak sengaja pada sensor reader.</p>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Jeda Debounce Tap (Detik)</label>
                            <input type="number" value="{{ $settings['tap_debounce_seconds'] }}" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                            <p class="text-[10px] text-slate-400 mt-1">Tap ulang dalam durasi ini diabaikan sistem.</p>
                        </div>
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Rate Limiting API Gateway</label>
                            <input type="text" value="{{ $settings['api_rate_limit'] }}" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                    </div>
                </div>
            </div>

            <!-- Right Col: System Info & Server Status -->
            <div class="space-y-4">
                <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 space-y-3">
                    <h4 class="font-bold text-slate-800 text-sm">Status Sinkronisasi & Data Center</h4>
                    <div class="text-xs space-y-2 text-slate-600 pt-2 border-t border-slate-100">
                        <div class="flex items-center justify-between">
                            <span class="text-slate-500">Tahun Ajaran:</span>
                            <span class="font-bold text-slate-800">{{ $settings['academic_year'] }} ({{ $settings['semester'] }})</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <span class="text-slate-500">Dapodik Sync:</span>
                            <span class="font-semibold text-emerald-700">{{ $settings['dapodik_sync'] }}</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <span class="text-slate-500">Retensi Backup:</span>
                            <span class="font-semibold text-slate-700">{{ $settings['backup_retention_days'] }} Hari</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <span class="text-slate-500">Protokol Keamanan:</span>
                            <span class="font-mono text-[10px] text-blue-700 font-bold">OAuth 2.0 / OIDC</span>
                        </div>
                    </div>
                </div>

                <div class="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg p-5 text-white shadow-xs">
                    <h4 class="font-bold text-sm">Backup Data Center</h4>
                    <p class="text-xs text-emerald-100 mt-1 leading-relaxed">
                        Seluruh rekaman presensi gerbang, kurikulum, dan data civitas dienkripsi dan di-backup secara otomatis ke cold-storage.
                    </p>
                    <button type="button" class="mt-3 px-3 py-1.5 bg-white text-emerald-800 rounded-md font-semibold text-xs shadow-xs hover:bg-emerald-50 transition-colors cursor-pointer">
                        Download Snapshot (.sql)
                    </button>
                </div>
            </div>
        </div>
    </div>
</x-layouts.app>
