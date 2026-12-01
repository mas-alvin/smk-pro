<x-layouts.app :title="'Presensi & Kehadiran RFID - Sistem Akademik'">
    <div class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-xs border border-emerald-400/30">
                    <svg class="w-5 h-5 text-emerald-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                </div>
                <div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <h2 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Presensi Terpusat & Log RFID</h2>
                        <span class="text-[10px] font-mono px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-md font-semibold">
                            Gate Attendance
                        </span>
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">
                        Rekapitulasi kehadiran santri, guru kejuruan, dan staf operasional terintegrasi mesin RFID terminal gerbang.
                    </p>
                </div>
            </div>

            <div class="flex items-center gap-2.5">
                <span class="text-xs text-slate-500 font-medium">Tanggal KBM:</span>
                <span class="px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-bold text-slate-800 shadow-2xs">
                    Senin, 30 Nov 2026
                </span>
            </div>
        </div>

        <!-- 4 KPI Metrics Grid with w-[3px] left border -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <x-stat-card title="TINGKAT KEHADIRAN" value="{{ $stats['attendance_rate'] }}" unit="" subtitle="Populasi Santri Hari Ini" color="emerald">
                <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="HADIR TEPAT WAKTU" value="{{ $stats['on_time'] }}" unit="Orang" subtitle="Sebelum Pukul 06:45 WIB" color="blue">
                <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="TERLAMBAT (LATE)" value="{{ $stats['late'] }}" unit="Santri" subtitle="Lewat Batas Toleransi" color="orange">
                <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="IZIN RESMI & DINAS" value="{{ $stats['excused'] }}" unit="Orang" subtitle="Dispensasi & Tugas Luar" color="purple">
                <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            </x-stat-card>
        </div>

        <!-- Interactive DataTable for Presensi -->
        <x-datatable title="Log Event Presensi & Tap Gerbang RFID"
                     subtitle="Perekaman otomatis UID kartu dan identifikasi lokasi terminal gate masuk / keluar."
                     searchPlaceholder="Cari nama, NIS, terminal..."
                     :items="$records"
                     :perPage="5"
                     defaultSort="tap_in"
                     exportFilename="rekap-presensi-harian.csv">
            <x-slot:filters>
                <select x-model="filters.campus"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kampus</option>
                    <option value="Putra">Kampus Putra</option>
                    <option value="Putri">Kampus Putri</option>
                </select>

                <select x-model="filters.status"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Status</option>
                    <option value="PRESENT">Hadir (Present)</option>
                    <option value="LATE">Terlambat (Late)</option>
                    <option value="OFFICIAL_DUTY">Tugas Luar</option>
                    <option value="SICK">Sakit</option>
                </select>
            </x-slot:filters>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama & Civitas</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">UID Kartu RFID</th>
                    <th @click="sortBy('tap_in')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Tap Masuk (In)</span>
                            <span class="text-slate-400" x-show="sortColumn === 'tap_in'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Tap Keluar (Out)</th>
                    <th class="px-5 py-3">Terminal Gate</th>
                    <th class="px-5 py-3">Status Evaluasi</th>
                </tr>
            </x-slot:head>

            <template x-for="r in paginatedItems" :key="r.id">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5">
                        <p class="font-semibold text-slate-900" x-text="r.name"></p>
                        <p class="text-[11px] text-slate-400" x-text="r.role + ' • Kampus ' + r.campus"></p>
                    </td>
                    <td class="px-5 py-3.5 font-mono">
                        <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-semibold" x-text="r.rfid_uid"></span>
                    </td>
                    <td class="px-5 py-3.5 font-mono font-bold text-slate-800" x-text="r.tap_in"></td>
                    <td class="px-5 py-3.5 font-mono text-slate-600" x-text="r.tap_out"></td>
                    <td class="px-5 py-3.5 text-slate-600 text-xs" x-text="r.gate"></td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="r.status === 'PRESENT' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : (r.status === 'LATE' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-purple-50 text-purple-700 border border-purple-200')"
                              x-text="r.status_label">
                        </span>
                    </td>
                </tr>
            </template>
        </x-datatable>
    </div>
</x-layouts.app>
