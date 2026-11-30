<x-layouts.app :title="'Daftar Siswa Aktif - Manajemen Civitas'">
    <div x-data="{
        showAddModal: false,
        newStudent: { name: '', nis: '', nisn: '', gender: 'L', campus: 'Putra', rombel: 'X RPL 1', type: 'Mukim', dorm: '' }
    }" class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <x-civitas.header activeTab="siswa" :stats="$stats" />

        <!-- Siswa Interactive DataTable Component -->
        <x-datatable title="Daftar Induk Santri & Siswa Aktif"
                     subtitle="Database identitas tunggal terintegrasi Dapodik, RFID gerbang, dan absensi akademik."
                     searchPlaceholder="Cari nama, NIS, RFID..."
                     :items="$students"
                     :perPage="5"
                     defaultSort="name"
                     exportFilename="daftar-siswa-smk.csv">
            <!-- Filter Dropdowns Slot -->
            <x-slot:filters>
                <select x-model="filters.campus"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kampus</option>
                    <option value="Putra">Kampus Putra</option>
                    <option value="Putri">Kampus Putri</option>
                </select>

                <select x-model="filters.type"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Status Pondok</option>
                    <option value="Mukim">Santri Mukim (Asrama)</option>
                    <option value="Non-Mukim">Non-Mukim (Laju)</option>
                </select>
            </x-slot:filters>

            <!-- Actions Slot -->
            <x-slot:actions>
                <button @click="showAddModal = true" type="button" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors">
                    <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Tambah Siswa</span>
                </button>
            </x-slot:actions>

            <!-- Table Header Columns -->
            <x-slot:head>
                <tr>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Identitas & Nama Siswa</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('nis')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>NIS / NISN</span>
                            <span class="text-slate-400" x-show="sortColumn === 'nis'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Kelas & Kampus</th>
                    <th class="px-5 py-3">Domisili Pondok</th>
                    <th class="px-5 py-3">Kartu RFID</th>
                    <th class="px-5 py-3">Status</th>
                    <th class="px-5 py-3 text-right">Aksi</th>
                </tr>
            </x-slot:head>

            <!-- Table Body Reactive Rows -->
            <template x-for="s in paginatedItems" :key="s.id || s.nis">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0"
                                 :class="s.gender === 'L' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'"
                                 x-text="s.name.substring(0, 1)">
                            </div>
                            <div>
                                <p class="font-semibold text-slate-900 leading-snug" x-text="s.name"></p>
                                <p class="text-[11px] text-slate-400 font-mono" x-text="s.sso_account"></p>
                            </div>
                        </div>
                    </td>
                    <td class="px-5 py-3.5 font-mono">
                        <span class="font-semibold text-slate-800" x-text="s.nis"></span>
                        <p class="text-[10px] text-slate-400" x-text="'NISN: ' + s.nisn"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="font-semibold text-slate-800" x-text="s.rombel"></span>
                        <p class="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <span class="inline-block w-1.5 h-1.5 rounded-full"
                                  :class="s.campus === 'Putra' ? 'bg-blue-500' : 'bg-purple-500'"></span>
                            <span x-text="'Kampus ' + s.campus"></span>
                        </p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="s.type === 'Mukim' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'"
                              x-text="s.type">
                        </span>
                        <p class="text-[11px] text-slate-500 mt-0.5 truncate max-w-xs" x-text="s.dorm"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/80" x-text="s.rfid_uid"></span>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="s.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : (s.status === 'Tugas Luar' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-amber-50 text-amber-700 border border-amber-200')"
                              x-text="s.status">
                        </span>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                        <div class="flex items-center justify-end gap-1.5">
                            <button type="button" class="p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-slate-100 transition-colors" title="Lihat Profil">
                                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                            </button>
                            <button type="button" class="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition-colors" title="Edit Data">
                                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                </svg>
                            </button>
                        </div>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Tambah Siswa Baru (Interactive Alpine Modal) -->
        <div x-show="showAddModal"
             class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center"
             role="dialog"
             aria-modal="true"
             style="display: none;">
            <div @click="showAddModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"></div>
            <div class="relative bg-white rounded-lg max-w-lg w-full p-6 shadow-2xl border border-slate-200 overflow-hidden z-10">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Registrasi Siswa Baru</h3>
                    <button @click="showAddModal = false" class="text-slate-400 hover:text-slate-600 p-1">
                        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div class="space-y-3.5 mt-4 text-xs">
                    <div>
                        <label class="block font-medium text-slate-700 mb-1">Nama Lengkap Siswa</label>
                        <input type="text" placeholder="Contoh: Muhammad Ilham Pratama" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Nomor Induk Siswa (NIS)</label>
                            <input type="text" placeholder="Contoh: 2026010" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">NISN Nasional</label>
                            <input type="text" placeholder="Contoh: 0098765432" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Kampus Penempatan</label>
                            <select class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden">
                                <option>Kampus Putra</option>
                                <option>Kampus Putri</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Rombel / Kelas Awal</label>
                            <select class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden">
                                <option>X RPL 1</option>
                                <option>X TKJ 1</option>
                                <option>X TB 1</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block font-medium text-slate-700 mb-1">Tautkan Kartu RFID (Opsional)</label>
                        <input type="text" placeholder="Tempelkan kartu ke reader USB atau ketik UID hex" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                    </div>
                </div>
                <div class="mt-6 flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button @click="showAddModal = false" type="button" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-md text-xs cursor-pointer">
                        Batal
                    </button>
                    <button @click="showAddModal = false" type="button" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-md text-xs shadow-xs cursor-pointer">
                        Simpan Data Siswa
                    </button>
                </div>
            </div>
        </div>
    </div>
</x-layouts.app>
