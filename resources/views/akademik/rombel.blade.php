<x-app-shell
    title="Kelas & Rombel"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Kelas & Rombel'],
    ]"
>
    <div x-data="{ showRombelModal: false }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Kelas & Rombel"
            description="Daftar rombongan belajar aktif, penunjukan wali kelas, dan kapasitas siswa."
            :primaryAction="['label' => 'Tambah Rombel', 'onClick' => 'showRombelModal = true']"
            :secondaryActions="[
                ['label' => 'Jadwal Pelajaran', 'href' => route('akademik.jadwal')],
                ['label' => 'Mata Pelajaran', 'href' => route('akademik.mapel')],
            ]"
        />

        <!-- Rombel Interactive DataTable Component -->
        <x-datatable title="Daftar Rombongan Belajar (Rombel)"
                     subtitle="Daftar kelas aktif, penunjukan Wali Kelas, dan kapasitas siswa."
                     searchPlaceholder="Cari kelas, wali kelas..."
                     :items="$classes"
                     :perPage="5"
                     defaultSort="name"
                     exportFilename="daftar-rombel-smk.csv">
            <x-slot:filters>
                <select x-model="filters.campus"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kampus</option>
                    <option value="Putra">Kampus Putra</option>
                    <option value="Putri">Kampus Putri</option>
                </select>
            </x-slot:filters>

            <x-slot:actions>
                <button type="button" @click="showRombelModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors">
                    + Tambah Rombel
                </button>
            </x-slot:actions>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Kode & Nama Kelas</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Lokasi Kampus</th>
                    <th @click="sortBy('homeroom')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Wali Kelas</span>
                            <span class="text-slate-400" x-show="sortColumn === 'homeroom'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('students_count')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Jumlah Siswa</span>
                            <span class="text-slate-400" x-show="sortColumn === 'students_count'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3 text-right">Aksi</th>
                </tr>
            </x-slot:head>

            <template x-for="c in paginatedItems" :key="c.code">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3 font-semibold text-slate-800">
                        <div class="flex items-center gap-2">
                            <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span x-text="c.name"></span>
                            <span class="text-[10px] text-slate-400 font-mono" x-text="'(' + c.code + ')'"></span>
                        </div>
                    </td>
                    <td class="px-5 py-3">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="c.campus === 'Putra' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'"
                              x-text="'Kampus ' + c.campus">
                        </span>
                    </td>
                    <td class="px-5 py-3 font-medium text-slate-700" x-text="c.homeroom"></td>
                    <td class="px-5 py-3 font-bold text-slate-800" x-text="c.students_count + ' Siswa'"></td>
                    <td class="px-5 py-3 text-right">
                        <button type="button" @click="showRombelModal = true" class="text-emerald-600 hover:text-emerald-700 font-semibold text-xs cursor-pointer">
                            Plotting Siswa →
                        </button>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Tambah Rombel -->
        <div x-show="showRombelModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showRombelModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Kelola Kelas &amp; Rombel</h3>
                    <button type="button" @click="showRombelModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kode Rombel</label>
                            <input type="text" placeholder="XII-RPL-1" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 font-mono">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Lokasi Kampus</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Kampus Putra</option>
                                <option>Kampus Putri</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Kelas &amp; Wali Kelas</label>
                        <input type="text" placeholder="Contoh: XII RPL 1 - Ahmad Fauzi, S.Kom" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showRombelModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showRombelModal = false; window.showToast('Data kelas & rombel berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Rombel</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
