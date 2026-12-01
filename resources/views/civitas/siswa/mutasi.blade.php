@php
    $terms = config('institution.terms');
@endphp

<x-app-shell
    title="Mutasi & Alumni"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Mutasi & Alumni'],
    ]"
>
    <div x-data="{ showMutasiModal: false }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Mutasi & Alumni"
            description="Catatan perpindahan {{ strtolower($terms['student']) }}, kelulusan, dan penelusuran tracer study alumni."
        />

        <!-- Alumni Tracer Highlight Banner -->
        <div class="bg-white rounded-lg border border-slate-200/90 p-5 shadow-2xs">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Tracer Study & Rekapitulasi Alumni Lulusan</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Penelusuran keterserapan alumni di dunia kerja (IDUKA), perguruan tinggi, dan wirausaha.</p>
                </div>
                <span class="px-2.5 py-1 text-xs font-semibold rounded-md bg-purple-50 text-purple-700 border border-purple-200 self-start sm:self-auto">
                    Total 168 Alumni (Angkatan 2025)
                </span>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div class="bg-slate-50/80 p-4 rounded-lg border border-slate-200/80">
                    <div class="flex items-center justify-between">
                        <span class="text-xs font-semibold text-slate-700">Bekerja di Industri (IDUKA)</span>
                        <span class="font-bold text-emerald-600 text-sm">54%</span>
                    </div>
                    <div class="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden">
                        <div class="bg-emerald-500 h-full rounded-full" style="width: 54%"></div>
                    </div>
                    <p class="text-[11px] text-slate-500 mt-2">Software House, ISP Regional, Pabrik Konveksi</p>
                </div>

                <div class="bg-slate-50/80 p-4 rounded-lg border border-slate-200/80">
                    <div class="flex items-center justify-between">
                        <span class="text-xs font-semibold text-slate-700">Melanjutkan Kuliah (PTN/PTS)</span>
                        <span class="font-bold text-blue-600 text-sm">32%</span>
                    </div>
                    <div class="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden">
                        <div class="bg-blue-500 h-full rounded-full" style="width: 32%"></div>
                    </div>
                    <p class="text-[11px] text-slate-500 mt-2">Teknik Informatika, Pendidikan Vokasi, Syariah</p>
                </div>

                <div class="bg-slate-50/80 p-4 rounded-lg border border-slate-200/80">
                    <div class="flex items-center justify-between">
                        <span class="text-xs font-semibold text-slate-700">Wirausaha Mandiri</span>
                        <span class="font-bold text-purple-600 text-sm">14%</span>
                    </div>
                    <div class="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden">
                        <div class="bg-purple-500 h-full rounded-full" style="width: 14%"></div>
                    </div>
                    <p class="text-[11px] text-slate-500 mt-2">Studio Kreatif, Service Jaringan, Butik Busana</p>
                </div>
            </div>
        </div>

        <!-- Mutasi Siswa Interactive DataTable -->
        <x-datatable title="Riwayat Mutasi Siswa (Masuk & Keluar)"
                     subtitle="Pencatatan surat pindah sekolah resmi, berkas Dapodik, dan validasi tanggungan."
                     searchPlaceholder="Cari nama, jenis mutasi, lembaga..."
                     :items="$mutations"
                     :perPage="5"
                     defaultSort="name"
                     exportFilename="riwayat-mutasi-siswa.csv">
            <x-slot:filters>
                <select x-model="filters.type"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Jenis</option>
                    <option value="Mutasi Masuk">Mutasi Masuk</option>
                    <option value="Mutasi Keluar">Mutasi Keluar</option>
                </select>
            </x-slot:filters>

            <x-slot:actions>
                <button type="button" @click="showMutasiModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer transition-colors">
                    + Catat Mutasi
                </button>
            </x-slot:actions>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama Siswa</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Jenis Mutasi</th>
                    <th class="px-5 py-3">Tanggal Pengesahan</th>
                    <th class="px-5 py-3">Asal / Tujuan Lembaga</th>
                    <th class="px-5 py-3">Kelas &amp; Penempatan</th>
                    <th class="px-5 py-3">Status Verifikasi</th>
                </tr>
            </x-slot:head>

            <template x-for="m in paginatedItems" :key="m.name + '-' + m.date">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5 font-semibold text-slate-900" x-text="m.name"></td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="m.type === 'Mutasi Masuk' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'"
                              x-text="m.type">
                        </span>
                    </td>
                    <td class="px-5 py-3.5 text-slate-600 font-medium" x-text="m.date"></td>
                    <td class="px-5 py-3.5 text-slate-700" x-text="m.from_to"></td>
                    <td class="px-5 py-3.5 font-medium text-slate-800" x-text="m.target_class"></td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="(m.status.includes('Terverifikasi') || m.status.includes('Selesai')) ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
                              x-text="m.status">
                        </span>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Catat Mutasi -->
        <div x-show="showMutasiModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showMutasiModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Catat Mutasi Siswa</h3>
                    <button type="button" @click="showMutasiModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Siswa</label>
                        <input type="text" placeholder="Ketik nama siswa..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Jenis Mutasi</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Mutasi Masuk</option>
                                <option>Mutasi Keluar</option>
                                <option>Lulus / Alumni</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Tanggal Pengesahan</label>
                            <input type="date" value="2026-12-01" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Asal / Tujuan Lembaga</label>
                        <input type="text" placeholder="Nama sekolah asal atau tujuan..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showMutasiModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showMutasiModal = false; window.showToast('Catatan mutasi siswa berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Mutasi</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
