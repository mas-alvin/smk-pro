<x-app-shell
    title="Wali Kelas & BK"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Wali Kelas & BK'],
    ]"
>
    <div x-data="{ showWaliModal: false, selectedRow: null }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Wali Kelas & BK"
            description="Penetapan wali kelas dan konselor bimbingan konseling per rombongan belajar."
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

            <x-slot:actions>
                <button type="button" @click="selectedRow = null; showWaliModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer transition-colors">
                    + Ubah Penetapan
                </button>
            </x-slot:actions>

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
                        <button type="button" @click="selectedRow = w; showWaliModal = true" class="text-xs text-emerald-600 hover:text-emerald-800 font-medium cursor-pointer">
                            Edit
                        </button>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Penetapan Wali Kelas & BK -->
        <div x-show="showWaliModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showWaliModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base">Penetapan Wali Kelas &amp; BK</h3>
                        <p class="text-[11px] text-slate-500 mt-0.5" x-text="selectedRow ? ('Rombel: ' + selectedRow.class) : 'Pilih Rombel & Pengampu'"></p>
                    </div>
                    <button type="button" @click="showWaliModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Rombongan Belajar</label>
                        <input type="text" :value="selectedRow?.class || 'XII RPL 1'" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Wali Kelas</label>
                        <input type="text" :value="selectedRow?.wali || ''" placeholder="Ketik nama guru wali kelas..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Konselor BP / BK</label>
                        <input type="text" :value="selectedRow?.bk || ''" placeholder="Ketik nama konselor BK..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showWaliModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showWaliModal = false; window.showToast('Penetapan wali kelas & konselor BK berhasil diperbarui.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Penetapan</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
