<x-layouts.app :title="'Mutasi Siswa & Tracer Alumni - Manajemen Civitas'">
    <div class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <x-civitas.header activeTab="mutasi" :stats="$stats" />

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

        <!-- Mutasi Siswa Table Container -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Riwayat Mutasi Siswa (Masuk & Keluar)</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Pencatatan surat pindah sekolah resmi, berkas Dapodik, dan validasi tanggungan.</p>
                </div>
                <button type="button" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer">
                    <span>+ Pengajuan Mutasi</span>
                </button>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Nama Siswa</th>
                            <th class="px-5 py-3">Jenis Mutasi</th>
                            <th class="px-5 py-3">Tanggal Pengesahan</th>
                            <th class="px-5 py-3">Asal / Tujuan Lembaga</th>
                            <th class="px-5 py-3">Kelas & Penempatan</th>
                            <th class="px-5 py-3">Status Verifikasi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        @foreach($mutations as $m)
                            <tr class="hover:bg-slate-50/70 transition-colors">
                                <td class="px-5 py-3.5 font-semibold text-slate-900">
                                    {{ $m['name'] }}
                                </td>
                                <td class="px-5 py-3.5">
                                    <span class="px-2 py-0.5 rounded text-[10px] font-semibold {{ $m['type'] === 'Mutasi Masuk' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200' }}">
                                        {{ $m['type'] }}
                                    </span>
                                </td>
                                <td class="px-5 py-3.5 text-slate-600 font-medium">
                                    {{ $m['date'] }}
                                </td>
                                <td class="px-5 py-3.5 text-slate-700">
                                    {{ $m['from_to'] }}
                                </td>
                                <td class="px-5 py-3.5 font-medium text-slate-800">
                                    {{ $m['target_class'] }}
                                </td>
                                <td class="px-5 py-3.5">
                                    <span class="px-2 py-0.5 rounded text-[10px] font-semibold {{ str_contains($m['status'], 'Terverifikasi') || str_contains($m['status'], 'Selesai') ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700' }}">
                                        {{ $m['status'] }}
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
