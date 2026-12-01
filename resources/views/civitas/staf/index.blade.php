<x-app-shell
    title="Direktori Staf"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Direktori Staf'],
    ]"
>
    <div x-data="{ showStaffModal: false, selectedStaff: null }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Direktori Staf"
            description="Daftar tenaga kependidikan, tata usaha, tim TI, keamanan gerbang, dan pengelola fasilitas."
            :primaryAction="['label' => 'Tambah Staf', 'onClick' => 'selectedStaff = null; showStaffModal = true']"
            :secondaryActions="[
                ['label' => 'Direktori Guru', 'href' => route('civitas.guru.index')],
            ]"
        />

        <!-- Staf Interactive DataTable Component -->
        <x-datatable title="Daftar Tenaga Kependidikan, Tim IT & Pengurus Asrama"
                     subtitle="Pengelolaan hak akses SSO, penugasan operasional gerbang RFID, dan pengasuhan pondok."
                     searchPlaceholder="Cari nama, jabatan, unit..."
                     :items="$staffMembers"
                     :perPage="5"
                     defaultSort="name"
                     exportFilename="daftar-staf-smk.csv">
            <!-- Filter Dropdowns Slot -->
            <x-slot:filters>
                <select x-model="filters.unit"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Unit</option>
                    <option value="Administrasi Pusat">Administrasi Pusat</option>
                    <option value="Pusat Data & Jaringan">Pusat Data & Jaringan</option>
                    <option value="Bidang Akademik">Bidang Akademik</option>
                    <option value="Satpam & Keamanan Gerbang">Keamanan Gerbang</option>
                    <option value="Pengurus Kepondokan">Pengurus Kepondokan</option>
                </select>
            </x-slot:filters>

            <!-- Actions Slot -->
            <x-slot:actions>
                <button type="button" @click="selectedStaff = null; showStaffModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors">
                    <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Tambah Staf</span>
                </button>
            </x-slot:actions>

            <!-- Table Header Columns -->
            <x-slot:head>
                <tr>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama Pegawai & Kontak</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('position')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Jabatan & Posisi</span>
                            <span class="text-slate-400" x-show="sortColumn === 'position'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Unit / Bidang Kerja</th>
                    <th class="px-5 py-3">Role Otorisasi SSO</th>
                    <th class="px-5 py-3">Lokasi Tugas</th>
                    <th class="px-5 py-3">Status</th>
                    <th class="px-5 py-3 text-right">Aksi</th>
                </tr>
            </x-slot:head>

            <!-- Table Body Reactive Rows -->
            <template x-for="st in paginatedItems" :key="st.id || st.name">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xs shrink-0"
                                 x-text="st.name.substring(0, 1)">
                            </div>
                            <div>
                                <p class="font-semibold text-slate-900 leading-snug" x-text="st.name"></p>
                                <p class="text-[11px] text-slate-400 font-mono" x-text="st.phone"></p>
                            </div>
                        </div>
                    </td>
                    <td class="px-5 py-3.5 font-medium text-slate-800" x-text="st.position"></td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700" x-text="st.unit"></span>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200" x-text="st.role"></span>
                    </td>
                    <td class="px-5 py-3.5 text-slate-700" x-text="st.campus"></td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700" x-text="st.status"></span>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                        <button type="button" @click="selectedStaff = st; showStaffModal = true" class="text-xs text-blue-600 hover:text-blue-800 font-medium cursor-pointer">
                            Edit
                        </button>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Tambah / Edit Staf -->
        <div x-show="showStaffModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showStaffModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base" x-text="selectedStaff ? ('Edit Staf: ' + selectedStaff.name) : 'Tambah Tenaga Kependidikan / Staf'"></h3>
                    <button type="button" @click="showStaffModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Lengkap Staf</label>
                        <input type="text" :value="selectedStaff?.name || ''" placeholder="Masukkan nama lengkap..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Jabatan</label>
                            <input type="text" :value="selectedStaff?.position || ''" placeholder="Contoh: Satpam Gerbang / TU" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Unit Kerja</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Administrasi Pusat</option>
                                <option>Satpam &amp; Keamanan Gerbang</option>
                                <option>Pembina Asrama &amp; Kos</option>
                                <option>Pusat Data &amp; Jaringan</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showStaffModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showStaffModal = false; window.showToast('Data staf berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Staf</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
