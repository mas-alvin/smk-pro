<x-app-shell
    title="Presensi Siswa"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Monitoring Presensi', 'href' => route('presensi.index')],
        ['label' => 'Presensi Siswa'],
    ]"
>
    <div x-data="{ showVerifikasiModal: false, showKosModal: false, selectedStudent: '' }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Presensi Siswa"
            description="Evaluasi tap masuk pertama, tap keluar terakhir, aturan batas waktu (06:30–07:30 WIB), serta rekap siswa asrama & anak kos per kampus."
        />

        <!-- 4 KPI Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="HADIR TEPAT WAKTU" value="518" unit="Siswa" subtitle="Tap sebelum 07:00 WIB" color="emerald">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
            </x-stat-card>
            <x-stat-card title="TERLAMBAT (LATE)" value="14" unit="Siswa" subtitle="Tap 07:01 – 07:30 WIB" color="orange">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="IZIN / PIKET OTOMATIS" value="18" unit="Siswa" subtitle="E-Perizinan & Presensi Otomatis" color="purple">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </x-stat-card>
            <x-stat-card title="BELUM TAP / ALPA" value="6" unit="Siswa" subtitle="Belum ada catatan gerbang" color="rose">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </x-stat-card>
        </div>

        <!-- Static HTML Table -->
        <div data-static-table data-per-page="5" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Daftar Kehadiran Harian Siswa</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Terhubung langsung dengan terminal RFID gerbang, jadwal presensi, dan aturan presensi otomatis.</p>
                </div>
                <div class="flex items-center gap-2 flex-wrap w-full lg:w-auto">
                    <input type="text" data-static-search placeholder="Cari nama, NIS, rombel..." class="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs w-full sm:w-48">
                    <select data-static-filter="campus" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Kampus</option>
                        <option value="Putra">Kampus Putra</option>
                        <option value="Putri">Kampus Putri</option>
                    </select>
                    <select data-static-filter="status" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Status</option>
                        <option value="PRESENT">Hadir</option>
                        <option value="LATE">Terlambat</option>
                        <option value="AUTO">Otomatis (Piket)</option>
                        <option value="ABSENT">Belum Tap / Alpa</option>
                    </select>
                    <button type="button" @click="showKosModal = true" class="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-md text-xs font-semibold cursor-pointer">
                        Absen Anak Kos &amp; Asrama
                    </button>
                    <button type="button" @click="selectedStudent = 'Siswa Baru'; showVerifikasiModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold cursor-pointer">
                        + Verifikasi Manual
                    </button>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Siswa &amp; Rombel</th>
                            <th class="px-5 py-3">Kampus &amp; Domisili</th>
                            <th class="px-5 py-3">Tap Masuk</th>
                            <th class="px-5 py-3">Tap Pulang</th>
                            <th class="px-5 py-3">Status</th>
                            <th class="px-5 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr data-static-row data-campus="Putra" data-status="PRESENT" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Randi Pangalila Putra</div><div class="text-[11px] text-slate-400 font-mono">NIS 2024001 &bull; XII RPL 1</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">Putra</span> <span class="text-[11px] text-slate-500 ml-1">Anak Kos</span></td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">06:34:12</td>
                            <td class="px-5 py-3.5 font-mono text-slate-600">15:12:04</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Hadir Tepat Waktu</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedStudent = 'Randi Pangalila Putra'; showVerifikasiModal = true" class="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer">Koreksi →</button></td>
                        </tr>
                        <tr data-static-row data-campus="Putra" data-status="LATE" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Muhammad Ilham</div><div class="text-[11px] text-slate-400 font-mono">NIS 20260102 &bull; X TKJ 1</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">Putra</span> <span class="text-[11px] text-slate-500 ml-1">Reguler</span></td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-amber-700">07:12:20</td>
                            <td class="px-5 py-3.5 font-mono text-slate-400">-</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">Terlambat 12 Mnt</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedStudent = 'Muhammad Ilham'; showVerifikasiModal = true" class="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer">Koreksi →</button></td>
                        </tr>
                        <tr data-static-row data-campus="Putra" data-status="AUTO" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Faris Dimas Hidayatullah</div><div class="text-[11px] text-slate-400 font-mono">NIS 2024005 &bull; XI TKJ 1</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">Putra</span> <span class="text-[11px] text-slate-500 ml-1">Anak Kos</span></td>
                            <td class="px-5 py-3.5 font-mono text-purple-700">AUTO (07:00)</td>
                            <td class="px-5 py-3.5 font-mono text-slate-400">-</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Presensi Otomatis (Piket Dapur)</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedStudent = 'Faris Dimas Hidayatullah'; showVerifikasiModal = true" class="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer">Koreksi →</button></td>
                        </tr>
                        <tr data-static-row data-campus="Putri" data-status="PRESENT" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Siti Nurhaliza</div><div class="text-[11px] text-slate-400 font-mono">NIS 20260103 &bull; XI TB 1</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Putri</span> <span class="text-[11px] text-slate-500 ml-1">Anak Kos</span></td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">06:41:08</td>
                            <td class="px-5 py-3.5 font-mono text-slate-600">15:08:44</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Hadir Tepat Waktu</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedStudent = 'Siti Nurhaliza'; showVerifikasiModal = true" class="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer">Koreksi →</button></td>
                        </tr>
                        <tr data-static-row data-campus="Putri" data-status="PRESENT" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Aisyah Putri Azzahra</div><div class="text-[11px] text-slate-400 font-mono">NIS 2024004 &bull; X TB 1</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Putri</span> <span class="text-[11px] text-slate-500 ml-1">Anak Kos</span></td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">06:38:15</td>
                            <td class="px-5 py-3.5 font-mono text-slate-400">-</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Hadir Tepat Waktu</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedStudent = 'Aisyah Putri Azzahra'; showVerifikasiModal = true" class="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer">Koreksi →</button></td>
                        </tr>
                        <tr data-static-row data-campus="Putra" data-status="ABSENT" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Bagus Setiawan</div><div class="text-[11px] text-slate-400 font-mono">NIS 20260105 &bull; XII TKJ 2</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">Putra</span> <span class="text-[11px] text-slate-500 ml-1">Reguler</span></td>
                            <td class="px-5 py-3.5 font-mono text-rose-600">-</td>
                            <td class="px-5 py-3.5 font-mono text-slate-400">-</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">Belum Tap / Alpa</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedStudent = 'Bagus Setiawan'; showVerifikasiModal = true" class="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer">Koreksi →</button></td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <p data-static-summary class="text-slate-500">Menampilkan 1 sampai 5 dari 6 total entri</p>
                <div class="flex items-center gap-1.5">
                    <button type="button" data-static-prev class="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">Sebelumnya</button>
                    <button type="button" data-static-next class="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">Selanjutnya</button>
                </div>
            </div>
        </div>

        <!-- Modal Verifikasi Manual Siswa -->
        <div x-show="showVerifikasiModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showVerifikasiModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs space-y-4">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm">Verifikasi / Koreksi Kehadiran Siswa</h3>
                        <p class="text-[11px] text-slate-500" x-text="selectedStudent"></p>
                    </div>
                    <button type="button" @click="showVerifikasiModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Status Kehadiran Baru</label>
                        <select class="w-full border border-slate-200 rounded-md px-3 py-2">
                            <option>Hadir (Tap Manual)</option>
                            <option>Terlambat (Masih dalam batas toleransi)</option>
                            <option>Sakit / Izin Resmi</option>
                            <option>Tugas Luar / Piket Khusus</option>
                            <option>Alpa</option>
                        </select>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Alasan Koreksi (Audit Trail)</label>
                        <textarea rows="2" placeholder="Contoh: Kartu RFID tertinggal di rumah..." class="w-full border border-slate-200 rounded-md px-3 py-2"></textarea>
                    </div>
                </div>
                <div class="pt-3 border-t border-slate-100 flex justify-end gap-2">
                    <button type="button" @click="showVerifikasiModal = false" class="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showVerifikasiModal = false; window.showToast('Koreksi presensi siswa tersimpan.')" class="px-3.5 py-1.5 bg-emerald-600 text-white rounded-md font-semibold cursor-pointer">Simpan Koreksi</button>
                </div>
            </div>
        </div>

        <!-- Modal Absen Anak Kos & Asrama -->
        <div x-show="showKosModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showKosModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs space-y-4">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm">Check-In Malam Anak Kos &amp; Asrama</h3>
                    <button type="button" @click="showKosModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
                </div>
                <div class="divide-y divide-slate-100">
                    <div class="py-2 flex items-center justify-between"><span>Randi Pangalila (Kos Pak Hendra)</span><span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">Sudah Tap Malam</span></div>
                    <div class="py-2 flex items-center justify-between"><span>Siti Nurhaliza (Kos Putri Melati)</span><span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">Sudah Tap Malam</span></div>
                    <div class="py-2 flex items-center justify-between"><span>Faris Dimas (Kos Pak Hendra)</span><span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold">Belum Tap Malam</span></div>
                </div>
                <div class="pt-3 border-t border-slate-100 flex justify-end gap-2">
                    <button type="button" @click="showKosModal = false" class="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-md font-semibold cursor-pointer">Tutup</button>
                    <button type="button" @click="showKosModal = false; window.showToast('Notifikasi pengingat jam malam dikirim ke penghuni kos.')" class="px-3.5 py-1.5 bg-emerald-600 text-white rounded-md font-semibold cursor-pointer">Kirim Pengingat</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
