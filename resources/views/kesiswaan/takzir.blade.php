<x-layouts.app :title="'Disiplin & Takzir - Kesiswaan'">
    <div class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 rounded-lg bg-gradient-to-tr from-rose-600 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs border border-rose-400/30">
                    <svg class="w-5 h-5 text-rose-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>
                <div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <h2 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Ketertiban, Disiplin & Takzir Santri</h2>
                        <span class="text-[10px] font-mono px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-300 rounded-md font-semibold">
                            Sistem Poin Pelanggaran
                        </span>
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">
                        Pencatatan pelanggaran tata tertib kepondokan dan kejuruan, pembinaan karakter oleh Guru BK dan pengasuh pondok.
                    </p>
                </div>
            </div>

            <button type="button" class="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-colors self-start lg:self-auto">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                <span>Catat Pelanggaran</span>
            </button>
        </div>

        <!-- 4 KPI Metrics Grid with w-[3px] left border -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <x-stat-card title="TOTAL PELANGGARAN" value="{{ $stats['total_violations'] }}" unit="Kasus" subtitle="Semester Gasal" color="blue">
                <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="DALAM PEMBINAAN" value="{{ $stats['active_cases'] }}" unit="Santri" subtitle="Sanksi & Takzir Berjalan" color="orange">
                <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="TAKZIR SELESAI" value="{{ $stats['resolved_cases'] }}" unit="Siswa" subtitle="Telah Dituntaskan" color="emerald">
                <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="POIN MAKSIMUM" value="{{ $stats['highest_points'] }}" unit="Poin" subtitle="Ambang Batas Panggilan: 50" color="purple">
                <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
            </x-stat-card>
        </div>

        <!-- Interactive DataTable for Disiplin & Takzir -->
        <x-datatable title="Buku Pelanggaran & Catatan Kedisiplinan"
                     subtitle="Perekaman poin pelanggaran santri terintegrasi data kehadiran dan bimbingan konseling."
                     searchPlaceholder="Cari nama santri, kasus, sanksi..."
                     :items="$violations"
                     :perPage="5"
                     defaultSort="date"
                     exportFilename="catatan-takzir-santri.csv">
            <x-slot:filters>
                <select x-model="filters.category"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kategori</option>
                    <option value="Ringan">Pelanggaran Ringan</option>
                    <option value="Sedang">Pelanggaran Sedang</option>
                    <option value="Berat">Pelanggaran Berat</option>
                </select>

                <select x-model="filters.status"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Status</option>
                    <option value="Dalam Pembinaan">Dalam Pembinaan</option>
                    <option value="Selesai Dibina">Selesai Dibina</option>
                </select>
            </x-slot:filters>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('id')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Kode Kasus</span>
                            <span class="text-slate-400" x-show="sortColumn === 'id'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('student_name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Santri & Kelas</span>
                            <span class="text-slate-400" x-show="sortColumn === 'student_name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Bentuk Pelanggaran</th>
                    <th class="px-5 py-3">Kategori & Poin</th>
                    <th class="px-5 py-3">Bentuk Takzir / Sanksi</th>
                    <th class="px-5 py-3">Pembina / BK</th>
                    <th class="px-5 py-3">Status</th>
                </tr>
            </x-slot:head>

            <template x-for="v in paginatedItems" :key="v.id">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5 font-mono text-slate-700 font-semibold" x-text="v.id"></td>
                    <td class="px-5 py-3.5">
                        <p class="font-semibold text-slate-900" x-text="v.student_name"></p>
                        <p class="text-[11px] text-slate-400" x-text="v.class + ' • Kampus ' + v.campus"></p>
                    </td>
                    <td class="px-5 py-3.5 text-slate-700">
                        <p class="font-medium" x-text="v.violation"></p>
                        <p class="text-[10px] text-slate-400 mt-0.5" x-text="'Tanggal: ' + v.date"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="v.category === 'Sedang' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-slate-100 text-slate-700'"
                              x-text="v.category">
                        </span>
                        <span class="ml-1 text-[11px] font-bold text-rose-600" x-text="'+' + v.points + ' Poin'"></span>
                    </td>
                    <td class="px-5 py-3.5 text-slate-600">
                        <p class="text-xs font-medium" x-text="v.sanction"></p>
                    </td>
                    <td class="px-5 py-3.5 text-slate-600" x-text="v.counselor"></td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="v.status === 'Selesai Dibina' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'"
                              x-text="v.status">
                        </span>
                    </td>
                </tr>
            </template>
        </x-datatable>
    </div>
</x-layouts.app>
