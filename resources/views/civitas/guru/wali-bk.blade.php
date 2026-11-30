<x-layouts.app :title="'Wali Kelas & Konselor BK - Manajemen Civitas'">
    <div class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <x-civitas.header activeTab="wali-bk" :stats="$stats" />

        <!-- Wali & BK Container -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Penetapan Wali Kelas & Konselor Bimbingan Konseling (BK)</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Struktur pendampingan karakter, kedisiplinan, dan monitoring akademik santri.</p>
                </div>
                <button type="button" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer">
                    <span>+ Ubah Penetapan</span>
                </button>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Rombongan Belajar (Rombel)</th>
                            <th class="px-5 py-3">Lokasi Kampus</th>
                            <th class="px-5 py-3">Jumlah Siswa</th>
                            <th class="px-5 py-3">Wali Kelas Pengampu</th>
                            <th class="px-5 py-3">Konselor BP / BK</th>
                            <th class="px-5 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        @foreach($waliClasses as $w)
                            <tr class="hover:bg-slate-50/70 transition-colors">
                                <td class="px-5 py-3.5 font-bold text-slate-900">
                                    <div class="flex items-center gap-2">
                                        <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                                        <span>{{ $w['class'] }}</span>
                                    </div>
                                </td>
                                <td class="px-5 py-3.5">
                                    <span class="px-2 py-0.5 rounded text-[10px] font-semibold {{ $w['campus'] === 'Putra' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700' }}">
                                        Kampus {{ $w['campus'] }}
                                    </span>
                                </td>
                                <td class="px-5 py-3.5 font-semibold text-slate-800">
                                    {{ $w['students'] }} Siswa
                                </td>
                                <td class="px-5 py-3.5 text-slate-800 font-medium">
                                    {{ $w['wali'] }}
                                </td>
                                <td class="px-5 py-3.5 text-slate-700">
                                    {{ $w['bk'] }}
                                </td>
                                <td class="px-5 py-3.5 text-right">
                                    <button type="button" class="text-xs text-emerald-600 hover:text-emerald-800 font-medium cursor-pointer">
                                        Edit
                                    </button>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</x-layouts.app>
