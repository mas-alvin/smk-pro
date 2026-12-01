<x-app-shell
    title="Lembaga & Unit"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Lembaga & Unit'],
    ]"
>
    <div class="space-y-6">
        <x-page-header
            variant="list"
            title="Lembaga & Unit"
            description="Konfigurasi entitas multi-lokasi Kampus Putra, Kampus Putri, dan unit pendidikan pelaksana."
            :primaryAction="['label' => 'Tambah Kampus', 'onClick' => '']"
            :secondaryActions="[
                ['label' => 'Pengaturan Sistem', 'href' => route('pengaturan.setting')],
            ]"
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
                        <button type="button" class="text-emerald-600 hover:text-emerald-700 font-semibold cursor-pointer">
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
    </div>
</x-app-shell>
