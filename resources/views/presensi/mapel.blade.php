<x-app-shell
    title="Absensi & Jurnal Mapel"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Monitoring Presensi', 'href' => route('presensi.index')],
        ['label' => 'Absensi & Jurnal Mapel'],
    ]"
>
    <div class="space-y-6">
        <x-page-header
            variant="list"
            title="Absensi & Jurnal Mata Pelajaran"
            description="Pilih mata pelajaran untuk membuka matriks 16 rencana tatap muka, lalu klik pertemuan untuk menarik data tap gerbang siswa."
        />

        <!-- 4 KPI Stat Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="MATA PELAJARAN AKTIF" value="18" unit="Mapel" subtitle="Semester Ganjil 2026/2027" color="blue">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
            </x-stat-card>
            <x-stat-card title="RATA-RATA REALISASI TM" value="71.8%" subtitle="Target 16 Tatap Muka / Semester" color="emerald">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            </x-stat-card>
            <x-stat-card title="GURU SUDAH TAP GERBANG" value="26" unit="Guru" subtitle="Siap mengisi jurnal mapel hari ini" color="purple">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
            </x-stat-card>
            <x-stat-card title="TINGKAT KEHADIRAN SISWA" value="95.4%" subtitle="Tersinkron tap gerbang & otomatis" color="orange">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            </x-stat-card>
        </div>

        <!-- Level 1 Tabel Daftar Mata Pelajaran -->
        <div data-static-table data-per-page="5" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Daftar Mata Pelajaran &amp; Realisasi Pertemuan</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Klik nama mata pelajaran atau tombol aksi untuk melihat matriks pertemuan P1–P16.</p>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                    <input type="text" data-static-search placeholder="Cari mapel, guru, kelas..." class="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs w-full sm:w-52">
                    <select data-static-filter="campus" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Kampus</option>
                        <option value="Putra">Kampus Putra</option>
                        <option value="Putri">Kampus Putri</option>
                    </select>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">No</th>
                            <th class="px-5 py-3">Mata Pelajaran</th>
                            <th class="px-5 py-3">Kelas</th>
                            <th class="px-5 py-3">Guru Pengampu</th>
                            <th class="px-5 py-3 text-center">RTM</th>
                            <th class="px-5 py-3">Realisasi</th>
                            <th class="px-5 py-3 text-center">Peserta</th>
                            <th class="px-5 py-3 text-right">Buka</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr data-static-row data-campus="Putra" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 text-slate-400 font-mono">1</td>
                            <td class="px-5 py-3.5"><a href="{{ route('presensi.mapel.show', 'MKB-RPL-01') }}" class="font-bold text-blue-600 hover:text-blue-800 hover:underline">MKB-RPL-01 &mdash; Pemrograman Web &amp; Mobile</a><p class="text-[11px] text-slate-400">Kejuruan RPL &bull; 6 JP</p></td>
                            <td class="px-5 py-3.5 font-semibold text-slate-800">XII RPL 1</td>
                            <td class="px-5 py-3.5">Ahmad Fauzi, S.Kom</td>
                            <td class="px-5 py-3.5 text-center"><span class="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 font-mono font-bold text-[11px]">16</span></td>
                            <td class="px-5 py-3.5 min-w-[140px]"><div class="flex items-center justify-between text-[11px] font-semibold mb-1"><span>12 TM</span><span class="text-emerald-700">75%</span></div><div class="w-full bg-slate-200 h-2 rounded-full overflow-hidden"><div class="bg-emerald-500 h-full" style="width: 75%"></div></div></td>
                            <td class="px-5 py-3.5 text-center"><span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[11px]">32</span></td>
                            <td class="px-5 py-3.5 text-right"><a href="{{ route('presensi.mapel.show', 'MKB-RPL-01') }}" class="inline-flex items-center justify-center w-7 h-7 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold">+</a></td>
                        </tr>
                        <tr data-static-row data-campus="Putra" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 text-slate-400 font-mono">2</td>
                            <td class="px-5 py-3.5"><a href="{{ route('presensi.mapel.show', 'MKB-RPL-02') }}" class="font-bold text-blue-600 hover:text-blue-800 hover:underline">MKB-RPL-02 &mdash; Basis Data &amp; SQL</a><p class="text-[11px] text-slate-400">Kejuruan RPL &bull; 4 JP</p></td>
                            <td class="px-5 py-3.5 font-semibold text-slate-800">XI RPL 1</td>
                            <td class="px-5 py-3.5">Siti Aminah, M.Kom</td>
                            <td class="px-5 py-3.5 text-center"><span class="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 font-mono font-bold text-[11px]">16</span></td>
                            <td class="px-5 py-3.5 min-w-[140px]"><div class="flex items-center justify-between text-[11px] font-semibold mb-1"><span>11 TM</span><span class="text-emerald-700">68.8%</span></div><div class="w-full bg-slate-200 h-2 rounded-full overflow-hidden"><div class="bg-emerald-500 h-full" style="width: 68.8%"></div></div></td>
                            <td class="px-5 py-3.5 text-center"><span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[11px]">30</span></td>
                            <td class="px-5 py-3.5 text-right"><a href="{{ route('presensi.mapel.show', 'MKB-RPL-02') }}" class="inline-flex items-center justify-center w-7 h-7 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold">+</a></td>
                        </tr>
                        <tr data-static-row data-campus="Putra" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 text-slate-400 font-mono">3</td>
                            <td class="px-5 py-3.5"><a href="{{ route('presensi.mapel.show', 'MKB-TKJ-01') }}" class="font-bold text-blue-600 hover:text-blue-800 hover:underline">MKB-TKJ-01 &mdash; Administrasi Sistem Jaringan</a><p class="text-[11px] text-slate-400">Kejuruan TKJ &bull; 6 JP</p></td>
                            <td class="px-5 py-3.5 font-semibold text-slate-800">XI TKJ 2</td>
                            <td class="px-5 py-3.5">Budi Santoso, S.T</td>
                            <td class="px-5 py-3.5 text-center"><span class="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 font-mono font-bold text-[11px]">16</span></td>
                            <td class="px-5 py-3.5 min-w-[140px]"><div class="flex items-center justify-between text-[11px] font-semibold mb-1"><span>12 TM</span><span class="text-emerald-700">75%</span></div><div class="w-full bg-slate-200 h-2 rounded-full overflow-hidden"><div class="bg-emerald-500 h-full" style="width: 75%"></div></div></td>
                            <td class="px-5 py-3.5 text-center"><span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[11px]">28</span></td>
                            <td class="px-5 py-3.5 text-right"><a href="{{ route('presensi.mapel.show', 'MKB-TKJ-01') }}" class="inline-flex items-center justify-center w-7 h-7 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold">+</a></td>
                        </tr>
                        <tr data-static-row data-campus="Putri" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 text-slate-400 font-mono">4</td>
                            <td class="px-5 py-3.5"><a href="{{ route('presensi.mapel.show', 'MKB-TB-01') }}" class="font-bold text-blue-600 hover:text-blue-800 hover:underline">MKB-TB-01 &mdash; Pembuatan Busana Industri</a><p class="text-[11px] text-slate-400">Tata Busana Putri &bull; 6 JP</p></td>
                            <td class="px-5 py-3.5 font-semibold text-slate-800">XI TB 1</td>
                            <td class="px-5 py-3.5">Nur Lailatul, S.Pd</td>
                            <td class="px-5 py-3.5 text-center"><span class="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 font-mono font-bold text-[11px]">16</span></td>
                            <td class="px-5 py-3.5 min-w-[140px]"><div class="flex items-center justify-between text-[11px] font-semibold mb-1"><span>11 TM</span><span class="text-emerald-700">68.8%</span></div><div class="w-full bg-slate-200 h-2 rounded-full overflow-hidden"><div class="bg-emerald-500 h-full" style="width: 68.8%"></div></div></td>
                            <td class="px-5 py-3.5 text-center"><span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[11px]">25</span></td>
                            <td class="px-5 py-3.5 text-right"><a href="{{ route('presensi.mapel.show', 'MKB-TB-01') }}" class="inline-flex items-center justify-center w-7 h-7 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold">+</a></td>
                        </tr>
                        <tr data-static-row data-campus="Putra" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 text-slate-400 font-mono">5</td>
                            <td class="px-5 py-3.5"><a href="{{ route('presensi.mapel.show', 'UMUM-01') }}" class="font-bold text-blue-600 hover:text-blue-800 hover:underline">UMUM-01 &mdash; Matematika Terapan</a><p class="text-[11px] text-slate-400">Muatan Nasional &bull; 4 JP</p></td>
                            <td class="px-5 py-3.5 font-semibold text-slate-800">X TKJ 1</td>
                            <td class="px-5 py-3.5">Agus Priyono, M.Si</td>
                            <td class="px-5 py-3.5 text-center"><span class="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 font-mono font-bold text-[11px]">16</span></td>
                            <td class="px-5 py-3.5 min-w-[140px]"><div class="flex items-center justify-between text-[11px] font-semibold mb-1"><span>12 TM</span><span class="text-emerald-700">75%</span></div><div class="w-full bg-slate-200 h-2 rounded-full overflow-hidden"><div class="bg-emerald-500 h-full" style="width: 75%"></div></div></td>
                            <td class="px-5 py-3.5 text-center"><span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[11px]">30</span></td>
                            <td class="px-5 py-3.5 text-right"><a href="{{ route('presensi.mapel.show', 'UMUM-01') }}" class="inline-flex items-center justify-center w-7 h-7 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold">+</a></td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <p data-static-summary class="text-slate-500">Menampilkan 1 sampai 5 dari 5 total entri</p>
                <div class="flex items-center gap-1.5">
                    <button type="button" data-static-prev class="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">Sebelumnya</button>
                    <button type="button" data-static-next class="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">Selanjutnya</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
