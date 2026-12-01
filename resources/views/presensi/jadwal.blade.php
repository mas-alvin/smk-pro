<x-app-shell
    title="Jadwal Presensi"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Monitoring Presensi', 'href' => route('presensi.index')],
        ['label' => 'Jadwal Presensi'],
    ]"
>
    <div id="jadwal-presensi-root" x-data="{ showScheduleModal: false }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Jadwal Presensi & Batas Jam Check-In / Check-Out"
            description="Konfigurasi jam buka check-in minimal (sebelum itu ditolak), batas masuk tepat waktu, batas akhir check-in terlambat, serta jam maksimal check-out."
        />

        <!-- 4 KPI Stat Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="MINIMAL BUKA CHECK-IN" value="06:30" unit="WIB" subtitle="Sebelum jam ini tap ditolak" color="blue">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            </x-stat-card>
            <x-stat-card title="JAM MASUK NORMAL" value="07:00" unit="WIB" subtitle="06:30 – 07:00 Status Hadir" color="emerald">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
            </x-stat-card>
            <x-stat-card title="BATAS CHECK-IN TELAT" value="07:30" unit="WIB" subtitle="> 07:00 s.d. 07:30 Status Terlambat" color="orange">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="BATAS MAKSIMAL CHECK-OUT" value="17:30" unit="WIB" subtitle="Minimal Pulang 15:00 WIB" color="purple">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </x-stat-card>
        </div>

        <!-- Visual Timeline + Editor Parameter Utama & Simulasi -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <!-- Left: Editor Aturan Jam Reguler -->
            <div class="lg:col-span-7 bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 space-y-5">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base">Pengaturan Jendela Waktu Harian (Reguler Senin–Kamis)</h3>
                        <p class="text-xs text-slate-500 mt-0.5">Ubah jam di bawah untuk mengatur batas check-in minimal, terlambat, dan maksimal check-out.</p>
                    </div>
                    <button type="button" onclick="window.showToast('Jadwal presensi harian berhasil diperbarui.')" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold cursor-pointer shrink-0">
                        Simpan Perubahan Jam
                    </button>
                </div>

                <!-- Visual Timeline Bar -->
                <div class="space-y-2">
                    <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Alur Validasi Check-In &amp; Check-Out Harian</p>
                    <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                        <div class="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800">
                            <p class="font-bold">&lt; 06:30</p>
                            <p class="mt-0.5">Ditolak (Belum Buka)</p>
                        </div>
                        <div class="p-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800">
                            <p class="font-bold">06:30 – 07:00</p>
                            <p class="mt-0.5">Hadir Tepat Waktu</p>
                        </div>
                        <div class="p-2.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800">
                            <p class="font-bold">07:01 – 07:30</p>
                            <p class="mt-0.5">Bisa Tap → Terlambat</p>
                        </div>
                        <div class="p-2.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800">
                            <p class="font-bold">15:00 – 17:30</p>
                            <p class="mt-0.5">Check-Out Valid</p>
                        </div>
                        <div class="p-2.5 rounded-md bg-slate-100 border border-slate-300 text-slate-700 col-span-2 sm:col-span-1">
                            <p class="font-bold">&gt; 17:30</p>
                            <p class="mt-0.5">Lewat Maks Check-Out</p>
                        </div>
                    </div>
                </div>

                <!-- Form Inputs -->
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Jam Minimal Check-In</label>
                        <input type="time" data-rule-min-in value="06:30" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 font-mono font-semibold text-slate-800">
                        <p class="text-[10px] text-slate-400 mt-1">Sebelum jam ini tidak boleh check-in</p>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Jam Masuk (Tepat Waktu)</label>
                        <input type="time" data-rule-ontime-in value="07:00" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 font-mono font-semibold text-emerald-700">
                        <p class="text-[10px] text-slate-400 mt-1">Lewat jam ini berstatus Terlambat</p>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Batas Maks Check-In (Telat)</label>
                        <input type="time" data-rule-max-in value="07:30" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 font-mono font-semibold text-amber-700">
                        <p class="text-[10px] text-slate-400 mt-1">Batas akhir siswa masih bisa absen telat</p>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Jam Minimal Check-Out</label>
                        <input type="time" data-rule-min-out value="15:00" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 font-mono font-semibold text-blue-700">
                        <p class="text-[10px] text-slate-400 mt-1">Waktu paling cepat boleh tap pulang</p>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Batas Maksimal Check-Out</label>
                        <input type="time" data-rule-max-out value="17:30" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 font-mono font-semibold text-rose-700">
                        <p class="text-[10px] text-slate-400 mt-1">Batas akhir gerbang check-out harian</p>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Batas Malam Asrama/Kos</label>
                        <input type="time" value="21:00" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 font-mono font-semibold text-purple-700">
                        <p class="text-[10px] text-slate-400 mt-1">Berlaku untuk siswa Anak Kos/Asrama</p>
                    </div>
                </div>
            </div>

            <!-- Right: Simulasi Uji Jam Tap -->
            <div class="lg:col-span-5 bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div>
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Simulasi Uji Aturan Jam Presensi</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Uji langsung bagaimana mesin RFID gerbang merespons jam tap siswa berdasarkan jadwal di samping.</p>
                </div>

                <div class="grid grid-cols-2 gap-3 text-xs">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Arah Tap</label>
                        <select data-sim-dir class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
                            <option value="CHECK_IN">CHECK_IN (Masuk)</option>
                            <option value="CHECK_OUT">CHECK_OUT (Pulang)</option>
                        </select>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Jam Simulasi Tap</label>
                        <input type="time" data-sim-time value="07:15" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 font-mono font-bold">
                    </div>
                </div>

                <div class="flex flex-wrap gap-1.5 text-[11px]">
                    <button type="button" data-sim-preset data-dir="CHECK_IN" data-time="06:15" class="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono cursor-pointer">06:15 (Sebelum Minimal)</button>
                    <button type="button" data-sim-preset data-dir="CHECK_IN" data-time="06:45" class="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono cursor-pointer">06:45 (Tepat Waktu)</button>
                    <button type="button" data-sim-preset data-dir="CHECK_IN" data-time="07:15" class="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono cursor-pointer">07:15 (Telat)</button>
                    <button type="button" data-sim-preset data-dir="CHECK_IN" data-time="07:45" class="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono cursor-pointer">07:45 (&gt; Maks In)</button>
                    <button type="button" data-sim-preset data-dir="CHECK_OUT" data-time="16:00" class="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono cursor-pointer">16:00 (Pulang)</button>
                    <button type="button" data-sim-preset data-dir="CHECK_OUT" data-time="18:10" class="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono cursor-pointer">18:10 (&gt; Maks Out)</button>
                </div>

                <div data-sim-result class="rounded-lg border p-3.5 text-xs bg-amber-50 border-amber-200 text-amber-800">
                    <p class="font-bold">DITERIMA DENGAN STATUS TERLAMBAT (07:15 WIB)</p>
                    <p class="mt-1 opacity-90">Memuat hasil evaluasi...</p>
                </div>
            </div>
        </div>

        <!-- Tabel Daftar Profil Jadwal Presensi (Static HTML + Filter + Pagination) -->
        <div data-static-table data-per-page="5" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Daftar Profil Jadwal Presensi Sekolah</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Pengaturan jam check-in minimal, jam masuk, batas akhir telat, serta check-out berdasarkan hari &amp; jenis pengguna.</p>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                    <input type="text" data-static-search placeholder="Cari nama jadwal, hari..." class="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs w-full sm:w-48">
                    <button type="button" @click="showScheduleModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold cursor-pointer">
                        + Tambah Profil Jadwal
                    </button>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Nama Profil Jadwal</th>
                            <th class="px-5 py-3">Hari &amp; Sasaran</th>
                            <th class="px-5 py-3">Minimal Check-In</th>
                            <th class="px-5 py-3">Masuk Normal</th>
                            <th class="px-5 py-3">Maks Check-In (Telat)</th>
                            <th class="px-5 py-3">Minimal / Maks Check-Out</th>
                            <th class="px-5 py-3 text-right">Status</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr data-static-row class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 font-semibold text-slate-900">Jadwal Reguler KBM Pagi</td>
                            <td class="px-5 py-3.5">Senin–Kamis &bull; Semua Siswa</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-blue-700">06:30 WIB</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">07:00 WIB</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-amber-700">07:30 WIB</td>
                            <td class="px-5 py-3.5 font-mono">15:00 – 17:30 WIB</td>
                            <td class="px-5 py-3.5 text-right"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Aktif</span></td>
                        </tr>
                        <tr data-static-row class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 font-semibold text-slate-900">Jadwal Hari Jumat</td>
                            <td class="px-5 py-3.5">Jumat &bull; Semua Siswa</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-blue-700">06:30 WIB</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">07:00 WIB</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-amber-700">07:20 WIB</td>
                            <td class="px-5 py-3.5 font-mono">11:15 – 14:00 WIB</td>
                            <td class="px-5 py-3.5 text-right"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Aktif</span></td>
                        </tr>
                        <tr data-static-row class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 font-semibold text-slate-900">Jadwal Praktik Bengkel / Sabtu</td>
                            <td class="px-5 py-3.5">Sabtu &bull; Siswa Produktif</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-blue-700">06:45 WIB</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">07:30 WIB</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-amber-700">08:00 WIB</td>
                            <td class="px-5 py-3.5 font-mono">12:00 – 15:00 WIB</td>
                            <td class="px-5 py-3.5 text-right"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Aktif</span></td>
                        </tr>
                        <tr data-static-row class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 font-semibold text-slate-900">Jadwal Guru &amp; Tenaga Kependidikan</td>
                            <td class="px-5 py-3.5">Senin–Sabtu &bull; Putra &amp; Putri</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-blue-700">06:00 WIB</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">06:50 WIB</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-amber-700">07:15 WIB</td>
                            <td class="px-5 py-3.5 font-mono">15:30 – 18:00 WIB</td>
                            <td class="px-5 py-3.5 text-right"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Aktif</span></td>
                        </tr>
                        <tr data-static-row class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 font-semibold text-slate-900">Jadwal Malam Asrama &amp; Anak Kos</td>
                            <td class="px-5 py-3.5">Setiap Hari &bull; Penghuni Kos/Asrama</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-blue-700">18:00 WIB</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-emerald-700">20:45 WIB</td>
                            <td class="px-5 py-3.5 font-mono font-semibold text-amber-700">21:00 WIB</td>
                            <td class="px-5 py-3.5 font-mono">04:30 – 06:30 WIB</td>
                            <td class="px-5 py-3.5 text-right"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Aktif</span></td>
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

        <!-- Modal Tambah Profil Jadwal Presensi -->
        <div x-show="showScheduleModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showScheduleModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs space-y-4">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm">Tambah Profil Jadwal Presensi</h3>
                    <button type="button" @click="showScheduleModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Jadwal</label>
                        <input type="text" placeholder="Contoh: Jadwal Ujian Praktik XII" class="w-full border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-3 gap-2">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Min Check-In</label>
                            <input type="time" value="06:30" class="w-full border border-slate-200 rounded-md px-2 py-1.5 font-mono">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Masuk</label>
                            <input type="time" value="07:00" class="w-full border border-slate-200 rounded-md px-2 py-1.5 font-mono">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Maks Check-In</label>
                            <input type="time" value="07:30" class="w-full border border-slate-200 rounded-md px-2 py-1.5 font-mono">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Min Check-Out</label>
                            <input type="time" value="15:00" class="w-full border border-slate-200 rounded-md px-2 py-1.5 font-mono">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Maks Check-Out</label>
                            <input type="time" value="17:30" class="w-full border border-slate-200 rounded-md px-2 py-1.5 font-mono">
                        </div>
                    </div>
                </div>
                <div class="pt-3 border-t border-slate-100 flex justify-end gap-2">
                    <button type="button" @click="showScheduleModal = false" class="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showScheduleModal = false; window.showToast('Profil jadwal presensi baru ditambahkan.')" class="px-3.5 py-1.5 bg-emerald-600 text-white rounded-md font-semibold cursor-pointer">Simpan Jadwal</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
