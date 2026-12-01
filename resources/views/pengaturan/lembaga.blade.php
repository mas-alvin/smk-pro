<x-app-shell
    title="Lembaga & Unit"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Lembaga & Unit'],
    ]"
>
    <div x-data="{ showCampusModal: false }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Lembaga & Unit"
            description="Konfigurasi entitas multi-lokasi Kampus Putra, Kampus Putri, dan unit pendidikan pelaksana."
        />

        <!-- Kampus Multi-Lokasi Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @foreach($campuses as $k)
                <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 space-y-3">
                    <div class="flex items-center justify-between border-b border-slate-100 pb-2.5">
                        <div class="flex items-center gap-2">
                            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                            <h3 class="font-bold text-slate-900 text-sm md:text-base">{{ $k['name'] }}</h3>
                        </div>
                        <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                            {{ $k['code'] }}
                        </span>
                    </div>

                    <div class="text-xs space-y-2 text-slate-600">
                        <p><strong class="text-slate-800">Alamat:</strong> {{ $k['address'] }}</p>
                        <p><strong class="text-slate-800">Penanggung Jawab / Pengasuh:</strong> {{ $k['leader'] }}</p>
                        <p><strong class="text-slate-800">Unit Operasional:</strong> {{ $k['units'] }}</p>
                    </div>

                    <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span class="text-slate-500">Jumlah Populasi: <strong class="text-slate-800">{{ $k['students'] }} Santri</strong></span>
                        <button type="button" @click="showCampusModal = true" class="text-emerald-600 hover:text-emerald-700 font-semibold cursor-pointer">
                            Kelola Lokasi →
                        </button>
                    </div>
                </div>
            @endforeach
        </div>

        <!-- Unit Pendidikan DataTable -->
        <x-datatable title="Unit Pelaksana Pendidikan & Kurikulum"
                     subtitle="Unit kerja otonom yang terdaftar dalam ekosistem sistem informasi terpadu."
                     searchPlaceholder="Cari kode, nama lembaga, kepala sekolah..."
                     :items="$units"
                     :perPage="5"
                     defaultSort="code"
                     exportFilename="unit-pendidikan.csv">
            <x-slot:actions>
                <button type="button" @click="showCampusModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer transition-colors">
                    + Tambah Kampus
                </button>
            </x-slot:actions>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('code')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Kode Unit</span>
                            <span class="text-slate-400" x-show="sortColumn === 'code'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama Lembaga / Satuan Pendidikan</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Jenjang &amp; Karakteristik</th>
                    <th class="px-5 py-3">NPSN / Nomor Statistik</th>
                    <th class="px-5 py-3">Kepala Sekolah / Mudir</th>
                    <th class="px-5 py-3">Status</th>
                </tr>
            </x-slot:head>

            <template x-for="u in paginatedItems" :key="u.code">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5 font-mono font-bold text-slate-700" x-text="u.code"></td>
                    <td class="px-5 py-3.5 font-semibold text-slate-900" x-text="u.name"></td>
                    <td class="px-5 py-3.5 text-slate-700" x-text="u.level"></td>
                    <td class="px-5 py-3.5 font-mono text-slate-600" x-text="u.npsn"></td>
                    <td class="px-5 py-3.5 font-medium text-slate-800" x-text="u.principal"></td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200" x-text="u.status"></span>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Tambah / Kelola Lokasi Kampus -->
        <div x-show="showCampusModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showCampusModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Kelola Lokasi Kampus &amp; Unit</h3>
                    <button type="button" @click="showCampusModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kode Lokasi</label>
                            <input type="text" placeholder="KMP-PUTRA-02" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 font-mono">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Nama Kampus</label>
                            <input type="text" placeholder="Kampus Putra Barat" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Alamat &amp; Penanggung Jawab</label>
                        <input type="text" placeholder="Jl. Pendidikan No. 45 - Ust. Ahmad" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showCampusModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showCampusModal = false; window.showToast('Konfigurasi lokasi kampus berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Lokasi</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
