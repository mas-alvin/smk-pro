<x-layouts.app :title="'Data Induk Pendidik & Guru - Manajemen Civitas'">
    <div x-data="{
        showAddTeacherModal: false
    }" class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <x-civitas.header activeTab="guru" :stats="$stats" />

        <!-- Teachers Interactive DataTable Component -->
        <x-datatable title="Daftar Pendidik, Guru Produktif & Asatidz"
                     subtitle="Data induk guru kejuruan SMK, pengajar kepondokan, dan akun otorisasi SSO."
                     searchPlaceholder="Cari guru, NIP, mapel..."
                     :items="$teachers"
                     :perPage="5"
                     defaultSort="name"
                     exportFilename="daftar-guru-smk.csv">
            <!-- Filter Dropdowns Slot -->
            <x-slot:filters>
                <select x-model="filters.homebase"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kampus</option>
                    <option value="Kampus Putra">Kampus Putra</option>
                    <option value="Kampus Putri">Kampus Putri</option>
                    <option value="Lintas Kampus">Lintas Kampus</option>
                </select>
            </x-slot:filters>

            <!-- Actions Slot -->
            <x-slot:actions>
                <button @click="showAddTeacherModal = true" type="button" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors">
                    <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Tambah Pendidik</span>
                </button>
            </x-slot:actions>

            <!-- Table Header Columns -->
            <x-slot:head>
                <tr>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama Pendidik & Gelar</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('nip')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>NIP / NIY</span>
                            <span class="text-slate-400" x-show="sortColumn === 'nip'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('subject')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Kategori & Mapel Utama</span>
                            <span class="text-slate-400" x-show="sortColumn === 'subject'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Homebase Kampus</th>
                    <th class="px-5 py-3">Jabatan & Penugasan</th>
                    <th class="px-5 py-3">Status</th>
                    <th class="px-5 py-3 text-right">Aksi</th>
                </tr>
            </x-slot:head>

            <!-- Table Body Reactive Rows -->
            <template x-for="t in paginatedItems" :key="t.id || t.nip">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0"
                                 :class="t.gender === 'L' ? 'bg-purple-100 text-purple-700' : 'bg-emerald-100 text-emerald-700'"
                                 x-text="t.name.substring(0, 1)">
                            </div>
                            <div>
                                <p class="font-semibold text-slate-900 leading-snug" x-text="t.name"></p>
                                <p class="text-[11px] text-slate-400 font-mono" x-text="t.sso_account"></p>
                            </div>
                        </div>
                    </td>
                    <td class="px-5 py-3.5 font-mono">
                        <span class="font-semibold text-slate-800" x-text="t.niy"></span>
                        <p class="text-[10px] text-slate-400" x-text="'NIP: ' + t.nip"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <p class="font-medium text-slate-800" x-text="t.subject"></p>
                        <span class="inline-block mt-0.5 px-2 py-0.2 rounded text-[10px] font-semibold bg-slate-100 text-slate-600"
                              x-text="t.type">
                        </span>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="t.homebase === 'Lintas Kampus' ? 'bg-amber-50 text-amber-700 border border-amber-200' : (t.homebase === 'Kampus Putra' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700')"
                              x-text="t.homebase">
                        </span>
                    </td>
                    <td class="px-5 py-3.5 text-slate-700">
                        <p class="font-medium" x-text="t.role"></p>
                        <p class="text-[11px] text-slate-400 font-mono" x-text="t.phone"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
                              x-text="t.status">
                        </span>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                        <div class="flex items-center justify-end gap-1.5">
                            <button type="button" class="p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-slate-100 transition-colors cursor-pointer" title="Jadwal & Penugasan">
                                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                            </button>
                            <button type="button" class="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition-colors cursor-pointer" title="Edit Data">
                                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                </svg>
                            </button>
                        </div>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Tambah Guru -->
        <div x-show="showAddTeacherModal"
             class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center"
             role="dialog"
             aria-modal="true"
             style="display: none;">
            <div @click="showAddTeacherModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"></div>
            <div class="relative bg-white rounded-lg max-w-lg w-full p-6 shadow-2xl border border-slate-200 overflow-hidden z-10">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Tambah Pendidik / Asatidz Baru</h3>
                    <button @click="showAddTeacherModal = false" class="text-slate-400 hover:text-slate-600 p-1">
                        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div class="space-y-4 mt-4 text-xs">
                    <div>
                        <label class="block font-medium text-slate-700 mb-1">Nama Lengkap & Gelar</label>
                        <input type="text" placeholder="Contoh: Muhammad Ali, M.Pd." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">NIY / NIP</label>
                            <input type="text" placeholder="AM-2026-..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Jenis Kelamin</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden">
                                <option value="L">Laki-laki (Ustadz)</option>
                                <option value="P">Perempuan (Ustazah)</option>
                            </select>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Homebase Kampus</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden">
                                <option>Kampus Putra</option>
                                <option>Kampus Putri</option>
                                <option>Lintas Kampus</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">Mata Pelajaran Utama</label>
                            <input type="text" placeholder="Contoh: Pemrograman Mobile" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                    </div>
                </div>
                <div class="mt-6 flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button @click="showAddTeacherModal = false" type="button" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-md text-xs cursor-pointer">
                        Batal
                    </button>
                    <button @click="showAddTeacherModal = false" type="button" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-md text-xs shadow-xs cursor-pointer">
                        Simpan Data Guru
                    </button>
                </div>
            </div>
        </div>
    </div>
</x-layouts.app>
