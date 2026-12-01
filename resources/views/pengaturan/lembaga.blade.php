<x-layouts.app :title="'Lembaga & Unit Kerja - Pengaturan Master'">
    <div class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 rounded-lg bg-gradient-to-tr from-slate-700 to-slate-900 text-white flex items-center justify-center shrink-0 shadow-xs border border-slate-600/30">
                    <svg class="w-5 h-5 text-slate-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                </div>
                <div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <h2 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Lembaga, Multi-Kampus & Unit Kerja</h2>
                        <span class="text-[10px] font-mono px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-300 rounded-md font-semibold">
                            Master Organisasi
                        </span>
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">
                        Konfigurasi entitas multi-lokasi Kampus Putra, Kampus Putri, dan unit pelaksana pendidikan di bawah Yayasan.
                    </p>
                </div>
            </div>

            <button type="button" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-colors self-start lg:self-auto">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                <span>Tambah Lokasi Kampus</span>
            </button>
        </div>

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

        <!-- Unit Pendidikan Table Container -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Unit Pelaksana Pendidikan & Kurikulum</h3>
                    <p class="text-xs text-slate-500">Unit kerja otonom yang terdaftar dalam ekosistem sistem informasi terpadu.</p>
                </div>
                <button type="button" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-semibold cursor-pointer">
                    + Unit Baru
                </button>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px]">
                        <tr>
                            <th class="px-5 py-3">Kode Unit</th>
                            <th class="px-5 py-3">Nama Lembaga / Satuan Pendidikan</th>
                            <th class="px-5 py-3">Jenjang & Karakteristik</th>
                            <th class="px-5 py-3">NPSN / Nomor Statistik</th>
                            <th class="px-5 py-3">Kepala Sekolah / Mudir</th>
                            <th class="px-5 py-3">Status</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        @foreach($units as $u)
                            <tr class="hover:bg-slate-50/70 transition-colors">
                                <td class="px-5 py-3.5 font-mono font-bold text-slate-700">{{ $u['code'] }}</td>
                                <td class="px-5 py-3.5 font-semibold text-slate-900">{{ $u['name'] }}</td>
                                <td class="px-5 py-3.5 text-slate-700">{{ $u['level'] }}</td>
                                <td class="px-5 py-3.5 font-mono text-slate-600">{{ $u['npsn'] }}</td>
                                <td class="px-5 py-3.5 font-medium text-slate-800">{{ $u['principal'] }}</td>
                                <td class="px-5 py-3.5">
                                    <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        {{ $u['status'] }}
                                    </span>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</x-layouts.app>
