<x-app-shell
    title="Pertemuan ke-{{ $meetingNumber }} — {{ $code }}"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Absensi & Jurnal Mapel', 'href' => route('presensi.mapel')],
        ['label' => $code, 'href' => route('presensi.mapel.show', $code)],
        ['label' => 'Pertemuan ke-' . $meetingNumber],
    ]"
>
    <div id="subject-attendance-root" class="space-y-6">
        <x-page-header
            variant="detail"
            :backHref="route('presensi.mapel.show', $code)"
            backTooltip="Kembali ke matriks pertemuan"
            title="Pertemuan ke-{{ $meetingNumber }} &bull; {{ $code }}"
            description="Validasi kehadiran siswa berdasarkan riwayat tap gerbang hari ini. Siswa yang tidak melakukan tap otomatis terisi Alpa sampai diubah guru."
        />

        <!-- Banner Status Tap Gerbang Guru + Sinkronisasi -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
            <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div class="flex items-start gap-3">
                    <div class="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">AF</div>
                    <div class="space-y-1 min-w-0">
                        <div class="flex items-center gap-2 flex-wrap">
                            <h2 class="font-bold text-slate-900 text-sm">Ahmad Fauzi, S.Kom</h2>
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                Guru Sudah Tap Gerbang &bull; 06:38:10 WIB
                            </span>
                        </div>
                        <p class="text-xs text-slate-500">XII RPL 1 (Lab Komputer RPL 1) &bull; GATE-PUTRA-01 &bull; Pertemuan ke-{{ $meetingNumber }}</p>
                    </div>
                </div>

                <button type="button" data-sync-gate-btn class="w-full lg:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer">
                    <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                    <span>Ambil Data Tap Gerbang Hari Ini</span>
                </button>
            </div>

            <div class="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                <p><strong>Sinkronisasi Otomatis:</strong> Siswa yang tap gerbang terisi <em>Hadir / Terlambat</em>, pemilik jadwal piket/izin terisi <em>Hadir/Izin</em>, dan siswa yang <strong>belum tap otomatis Alpa</strong>.</p>
                <span data-sync-timestamp class="font-mono text-emerald-700 font-semibold shrink-0">Sinkron gerbang: Aktif</span>
            </div>
        </div>

        <!-- 4 Real-Time KPI Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="HADIR (TAP GERBANG)" value="2" valueSelector="present" unit="Siswa" subtitle="Tercatat hadir di kelas" color="emerald">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
            </x-stat-card>
            <x-stat-card title="TERLAMBAT MASUK" value="1" valueSelector="late" unit="Siswa" subtitle="Tap melewati 07:00 WIB" color="orange">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="SAKIT / IZIN RESMI" value="1" valueSelector="excused" unit="Siswa" subtitle="Sinkron dari E-Perizinan" color="purple">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </x-stat-card>
            <x-stat-card title="OTOMATIS ALPA (BELUM TAP)" value="1" valueSelector="absent" unit="Siswa" subtitle="Tidak ada tap gerbang hari ini" color="rose">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </x-stat-card>
        </div>

        <!-- Tabel Validasi Siswa per Pertemuan -->
        <div data-static-table data-per-page="5" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Daftar Hadir Siswa &mdash; Pertemuan ke-{{ $meetingNumber }}</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Ubah status atau isi keterangan jika siswa izin di jam pelajaran.</p>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                    <input type="text" data-static-search placeholder="Cari nama atau NIS..." class="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs w-full sm:w-48">
                    <select data-static-filter="status" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Status</option>
                        <option value="PRESENT">Hadir</option>
                        <option value="LATE">Terlambat</option>
                        <option value="LEAVE">Izin / Sakit</option>
                        <option value="ABSENT">Alpa</option>
                    </select>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Siswa &amp; NIS</th>
                            <th class="px-5 py-3">Riwayat Tap Gerbang</th>
                            <th class="px-5 py-3">Status Mapel</th>
                            <th class="px-5 py-3">Keterangan</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr data-static-row data-status="PRESENT" data-gate-status="PRESENT" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Randi Pangalila Putra</div><div class="text-[11px] text-slate-400 font-mono">NIS 2024001</div></td>
                            <td class="px-5 py-3.5 font-mono text-emerald-700 font-semibold">Tap Masuk 06:34:12 WIB</td>
                            <td class="px-5 py-3.5"><select data-mapel-status class="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-semibold"><option value="PRESENT" selected>Hadir</option><option value="LATE">Terlambat</option><option value="SICK">Sakit</option><option value="LEAVE">Izin</option><option value="ABSENT">Alpa</option></select></td>
                            <td class="px-5 py-3.5"><input type="text" data-mapel-note placeholder="Beri keterangan..." class="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs"></td>
                        </tr>
                        <tr data-static-row data-status="PRESENT" data-gate-status="PRESENT" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Faris Dimas Hidayatullah</div><div class="text-[11px] text-slate-400 font-mono">NIS 2024005</div></td>
                            <td class="px-5 py-3.5 font-mono text-purple-700 font-semibold">Otomatis (Piket Dapur)</td>
                            <td class="px-5 py-3.5"><select data-mapel-status class="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-semibold"><option value="PRESENT" selected>Hadir</option><option value="LATE">Terlambat</option><option value="SICK">Sakit</option><option value="LEAVE">Izin</option><option value="ABSENT">Alpa</option></select></td>
                            <td class="px-5 py-3.5"><input type="text" data-mapel-note value="Presensi Otomatis Piket Dapur" class="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs"></td>
                        </tr>
                        <tr data-static-row data-status="LATE" data-gate-status="LATE" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Muhammad Ilham</div><div class="text-[11px] text-slate-400 font-mono">NIS 20260102</div></td>
                            <td class="px-5 py-3.5 font-mono text-amber-700 font-semibold">Tap Masuk 07:12:20 WIB</td>
                            <td class="px-5 py-3.5"><select data-mapel-status class="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-semibold"><option value="PRESENT">Hadir</option><option value="LATE" selected>Terlambat</option><option value="SICK">Sakit</option><option value="LEAVE">Izin</option><option value="ABSENT">Alpa</option></select></td>
                            <td class="px-5 py-3.5"><input type="text" data-mapel-note value="Terlambat tap gerbang 12 menit" class="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs"></td>
                        </tr>
                        <tr data-static-row data-status="LEAVE" data-gate-status="LEAVE" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Muhammad Zaky Al-Faruq</div><div class="text-[11px] text-slate-400 font-mono">NIS 2024003</div></td>
                            <td class="px-5 py-3.5 font-mono text-indigo-700 font-semibold">E-Perizinan (Lomba LKS)</td>
                            <td class="px-5 py-3.5"><select data-mapel-status class="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-semibold"><option value="PRESENT">Hadir</option><option value="LATE">Terlambat</option><option value="SICK">Sakit</option><option value="LEAVE" selected>Izin</option><option value="ABSENT">Alpa</option></select></td>
                            <td class="px-5 py-3.5"><input type="text" data-mapel-note value="Delegasi LKS Provinsi" class="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs"></td>
                        </tr>
                        <tr data-static-row data-status="ABSENT" data-gate-status="ABSENT" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Bagus Setiawan</div><div class="text-[11px] text-slate-400 font-mono">NIS 20260105</div></td>
                            <td class="px-5 py-3.5 font-mono text-rose-600 font-semibold">Belum Tap Gerbang</td>
                            <td class="px-5 py-3.5"><select data-mapel-status class="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-semibold"><option value="PRESENT">Hadir</option><option value="LATE">Terlambat</option><option value="SICK">Sakit</option><option value="LEAVE">Izin</option><option value="ABSENT" selected>Alpa</option></select></td>
                            <td class="px-5 py-3.5"><input type="text" data-mapel-note value="Otomatis Alpa (belum tap gerbang)" class="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs"></td>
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

        <!-- Jurnal Pertemuan Mata Pelajaran -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
            <div>
                <h3 class="font-bold text-slate-800 text-sm md:text-base">Jurnal Pertemuan Mata Pelajaran</h3>
                <p class="text-xs text-slate-500 mt-0.5">Catat materi ajar dan simpan validasi kehadiran pertemuan ke-{{ $meetingNumber }}.</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                    <label class="block font-semibold text-slate-700 mb-1">Materi Pembelajaran</label>
                    <input type="text" value="Implementasi REST API &amp; Token Authentication" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold text-slate-700 mb-1">Catatan Pertemuan</label>
                    <input type="text" value="Praktikum berjalan kondusif di Lab RPL 1" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
                </div>
            </div>
            <div class="flex justify-end">
                <button type="button" onclick="window.showToast('Jurnal &amp; absensi pertemuan ke-{{ $meetingNumber }} berhasil disimpan!')" class="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                    Simpan Jurnal &amp; Validasi Kehadiran
                </button>
            </div>
        </div>
    </div>
</x-app-shell>
