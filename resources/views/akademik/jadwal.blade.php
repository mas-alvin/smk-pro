<x-layouts.app :title="'Jadwal Mingguan KBM - SMK Akademik'">
    <div class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <x-akademik.header activeTab="jadwal" :stats="$stats" :activeYear="$activeYear" :campuses="$campuses" />

        <!-- Schedule Container -->
        <div class="bg-white rounded-lg border border-slate-200/90 p-5 shadow-2xs">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Master Matriks Jadwal Mingguan KBM</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Pola jadwal berulang per hari, ruang, dan guru pengampu.</p>
                </div>

                <!-- Dropdown Filter Kelas -->
                <div class="flex items-center gap-2">
                    <span class="text-xs text-slate-500 font-medium">Filter Kelas:</span>
                    <select class="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                        <option value="all">Semua Rombel (18 Kelas)</option>
                        @foreach($classes as $c)
                            <option value="{{ $c['name'] }}">{{ $c['name'] }} (Kampus {{ $c['campus'] }})</option>
                        @endforeach
                    </select>
                </div>
            </div>

            <!-- Schedule Grid Days -->
            <div class="grid grid-cols-1 md:grid-cols-5 gap-3 mt-4">
                @foreach(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'] as $day)
                    <div class="bg-slate-50/70 border border-slate-200/80 rounded-lg p-3 flex flex-col gap-2.5">
                        <div class="font-bold text-xs text-slate-700 px-2 py-1 bg-white rounded-md border border-slate-200 text-center shadow-2xs">
                            {{ $day }}
                        </div>

                        <!-- Sample Schedule Cards -->
                        <div class="bg-white p-3 rounded-md border border-slate-200/90 shadow-2xs hover:border-emerald-400 transition-colors">
                            <span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">07:30 - 09:45</span>
                            <h4 class="font-semibold text-slate-800 text-xs mt-1 leading-snug">Pemrograman Web & Mobile</h4>
                            <p class="text-[11px] text-slate-500 mt-0.5">XII RPL 1 • Lab 1</p>
                            <p class="text-[10px] text-slate-400 mt-1">Ahmad Fauzi, S.Kom</p>
                        </div>

                        <div class="bg-white p-3 rounded-md border border-slate-200/90 shadow-2xs hover:border-emerald-400 transition-colors">
                            <span class="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded">10:00 - 12:15</span>
                            <h4 class="font-semibold text-slate-800 text-xs mt-1 leading-snug">Administrasi Server</h4>
                            <p class="text-[11px] text-slate-500 mt-0.5">XI TKJ 2 • Lab Jaringan</p>
                            <p class="text-[10px] text-slate-400 mt-1">Budi Santoso, S.T</p>
                        </div>

                        <div class="bg-white p-3 rounded-md border border-slate-200/90 shadow-2xs hover:border-emerald-400 transition-colors">
                            <span class="text-[10px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded">13:00 - 15:15</span>
                            <h4 class="font-semibold text-slate-800 text-xs mt-1 leading-snug">Matematika Terapan</h4>
                            <p class="text-[11px] text-slate-500 mt-0.5">X RPL 1 • Teori 3</p>
                            <p class="text-[10px] text-slate-400 mt-1">Agus Priyono, M.Si</p>
                        </div>
                    </div>
                @endforeach
            </div>
        </div>
    </div>
</x-layouts.app>
