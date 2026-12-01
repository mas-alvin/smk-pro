<x-app-shell
    title="Presensi Guru & Staf"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Monitoring Presensi', 'href' => route('presensi.index')],
        ['label' => 'Presensi Guru & Staf'],
    ]"
>
    <div x-data="{ showKoreksiGuru: false, selectedTeacher: '' }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Presensi Guru & Staf Multi-Lokasi"
            description="Evaluasi kehadiran guru di Kampus Putra maupun Kampus Putri. Guru wajib tap gerbang sebelum membuka & mengisi jurnal mata pelajaran."
        />

        <!-- Callout Multi-Lokasi -->
        <div class="bg-blue-50/70 border border-blue-200 rounded-lg p-3.5 flex items-start gap-3 text-xs text-blue-900">
            <span class="px-2 py-0.5 bg-blue-600 text-white rounded font-bold text-[10px] shrink-0 mt-0.5">MULTI-LOKASI</span>
            <p class="leading-relaxed">
                Guru dengan 2 penugasan (contoh: <strong>Ahmad Fauzi, S.Kom</strong> di Kampus Putra dan Putri) memiliki evaluasi terpisah per lokasi agar sesuai jadwal mengajar masing-masing kampus.
            </p>
        </div>

        <!-- 4 KPI Stat Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="TOTAL PENUGASAN HARI INI" value="34" unit="Tugas" subtitle="Putra & Putri digabung" color="blue">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
            </x-stat-card>
            <x-stat-card title="TERKONFIRMASI HADIR" value="29" unit="Tugas" subtitle="Tap RFID sesuai kampus tugas" color="emerald">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
            </x-stat-card>
            <x-stat-card title="BELUM TAP (PENDING)" value="3" unit="Tugas" subtitle="Menunggu jam masuk lokasi" color="orange">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="DINAS / TUGAS LUAR" value="2" unit="Tugas" subtitle="Disetujui via E-Perizinan" color="purple">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </x-stat-card>
        </div>

        <!-- Static HTML Table -->
        <div data-static-table data-per-page="5" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Kehadiran Guru &amp; Staf per Penugasan Kampus</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Guru yang sudah tap gerbang langsung diizinkan mengisi jurnal &amp; menarik absensi siswa per mata pelajaran.</p>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                    <input type="text" data-static-search placeholder="Cari nama guru, NIP, mapel..." class="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs w-full sm:w-48">
                    <select data-static-filter="campus" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Lokasi</option>
                        <option value="Putra">Kampus Putra</option>
                        <option value="Putri">Kampus Putri</option>
                    </select>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Guru / Staf &amp; NIP</th>
                            <th class="px-5 py-3">Lokasi Tugas</th>
                            <th class="px-5 py-3">Jadwal Mengajar</th>
                            <th class="px-5 py-3">Tap Gerbang</th>
                            <th class="px-5 py-3">Status</th>
                            <th class="px-5 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr data-static-row data-campus="Putra" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Ahmad Fauzi, S.Kom</div><div class="text-[11px] text-slate-400 font-mono">198804152015051001 &bull; Kaprog RPL</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">Kampus Putra</span></td>
                            <td class="px-5 py-3.5">07:30 – 09:45 WIB (XII RPL 1)</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">06:38:10 WIB</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Hadir • Jurnal Aktif</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedTeacher = 'Ahmad Fauzi, S.Kom (Putra)'; showKoreksiGuru = true" class="text-emerald-700 font-semibold cursor-pointer">Koreksi →</button></td>
                        </tr>
                        <tr data-static-row data-campus="Putri" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Ahmad Fauzi, S.Kom</div><div class="text-[11px] text-slate-400 font-mono">198804152015051001 &bull; Pembimbing TKJ</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Kampus Putri</span></td>
                            <td class="px-5 py-3.5">13:00 – 14:30 WIB (XI TB 1)</td>
                            <td class="px-5 py-3.5 font-mono text-slate-400">-</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">Menunggu Tap Siang</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedTeacher = 'Ahmad Fauzi, S.Kom (Putri)'; showKoreksiGuru = true" class="text-emerald-700 font-semibold cursor-pointer">Koreksi →</button></td>
                        </tr>
                        <tr data-static-row data-campus="Putri" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Nur Lailatul, S.Pd</div><div class="text-[11px] text-slate-400 font-mono">199208152019032003 &bull; Bahasa Inggris</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Kampus Putri</span></td>
                            <td class="px-5 py-3.5">07:30 – 09:00 WIB (X TB 1)</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">06:48:30 WIB</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Hadir Tepat Waktu</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedTeacher = 'Nur Lailatul, S.Pd'; showKoreksiGuru = true" class="text-emerald-700 font-semibold cursor-pointer">Koreksi →</button></td>
                        </tr>
                        <tr data-static-row data-campus="Putra" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Budi Santoso, S.T</div><div class="text-[11px] text-slate-400 font-mono">198508192014011002 &bull; Kaprog TKJ</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">Kampus Putra</span></td>
                            <td class="px-5 py-3.5">07:30 – 11:00 WIB (XI TKJ 2)</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">06:42:05 WIB</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Hadir Tepat Waktu</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedTeacher = 'Budi Santoso, S.T'; showKoreksiGuru = true" class="text-emerald-700 font-semibold cursor-pointer">Koreksi →</button></td>
                        </tr>
                        <tr data-static-row data-campus="Putra" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Siti Aminah, M.Kom</div><div class="text-[11px] text-slate-400 font-mono">199002112016032004 &bull; Wali Kelas XI RPL 1</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">Kampus Putra</span></td>
                            <td class="px-5 py-3.5">10:00 – 12:15 WIB (XI RPL 1)</td>
                            <td class="px-5 py-3.5 font-mono text-purple-700">DINAS LUAR</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Tugas Luar (LKS)</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedTeacher = 'Siti Aminah, M.Kom'; showKoreksiGuru = true" class="text-emerald-700 font-semibold cursor-pointer">Koreksi →</button></td>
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

        <!-- Modal Koreksi Kehadiran Guru -->
        <div x-show="showKoreksiGuru" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showKoreksiGuru = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs space-y-4">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm">Koreksi Kehadiran Penugasan Guru</h3>
                        <p class="text-[11px] text-slate-500" x-text="selectedTeacher"></p>
                    </div>
                    <button type="button" @click="showKoreksiGuru = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Status Penugasan</label>
                        <select class="w-full border border-slate-200 rounded-md px-3 py-2">
                            <option>Hadir (Tap Manual Kampus)</option>
                            <option>Tugas Dinas Luar / Pendamping Lomba</option>
                            <option>Izin / Sakit</option>
                        </select>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Catatan Audit</label>
                        <input type="text" placeholder="Contoh: Penggantian jam mengajar kampus putri..." class="w-full border border-slate-200 rounded-md px-3 py-2">
                    </div>
                </div>
                <div class="pt-3 border-t border-slate-100 flex justify-end gap-2">
                    <button type="button" @click="showKoreksiGuru = false" class="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showKoreksiGuru = false; window.showToast('Koreksi presensi guru berhasil disimpan.')" class="px-3.5 py-1.5 bg-emerald-600 text-white rounded-md font-semibold cursor-pointer">Simpan Perubahan</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
