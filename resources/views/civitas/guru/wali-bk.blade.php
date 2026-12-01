<x-app-shell
    title="Wali Kelas & BK"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Wali Kelas & BK'],
    ]"
>
    <div class="space-y-6">
        <x-page-header
            variant="list"
            title="Wali Kelas & BK"
            description="Penetapan wali kelas dan konselor bimbingan konseling per rombongan belajar."
            :primaryAction="['label' => 'Ubah Penetapan', 'onClick' => '']"
            :secondaryActions="[
                ['label' => 'Direktori Guru', 'href' => route('civitas.guru.index')],
                ['label' => 'Penugasan Kampus', 'href' => route('civitas.guru.penugasan')],
            ]"
        />

        <!-- Wali & BK DataTable -->
        <x-datatable title="Penetapan Wali Kelas & Konselor Bimbingan Konseling (BK)"
                     subtitle="Struktur pendampingan karakter, kedisiplinan, dan monitoring akademik siswa."
                     searchPlaceholder="Cari rombel, wali kelas, BK..."
                     :items="$waliClasses"
                     :perPage="5"
                     defaultSort="class"
                     exportFilename="wali-kelas-dan-bk.csv">
            <x-slot:filters>
                <select x-model="filters.campus"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kampus</option>
                    <option value="Putra">Kampus Putra</option>
                    <option value="Putri">Kampus Putri</option>
                </select>
            </x-slot:filters>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('class')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Rombongan Belajar (Rombel)</span>
                            <span class="text-slate-400" x-show="sortColumn === 'class'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Lokasi Kampus</th>
                    <th @click="sortBy('students')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Jumlah Siswa</span>
                            <span class="text-slate-400" x-show="sortColumn === 'students'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('wali')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Wali Kelas Pengampu</span>
                            <span class="text-slate-400" x-show="sortColumn === 'wali'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Konselor BP / BK</th>
                    <th class="px-5 py-3 text-right">Aksi</th>
                </tr>
            </x-slot:head>

            <template x-for="w in paginatedItems" :key="w.class">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5 font-bold text-slate-900">
                        <div class="flex items-center gap-2">
                            <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span x-text="w.class"></span>
                        </div>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="w.campus === 'Putra' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'"
                              x-text="'Kampus ' + w.campus">
                        </span>
                    </td>
                    <td class="px-5 py-3.5 font-semibold text-slate-800" x-text="w.students + ' Siswa'"></td>
                    <td class="px-5 py-3.5 text-slate-800 font-medium" x-text="w.wali"></td>
                    <td class="px-5 py-3.5 text-slate-700" x-text="w.bk"></td>
                    <td class="px-5 py-3.5 text-right">
                        <button type="button" class="text-xs text-emerald-600 hover:text-emerald-800 font-medium cursor-pointer">
                            Edit
                        </button>
                    </td>
                </tr>
            </template>
        </x-datatable>
    </div>
</x-app-shell>
