<x-layouts.app :title="'E-Perizinan & Tugas Keluar - Kesiswaan'">
    <div x-data="{
        showModal: false,
        activeTab: 'perizinan'
    }" class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-xs border border-emerald-400/30">
                    <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                </div>
                <div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <h2 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Manajemen E-Perizinan & Tugas Luar</h2>
                        <span class="text-[10px] font-mono px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-md font-semibold">
                            Gate Attendance Automation
                        </span>
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">
                        Persetujuan dispensasi, izin sakit, dan tugas luar yang otomatis mengecualikan status alpa pada mesin absensi RFID gerbang.
                    </p>
                </div>
            </div>

            <!-- Quick Action: Buat Izin Baru -->
            <button @click="showModal = true" type="button" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-colors self-start lg:self-auto">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                <span>Ajukan Izin / Tugas Luar</span>
            </button>
        </div>

        <!-- 4 KPI Metrics Grid with w-[3px] left border -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <x-stat-card title="TOTAL PERIZINAN" value="{{ $stats['total_requests'] }}" unit="Pengajuan" subtitle="Semester Berjalan" color="blue">
                <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="IZIN DISETUJUI" value="{{ $stats['approved'] }}" unit="Izin" subtitle="Dikecualikan di Gerbang" color="emerald">
                <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="MENUNGGU APPROVAL" value="{{ $stats['pending'] }}" unit="Berkas" subtitle="Perlu Verifikasi Pimpinan" color="orange">
                <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="TUGAS LUAR / PIKET" value="{{ $stats['duty_outside'] }}" unit="Santri" subtitle="Bebas Tap Gerbang" color="purple">
                <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
            </x-stat-card>
        </div>

        <!-- Interactive DataTable for Permissions -->
        <x-datatable title="Daftar Pengajuan Perizinan & Tugas Luar"
                     subtitle="Penyelarasan otomatis status persetujuan dengan modul evaluasi absensi gerbang RFID."
                     searchPlaceholder="Cari santri, NIS, jenis izin..."
                     :items="$permissions"
                     :perPage="5"
                     defaultSort="id"
                     exportFilename="daftar-perizinan-santri.csv">
            <x-slot:filters>
                <select x-model="filters.type"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Jenis Izin</option>
                    <option value="TUGAS_LUAR">Tugas Luar & Piket</option>
                    <option value="SAKIT">Sakit</option>
                    <option value="DISPENSASI">Dispensasi KBM</option>
                    <option value="IZIN">Izin Mandiri</option>
                    <option value="LOMBA/KEGIATAN">Lomba / Kegiatan</option>
                </select>

                <select x-model="filters.status"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Status</option>
                    <option value="APPROVED">Disetujui (Approved)</option>
                    <option value="SUBMITTED">Menunggu (Pending)</option>
                    <option value="REJECTED">Ditolak (Rejected)</option>
                </select>
            </x-slot:filters>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('id')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>No. Dokumen</span>
                            <span class="text-slate-400" x-show="sortColumn === 'id'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('student_name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama Siswa & Rombel</span>
                            <span class="text-slate-400" x-show="sortColumn === 'student_name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Jenis & Alasan Izin</th>
                    <th class="px-5 py-3">Rentang Tanggal & Jam</th>
                    <th class="px-5 py-3">Dampak Absensi Gerbang</th>
                    <th class="px-5 py-3">Status</th>
                    <th class="px-5 py-3 text-right">Aksi</th>
                </tr>
            </x-slot:head>

            <template x-for="p in paginatedItems" :key="p.id">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5 font-mono text-slate-700 font-semibold" x-text="p.id"></td>
                    <td class="px-5 py-3.5">
                        <p class="font-semibold text-slate-900" x-text="p.student_name"></p>
                        <p class="text-[11px] text-slate-400" x-text="p.class + ' • Kampus ' + p.campus"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="p.type === 'TUGAS_LUAR' ? 'bg-purple-50 text-purple-700 border border-purple-200' : (p.type === 'SAKIT' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-blue-50 text-blue-700 border border-blue-200')"
                              x-text="p.type_label">
                        </span>
                        <p class="text-[11px] text-slate-500 mt-1 max-w-xs truncate" x-text="p.reason"></p>
                    </td>
                    <td class="px-5 py-3.5 text-slate-600">
                        <p class="font-medium text-slate-800" x-text="p.start_date"></p>
                        <p class="text-[10px] text-slate-400" x-text="'Durasi: ' + p.duration"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <p class="font-medium text-slate-700" x-text="p.attendance_impact"></p>
                        <p class="text-[10px] text-slate-400 font-mono" x-text="p.approver"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="p.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : (p.status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-amber-50 text-amber-700 border border-amber-200')"
                              x-text="p.status">
                        </span>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                        <button type="button" class="text-xs text-emerald-600 hover:text-emerald-800 font-medium cursor-pointer">
                            Detail →
                        </button>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Ajukan Izin Baru -->
        <div x-show="showModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-lg w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Formulir Pengajuan Izin / Tugas Luar</h3>
                    <button @click="showModal = false" class="text-slate-400 hover:text-slate-600 p-1">✕</button>
                </div>
                <div class="space-y-3.5 mt-4">
                    <div>
                        <label class="block font-medium text-slate-700 mb-1">Pilih Santri / Siswa</label>
                        <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden">
                            <option>Randi Pangalila Putra (XII RPL 1)</option>
                            <option>Salsa Bila Ramadhani (XI TKJ 2)</option>
                            <option>Aisyah Putri Azzahra (X TB 1)</option>
                        </select>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Jenis Izin</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden">
                                <option value="TUGAS_LUAR">Tugas Luar & Piket</option>
                                <option value="SAKIT">Sakit</option>
                                <option value="DISPENSASI">Dispensasi Jam KBM</option>
                                <option value="IZIN">Izin Keluarga</option>
                                <option value="LOMBA/KEGIATAN">Lomba / Kegiatan</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Tanggal Mulai</label>
                            <input type="date" value="2026-11-30" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                    </div>
                    <div>
                        <label class="block font-medium text-slate-700 mb-1">Alasan / Rincian Penugasan</label>
                        <textarea rows="3" placeholder="Jelaskan alasan atau penugasan resmi..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"></textarea>
                    </div>
                </div>
                <div class="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button @click="showModal = false" type="button" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button @click="showModal = false" type="button" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold shadow-xs cursor-pointer">Simpan & Ajukan</button>
                </div>
            </div>
        </div>
    </div>
</x-layouts.app>
