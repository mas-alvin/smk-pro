<x-app-shell
    title="Notifikasi Wali & Pesan"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Monitoring Presensi', 'href' => route('presensi.index')],
        ['label' => 'Notifikasi Wali & Pesan'],
    ]"
>
    <div x-data="{ showAturanModal: false, showAppWaliModal: false, showDetailModal: false, selectedWaliName: 'Ahmad Fauzi' }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Notifikasi Wali & Pesan"
            description="Pengiriman otomatis status kehadiran, keterlambatan, dan alpa siswa ke WhatsApp wali murid serta persiapan Aplikasi Pesan & Portal Wali Mandiri."
        />

        <!-- Dual Channel Architecture Cards -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="bg-white rounded-lg border border-emerald-200/90 p-5 shadow-2xs space-y-3">
                <div class="flex items-start justify-between gap-3">
                    <div>
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">Kanal Aktif Saat Ini</span>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base mt-1.5">WhatsApp Gateway Sekolah</h3>
                        <p class="text-xs text-slate-500 mt-0.5">Mengirim pesan otomatis begitu siswa tap gerbang (Hadir / Terlambat) atau melewati batas cutoff Alpa.</p>
                    </div>
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Terhubung
                    </span>
                </div>
                <div class="bg-slate-50 border border-slate-200/80 rounded-md p-3 text-xs text-slate-600 flex items-center justify-between">
                    <span>Trigger otomatis: <strong>Tap Masuk, Terlambat, Izin, Alpa</strong></span>
                    <button type="button" @click="showAturanModal = true" class="text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer">Atur Trigger →</button>
                </div>
            </div>

            <div class="bg-white rounded-lg border border-indigo-200/90 p-5 shadow-2xs space-y-3">
                <div class="flex items-start justify-between gap-3">
                    <div>
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800">Pengembangan Mandiri (Non-WA)</span>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base mt-1.5">Aplikasi Pesan &amp; Portal Wali Murid</h3>
                        <p class="text-xs text-slate-500 mt-0.5">Aplikasi mandiri untuk orang tua menerima pesan kehadiran real-time sekaligus memantau rapor, nilai, dan poin anak.</p>
                    </div>
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">Siap Integrasi</span>
                </div>
                <div class="bg-indigo-50/50 border border-indigo-200/70 rounded-md p-3 text-xs text-indigo-900 flex items-center justify-between">
                    <span>Inbox orang tua: <strong>Notifikasi Absensi + Portal Rapor</strong></span>
                    <button type="button" @click="showAppWaliModal = true" class="text-indigo-700 hover:text-indigo-800 font-semibold cursor-pointer">Lihat Preview UI Wali →</button>
                </div>
            </div>
        </div>

        <!-- 4 KPI Stat Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="PESAN TERKIRIM HARI INI" value="548" unit="Pesan" subtitle="WA Gateway & App Wali" color="emerald">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
            </x-stat-card>
            <x-stat-card title="NOTIFIKASI KETERLAMBATAN" value="14" unit="Pesan" subtitle="Dikirim instan saat tap > 07:00" color="orange">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="NOTIFIKASI ALPA CUTOFF" value="6" unit="Pesan" subtitle="Tanpa tap hingga batas cek" color="rose">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </x-stat-card>
            <x-stat-card title="AKUN ORANG TUA AKTIF" value="412" unit="Wali" subtitle="Terhubung ke Portal Rapor" color="blue">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </x-stat-card>
        </div>

        <!-- Static HTML Notification Table -->
        <div data-static-table data-per-page="5" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Log Pengiriman Pesan Kehadiran ke Orang Tua / Wali</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Riwayat notifikasi otomatis WhatsApp dan Inbox Aplikasi Pesan Wali Mandiri.</p>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                    <input type="text" data-static-search placeholder="Cari nama siswa, wali, kanal..." class="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs w-full sm:w-48">
                    <select data-static-filter="channel" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Kanal</option>
                        <option value="WA">WhatsApp Gateway</option>
                        <option value="APP">App Pesan Wali</option>
                    </select>
                    <button type="button" onclick="window.showToast('Batch notifikasi kehadiran berhasil dikirim ulang ke 5 wali murid.')" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold cursor-pointer">
                        + Kirim Notifikasi Batch
                    </button>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Siswa &amp; Rombel</th>
                            <th class="px-5 py-3">Wali Murid</th>
                            <th class="px-5 py-3">Event Pemicu</th>
                            <th class="px-5 py-3">Ringkasan Pesan</th>
                            <th class="px-5 py-3">Kanal</th>
                            <th class="px-5 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr data-static-row data-channel="WA" class="hover:bg-slate-50/70"><td class="px-5 py-3.5 font-semibold text-slate-900">Ahmad (X TKJ 1)</td><td class="px-5 py-3.5">Bpk. Hendra (0812-3456-7890)</td><td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">Terlambat 07:12</span></td><td class="px-5 py-3.5 truncate max-w-xs">Ananda Ahmad hari ini tercatat TERLAMBAT masuk pukul 07:12 WIB.</td><td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700">WA Terkirim</span></td><td class="px-5 py-3.5 text-right"><button type="button" @click="selectedWaliName = 'Ahmad (Bpk. Hendra)'; showDetailModal = true" class="text-emerald-700 font-semibold cursor-pointer">Detail →</button></td></tr>
                        <tr data-static-row data-channel="APP" class="hover:bg-slate-50/70"><td class="px-5 py-3.5 font-semibold text-slate-900">Randi Pangalila (XII RPL 1)</td><td class="px-5 py-3.5">Ibu Kartika (App Wali)</td><td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Hadir 06:34</span></td><td class="px-5 py-3.5 truncate max-w-xs">Ananda Randi telah hadir tepat waktu di Kampus Putra pukul 06:34 WIB.</td><td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700">App Dibaca</span></td><td class="px-5 py-3.5 text-right"><button type="button" @click="selectedWaliName = 'Randi Pangalila (Ibu Kartika)'; showDetailModal = true" class="text-emerald-700 font-semibold cursor-pointer">Detail →</button></td></tr>
                        <tr data-static-row data-channel="WA" class="hover:bg-slate-50/70"><td class="px-5 py-3.5 font-semibold text-slate-900">Bagus Setiawan (XII TKJ 2)</td><td class="px-5 py-3.5">Bpk. Slamet (0856-9911-2233)</td><td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">Alpa Cutoff</span></td><td class="px-5 py-3.5 truncate max-w-xs">Ananda Bagus belum tercatat tap gerbang hingga 08:30 WIB.</td><td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700">WA Terkirim</span></td><td class="px-5 py-3.5 text-right"><button type="button" @click="selectedWaliName = 'Bagus Setiawan (Bpk. Slamet)'; showDetailModal = true" class="text-emerald-700 font-semibold cursor-pointer">Detail →</button></td></tr>
                        <tr data-static-row data-channel="APP" class="hover:bg-slate-50/70"><td class="px-5 py-3.5 font-semibold text-slate-900">Siti Nurhaliza (XI TB 1)</td><td class="px-5 py-3.5">Ibu Aminah (App Wali)</td><td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">Pulang 15:08</span></td><td class="px-5 py-3.5 truncate max-w-xs">Ananda Siti Nurhaliza telah tap pulang di Gerbang Putri.</td><td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700">App Terkirim</span></td><td class="px-5 py-3.5 text-right"><button type="button" @click="selectedWaliName = 'Siti Nurhaliza (Ibu Aminah)'; showDetailModal = true" class="text-emerald-700 font-semibold cursor-pointer">Detail →</button></td></tr>
                        <tr data-static-row data-channel="WA" class="hover:bg-slate-50/70"><td class="px-5 py-3.5 font-semibold text-slate-900">Faris Dimas (XI TKJ 1)</td><td class="px-5 py-3.5">Ibu Sulastri (0813-8822-1199)</td><td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Piket Otomatis</span></td><td class="px-5 py-3.5 truncate max-w-xs">Ananda Faris tercatat hadir melalui jadwal piket dapur pesantren.</td><td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700">WA Terkirim</span></td><td class="px-5 py-3.5 text-right"><button type="button" @click="selectedWaliName = 'Faris Dimas (Ibu Sulastri)'; showDetailModal = true" class="text-emerald-700 font-semibold cursor-pointer">Detail →</button></td></tr>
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

        <!-- Modal Preview UI App Pesan Wali Mandiri -->
        <div x-show="showAppWaliModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showAppWaliModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-xl max-w-sm w-full overflow-hidden shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="p-4 bg-indigo-600 text-white flex items-center justify-between">
                    <div>
                        <p class="font-bold text-sm">Aplikasi Pesan &amp; Portal Wali</p>
                        <p class="text-[11px] text-indigo-100">Preview Tampilan Orang Tua (Non-WA)</p>
                    </div>
                    <button type="button" @click="showAppWaliModal = false" class="text-white/80 hover:text-white cursor-pointer">✕</button>
                </div>
                <div class="p-4 space-y-3 bg-slate-50">
                    <div class="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                        <span class="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">07:12 WIB • INFO PRESENSI</span>
                        <p class="font-bold text-slate-800">Ananda Ahmad hari ini TERLAMBAT masuk</p>
                        <p class="text-slate-500">Tap gerbang pukul 07:12 WIB di GATE-PUTRA-01.</p>
                    </div>
                    <div class="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                        <span class="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">AKADEMIK &amp; RAPOR</span>
                        <p class="font-bold text-slate-800">Nilai Rata-Rata UTS &amp; Poin Siswa</p>
                        <p class="text-slate-500">Kehadiran: 96% &bull; Poin Prestasi: +30 &bull; Rapor tersedia.</p>
                    </div>
                </div>
                <div class="p-3 bg-white border-t border-slate-100 flex justify-end">
                    <button type="button" @click="showAppWaliModal = false" class="px-3.5 py-1.5 bg-indigo-600 text-white rounded-md font-semibold cursor-pointer">Tutup Preview</button>
                </div>
            </div>
        </div>

        <!-- Modal Atur Trigger -->
        <div x-show="showAturanModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showAturanModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs space-y-3">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm">Trigger Otomatis Notifikasi Wali</h3>
                    <button type="button" @click="showAturanModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
                </div>
                <label class="flex items-center gap-2 p-2.5 rounded border border-slate-200"><input type="checkbox" checked class="rounded text-emerald-600"><span>Kirim pesan otomatis saat siswa hadir tepat waktu</span></label>
                <label class="flex items-center gap-2 p-2.5 rounded border border-slate-200"><input type="checkbox" checked class="rounded text-emerald-600"><span>Kirim peringatan langsung saat siswa tap terlambat (&gt; 07:00)</span></label>
                <label class="flex items-center gap-2 p-2.5 rounded border border-slate-200"><input type="checkbox" checked class="rounded text-emerald-600"><span>Kirim peringatan otomatis saat alpa per mata pelajaran</span></label>
                <div class="pt-3 border-t border-slate-100 flex justify-end gap-2">
                    <button type="button" @click="showAturanModal = false" class="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showAturanModal = false; window.showToast('Trigger notifikasi wali disimpan.')" class="px-3.5 py-1.5 bg-emerald-600 text-white rounded-md font-semibold cursor-pointer">Simpan Trigger</button>
                </div>
            </div>
        </div>

        <!-- Modal Detail Pesan -->
        <div x-show="showDetailModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showDetailModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs space-y-3">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm">Detail Pesan ke <span x-text="selectedWaliName"></span></h3>
                    <button type="button" @click="showDetailModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
                </div>
                <div class="p-3 bg-slate-50 border border-slate-200 rounded-md text-slate-700 leading-relaxed">
                    Assalamu'alaikum Wr. Wb. Orang Tua/Wali dari siswa bersangkutan. Kami informasikan status kehadiran gerbang ananda hari ini telah tercatat pada sistem SMK Al-Mujtama' Pro.
                </div>
                <div class="flex justify-end"><button type="button" @click="showDetailModal = false" class="px-3.5 py-1.5 bg-emerald-600 text-white rounded-md font-semibold cursor-pointer">Tutup</button></div>
            </div>
        </div>
    </div>
</x-app-shell>
