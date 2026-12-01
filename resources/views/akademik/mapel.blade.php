<x-app-shell
    title="Mata Pelajaran"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Mata Pelajaran'],
    ]"
>
    <div x-data="{ showMapelModal: false }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Mata Pelajaran"
            description="Struktur kurikulum, muatan kejuruan produktif, beban jam pelajaran, dan koordinator guru."
            :primaryAction="['label' => 'Tambah Mapel', 'onClick' => 'showMapelModal = true']"
            :secondaryActions="[
                ['label' => 'Jadwal Pelajaran', 'href' => route('akademik.jadwal')],
                ['label' => 'Kelas & Rombel', 'href' => route('akademik.rombel')],
            ]"
        />

        <!-- Mapel Interactive DataTable Component -->
        <x-datatable title="Mata Pelajaran & Guru Pengampu"
                     subtitle="Daftar mapel kejuruan produktif dan muatan nasional kurikulum SMK."
                     searchPlaceholder="Cari kode, mapel, guru..."
                     :items="$subjects"
                     :perPage="5"
                     defaultSort="code"
                     exportFilename="daftar-mapel-smk.csv">
            <x-slot:filters>
                <select x-model="filters.type"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kategori</option>
                    <option value="Kejuruan Produktif">Kejuruan Produktif</option>
                    <option value="Muatan Nasional (A)">Muatan Nasional (A)</option>
                    <option value="Muatan Kewilayahan (B)">Muatan Kewilayahan (B)</option>
                </select>
            </x-slot:filters>

            <x-slot:actions>
                <button type="button" @click="showMapelModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors">
                    + Tambah Mapel
                </button>
            </x-slot:actions>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('code')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Kode Mapel</span>
                            <span class="text-slate-400" x-show="sortColumn === 'code'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama Mata Pelajaran</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Kategori</th>
                    <th @click="sortBy('hours')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Beban JP/Minggu</span>
                            <span class="text-slate-400" x-show="sortColumn === 'hours'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Koordinator Guru</th>
                </tr>
            </x-slot:head>

            <template x-for="s in paginatedItems" :key="s.code">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3 font-mono font-bold text-slate-700" x-text="s.code"></td>
                    <td class="px-5 py-3 font-semibold text-slate-900" x-text="s.name"></td>
                    <td class="px-5 py-3">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="s.type === 'Kejuruan Produktif' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-700'"
                              x-text="s.type">
                        </span>
                    </td>
                    <td class="px-5 py-3 font-medium text-slate-800" x-text="s.hours + ' Jam Pelajaran'"></td>
                    <td class="px-5 py-3 text-slate-700 font-medium" x-text="s.lead_teacher"></td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Tambah Mata Pelajaran -->
        <div x-show="showMapelModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showMapelModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Tambah Mata Pelajaran Baru</h3>
                    <button type="button" @click="showMapelModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kode Mapel</label>
                            <input type="text" placeholder="RPL-401" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 font-mono">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Beban JP/Minggu</label>
                            <input type="number" value="6" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Mata Pelajaran</label>
                        <input type="text" placeholder="Contoh: Pemrograman Web & Mobile" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Koordinator Guru</label>
                        <input type="text" placeholder="Contoh: Ahmad Fauzi, S.Kom" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showMapelModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showMapelModal = false; window.showToast('Mata pelajaran berhasil ditambahkan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Mapel</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
