<x-app-shell
    title="Mata Pelajaran"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Mata Pelajaran'],
    ]"
>
    <div class="space-y-6">
        <x-page-header
            variant="list"
            title="Mata Pelajaran"
            description="Struktur kurikulum, muatan kejuruan produktif, beban jam pelajaran, dan koordinator guru."
            :primaryAction="['label' => 'Tambah Mapel', 'onClick' => '']"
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
                <button type="button" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors">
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
    </div>
</x-app-shell>
