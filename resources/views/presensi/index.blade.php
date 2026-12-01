@php
    $terms = config('institution.terms');
    $studentSingular = $terms['student'];
@endphp

<x-app-shell
    title="Monitoring Presensi"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Monitoring Presensi'],
    ]"
>
    <div class="space-y-6">
        <x-page-header
            variant="list"
            title="Monitoring Presensi"
            description="Rekapitulasi kehadiran {{ strtolower($studentSingular) }}, guru, dan staf yang terhubung dengan terminal RFID gerbang."
            :primaryAction="['label' => 'Terminal Gerbang', 'href' => route('presensi.gate')]"
            :secondaryActions="[
                ['label' => $terms['permit_menu'], 'href' => route('kesiswaan.perizinan')],
            ]"
        />

        <!-- KPI Summary -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="TINGKAT KEHADIRAN" value="{{ $stats['attendance_rate'] }}" subtitle="Populasi {{ $studentSingular }} Hari Ini" color="emerald">
                <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="HADIR TEPAT WAKTU" value="{{ $stats['on_time'] }}" unit="Orang" subtitle="Sebelum Pukul 06:45 WIB" color="blue">
                <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="TERLAMBAT" value="{{ $stats['late'] }}" unit="{{ $studentSingular }}" subtitle="Lewat Batas Toleransi" color="orange">
                <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </x-stat-card>
            <x-stat-card title="IZIN RESMI &amp; DINAS" value="{{ $stats['excused'] }}" unit="Orang" subtitle="Dispensasi &amp; Tugas Luar" color="purple">
                <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </x-stat-card>
        </div>

        <!-- DataTable -->
        <x-datatable title="Log Event Presensi Gerbang"
                     subtitle="Perekaman UID kartu dan identifikasi terminal gerbang masuk dan keluar."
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
                    <option value="PRESENT">Hadir</option>
                    <option value="LATE">Terlambat</option>
                    <option value="OFFICIAL_DUTY">Tugas Luar</option>
                    <option value="SICK">Sakit</option>
                </select>
            </x-slot:filters>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama &amp; Identitas</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">UID Kartu RFID</th>
                    <th @click="sortBy('tap_in')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Tap Masuk</span>
                            <span class="text-slate-400" x-show="sortColumn === 'tap_in'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Tap Keluar</th>
                    <th class="px-5 py-3">Terminal Gerbang</th>
                    <th class="px-5 py-3">Status</th>
                </tr>
            </x-slot:head>

            <template x-for="r in paginatedItems" :key="r.id">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5">
                        <p class="font-semibold text-slate-900" x-text="r.name"></p>
                        <p class="text-[11px] text-slate-400" x-text="r.role + ' (' + r.nis_nip + ')'"></p>
                    </td>
                    <td class="px-5 py-3.5 font-mono text-xs text-slate-700" x-text="r.uid"></td>
                    <td class="px-5 py-3.5 font-semibold text-emerald-700" x-text="r.tap_in"></td>
                    <td class="px-5 py-3.5 text-slate-500" x-text="r.tap_out"></td>
                    <td class="px-5 py-3.5">
                        <span class="text-xs text-slate-600" x-text="r.terminal"></span>
                        <p class="text-[10px] font-semibold" :class="r.campus === 'Putra' ? 'text-blue-600' : 'text-purple-600'" x-text="'Kampus ' + r.campus"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold border"
                              :class="{
                                  'bg-emerald-50 text-emerald-700 border-emerald-200': r.status === 'PRESENT',
                                  'bg-orange-50 text-orange-700 border-orange-200': r.status === 'LATE',
                                  'bg-purple-50 text-purple-700 border-purple-200': r.status === 'OFFICIAL_DUTY',
                                  'bg-blue-50 text-blue-700 border-blue-200': r.status === 'SICK'
                              }"
                              x-text="r.status">
                        </span>
                    </td>
                </tr>
            </template>
        </x-datatable>
    </div>
</x-app-shell>
