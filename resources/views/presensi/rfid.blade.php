<x-app-shell
    title="Presensi RFID Gerbang"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Monitoring Presensi', 'href' => route('presensi.index')],
        ['label' => 'Presensi RFID Gerbang'],
    ]"
>
    <div id="rfid-gate-kiosk" x-data="{ showManualModal: false }" @close-rfid-manual-modal.window="showManualModal = false" class="space-y-6">
        <x-page-header
            variant="list"
            title="Presensi RFID Gerbang"
            description="Layar pemindaian kartu RFID gerbang siswa & guru yang terhubung langsung ke jadwal minimal check-in (06:30), toleransi terlambat (07:30), debounce 15 detik, dan notifikasi wali."
        />

        <!-- 4 KPI Stat Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="TOTAL TAP VALID HARI INI" value="578" unit="Tap" subtitle="Gerbang Putra & Putri" color="emerald" valueSelector="gate-valid">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" /></svg>
            </x-stat-card>
            <x-stat-card title="SISWA HADIR GERBANG" value="536" unit="Siswa" subtitle="Siap ditarik ke Absensi Mapel" color="blue" valueSelector="gate-students">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="GURU & STAF HADIR" value="42" unit="Pegawai" subtitle="Lintas Kampus Putra & Putri" color="purple" valueSelector="gate-teachers">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="TERLAMBAT / DITOLAK" value="19" unit="Event" subtitle="Debounce 15s, Blokir & Telat" color="orange" valueSelector="gate-alerts">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </x-stat-card>
        </div>

        <!-- Split Workspace -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <!-- Left: Terminal Scanner -->
            <div class="lg:col-span-5 bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
                <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-2">
                    <div>
                        <h2 class="font-bold text-slate-900 text-sm md:text-base">Terminal Scanner Gerbang</h2>
                        <p class="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span>USB/TCP Reader Siap &bull; Min Check-In 06:30 WIB</span>
                        </p>
                    </div>
                    <button type="button" data-kiosk-fullscreen-btn class="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer">
                        Layar Penuh
                    </button>
                </div>

                <div class="p-4 sm:p-5 space-y-4 flex-1">
                    <div class="rounded-lg bg-slate-900 text-white p-4 flex items-center justify-between gap-3">
                        <div>
                            <p class="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Waktu Server Gerbang</p>
                            <p data-kiosk-clock class="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-emerald-400 mt-0.5">06:45:12</p>
                            <p data-kiosk-date class="text-[11px] text-slate-300 mt-0.5">Senin, 1 Desember 2026 &bull; WIB</p>
                        </div>
                        <div class="text-right text-[10px] text-slate-300 space-y-0.5">
                            <p>Min Check-In: <strong class="text-white">06:30</strong></p>
                            <p>Masuk: <strong class="text-emerald-400">07:00</strong></p>
                            <p>Batas Telat: <strong class="text-amber-300">07:30</strong></p>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Gerbang</label>
                            <select data-kiosk-terminal class="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs cursor-pointer">
                                <option value="GATE-PUTRA-01">GATE-PUTRA-01</option>
                                <option value="GATE-PUTRA-02">GATE-PUTRA-02</option>
                                <option value="GATE-PUTRI-01">GATE-PUTRI-01</option>
                                <option value="GATE-PUTRI-02">GATE-PUTRI-02</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Mode Arah</label>
                            <select data-kiosk-direction class="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs cursor-pointer">
                                <option value="CHECK_IN">CHECK_IN</option>
                                <option value="CHECK_OUT">CHECK_OUT</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Simulasi Jam Tap</label>
                            <select data-kiosk-sim-time class="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs cursor-pointer">
                                <option value="">Real-Time</option>
                                <option value="06:15">06:15 (&lt; 06:30 Ditolak)</option>
                                <option value="06:45">06:45 (Tepat Waktu)</option>
                                <option value="07:15">07:15 (Status Terlambat)</option>
                                <option value="07:45">07:45 (&gt; Batas 07:30)</option>
                            </select>
                        </div>
                    </div>

                    <form data-kiosk-form class="rounded-lg border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-4 space-y-2.5">
                        <p class="font-bold text-slate-900 text-xs sm:text-sm">Tempelkan Kartu RFID / Scan UID</p>
                        <div class="flex flex-col sm:flex-row gap-2">
                            <input type="text" data-kiosk-uid-input autocomplete="off" autofocus placeholder="Scan / ketik UID (misal: RF-8841209A)" class="flex-1 bg-white border border-slate-200 rounded-md px-3 py-2 text-xs font-mono">
                            <button type="submit" class="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">Proses Tap</button>
                        </div>
                    </form>

                    <!-- Quick Sample Tap Cards -->
                    <div class="space-y-2">
                        <div class="flex items-center justify-between text-[10px] text-slate-400">
                            <span class="font-bold uppercase tracking-wider text-slate-500">Uji Tap Cepat</span>
                            <span>Klik 2x &lt; 15s untuk uji Debounce</span>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                            <button type="button" data-sample-tap data-uid="RF-8841209A" data-name="Randi Pangalila Putra" data-number="NIS 2024001" data-type="SISWA" data-unit="XII RPL 1 • Kampus Putra" data-status="ON_TIME" data-status-label="Hadir Tepat Waktu" data-notif="WA & App Wali Terkirim + Siap Mapel" class="p-2.5 rounded-md border border-slate-200 bg-slate-50/70 hover:bg-emerald-50 cursor-pointer">
                                <p class="font-semibold text-xs text-slate-800">Randi Pangalila Putra</p>
                                <p class="text-[10px] font-mono text-slate-500">RF-8841209A &bull; Siswa Tepat Waktu</p>
                            </button>
                            <button type="button" data-sample-tap data-uid="RF-5520194B" data-name="Muhammad Ilham" data-number="NIS 20260102" data-type="SISWA" data-unit="X TKJ 1 • Kampus Putra" data-status="LATE" data-status-label="Terlambat (07:12 WIB)" data-notif="Peringatan Telat Terkirim ke Wali" class="p-2.5 rounded-md border border-slate-200 bg-slate-50/70 hover:bg-amber-50 cursor-pointer">
                                <p class="font-semibold text-xs text-slate-800">Muhammad Ilham</p>
                                <p class="text-[10px] font-mono text-amber-700">RF-5520194B &bull; Siswa Telat</p>
                            </button>
                            <button type="button" data-sample-tap data-uid="RF-1029384F" data-name="Ahmad Fauzi, S.Kom" data-number="NIP 198804152015051001" data-type="GURU" data-unit="Kaprog RPL • Kampus Putra" data-status="ON_TIME" data-status-label="Hadir Guru Tepat Waktu" data-notif="Akses Jurnal Mengajar Dibuka" class="p-2.5 rounded-md border border-slate-200 bg-slate-50/70 hover:bg-purple-50 cursor-pointer">
                                <p class="font-semibold text-xs text-slate-800">Ahmad Fauzi, S.Kom</p>
                                <p class="text-[10px] font-mono text-purple-700">RF-1029384F &bull; Guru Putra</p>
                            </button>
                            <button type="button" data-sample-tap data-uid="RF-9910023D" data-name="Bagus Setiawan" data-number="NIS 20260105" data-type="SISWA" data-unit="XII TKJ 2 • Kampus Putra" data-status="BLOCKED" data-status-label="Ditolak: Kartu Diblokir" data-notif="Kartu dilaporkan hilang — hub. satpam" class="p-2.5 rounded-md border border-rose-200 bg-rose-50/60 hover:bg-rose-100 cursor-pointer">
                                <p class="font-semibold text-xs text-rose-800">Bagus Setiawan</p>
                                <p class="text-[10px] font-mono text-rose-600">RF-9910023D &bull; Kartu Blokir</p>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Right: Layar Feedback Hasil Tap -->
            <div class="lg:col-span-7 bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
                <div data-result-banner class="p-4 sm:p-5 bg-emerald-600 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors">
                    <div>
                        <p data-result-headline class="font-bold text-sm sm:text-base tracking-wide">PRESENSI GERBANG DITERIMA</p>
                        <p data-result-subheadline class="text-xs text-emerald-100">Hadir Tepat Waktu</p>
                    </div>
                    <span data-result-direction-pill class="px-3 py-1 rounded-full bg-white/20 text-white font-mono text-xs font-bold self-start sm:self-center">CHECK_IN</span>
                </div>

                <div class="p-4 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
                    <div class="flex items-center gap-4 pb-5 border-b border-slate-100">
                        <div data-result-avatar class="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xl shrink-0">RP</div>
                        <div class="min-w-0">
                            <h3 data-result-name class="text-xl sm:text-2xl font-bold text-slate-900 truncate">Randi Pangalila Putra</h3>
                            <p data-result-meta class="text-xs sm:text-sm text-slate-500 mt-0.5">NIS 2024001 &bull; XII RPL 1 &bull; Kampus Putra</p>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div class="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80"><p class="text-[10px] font-bold uppercase text-slate-400">UID Kartu RFID</p><p data-result-uid class="font-mono font-bold text-slate-800 text-sm mt-1">RF-8841209A</p></div>
                        <div class="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80"><p class="text-[10px] font-bold uppercase text-slate-400">Waktu Tap</p><p data-result-time class="font-mono font-bold text-slate-800 text-sm mt-1">06:34:12 WIB</p></div>
                        <div class="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80"><p class="text-[10px] font-bold uppercase text-slate-400">Terminal Gerbang</p><p data-result-gate class="font-semibold text-slate-800 mt-1">GATE-PUTRA-01</p></div>
                        <div class="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80"><p class="text-[10px] font-bold uppercase text-slate-400">Tindak Lanjut Otomatis</p><p data-result-notif class="font-semibold text-emerald-700 mt-1">WA &amp; App Wali Terkirim + Siap Mapel</p></div>
                    </div>

                    <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <button type="button" @click="showManualModal = true" class="px-3.5 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">+ Input Manual (Tanpa Kartu)</button>
                        <div class="flex items-center gap-3 text-xs font-semibold">
                            <a href="{{ route('presensi.jadwal') }}" class="text-slate-600 hover:text-emerald-700">Atur Jam Check-In →</a>
                            <a href="{{ route('presensi.mapel') }}" class="text-emerald-700 hover:text-emerald-800">Tarik ke Mapel →</a>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Log Tap Hari Ini -->
        <div id="rfid-presensi-log" data-static-table data-per-page="5" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Log Tap Presensi Gerbang Hari Ini</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Setiap tap siswa dan guru otomatis divalidasi berdasarkan jadwal presensi dan tersedia untuk modul Absensi Mapel.</p>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                    <input type="text" data-static-search placeholder="Cari nama, UID, NIS..." class="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs w-full sm:w-48">
                    <select data-static-filter="type" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Tipe</option>
                        <option value="SISWA">Siswa</option>
                        <option value="GURU">Guru</option>
                    </select>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Waktu Tap</th>
                            <th class="px-5 py-3">Nama &amp; Identitas</th>
                            <th class="px-5 py-3">Tipe</th>
                            <th class="px-5 py-3">UID Kartu</th>
                            <th class="px-5 py-3">Gerbang</th>
                            <th class="px-5 py-3">Status</th>
                            <th class="px-5 py-3">Keterangan / Notif</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr data-static-row data-type="SISWA" data-status="ON_TIME" class="hover:bg-slate-50/70"><td class="px-5 py-3 font-mono font-semibold text-slate-800">06:34:12 WIB</td><td class="px-5 py-3"><div class="font-semibold text-slate-900">Randi Pangalila Putra</div><div class="text-[11px] text-slate-400">NIS 2024001 &bull; XII RPL 1</div></td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">SISWA</span></td><td class="px-5 py-3 font-mono">RF-8841209A</td><td class="px-5 py-3 text-[11px]">GATE-PUTRA-01 (CHECK_IN)</td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Hadir Tepat Waktu</span></td><td class="px-5 py-3 text-[11px] text-slate-500">WA &amp; App Wali Terkirim</td></tr>
                        <tr data-static-row data-type="GURU" data-status="ON_TIME" class="hover:bg-slate-50/70"><td class="px-5 py-3 font-mono font-semibold text-slate-800">06:39:45 WIB</td><td class="px-5 py-3"><div class="font-semibold text-slate-900">Ahmad Fauzi, S.Kom</div><div class="text-[11px] text-slate-400">NIP 198804152015051001 &bull; Guru RPL</div></td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">GURU</span></td><td class="px-5 py-3 font-mono">RF-1029384F</td><td class="px-5 py-3 text-[11px]">GATE-PUTRA-02 (CHECK_IN)</td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Hadir Guru</span></td><td class="px-5 py-3 text-[11px] text-slate-500">Akses Jurnal Mengajar Aktif</td></tr>
                        <tr data-static-row data-type="SISWA" data-status="ON_TIME" class="hover:bg-slate-50/70"><td class="px-5 py-3 font-mono font-semibold text-slate-800">06:41:08 WIB</td><td class="px-5 py-3"><div class="font-semibold text-slate-900">Siti Nurhaliza</div><div class="text-[11px] text-slate-400">NIS 20260103 &bull; XI TB 1</div></td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">SISWA</span></td><td class="px-5 py-3 font-mono">RF-7731942C</td><td class="px-5 py-3 text-[11px]">GATE-PUTRI-01 (CHECK_IN)</td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Hadir Tepat Waktu</span></td><td class="px-5 py-3 text-[11px] text-slate-500">WA &amp; App Wali Terkirim</td></tr>
                        <tr data-static-row data-type="SISWA" data-status="LATE" class="hover:bg-slate-50/70"><td class="px-5 py-3 font-mono font-semibold text-slate-800">07:12:20 WIB</td><td class="px-5 py-3"><div class="font-semibold text-slate-900">Muhammad Ilham</div><div class="text-[11px] text-slate-400">NIS 20260102 &bull; X TKJ 1</div></td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">SISWA</span></td><td class="px-5 py-3 font-mono">RF-5520194B</td><td class="px-5 py-3 text-[11px]">GATE-PUTRA-01 (CHECK_IN)</td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">Terlambat 12 Mnt</span></td><td class="px-5 py-3 text-[11px] text-amber-700">Notifikasi telat terkirim ke wali</td></tr>
                        <tr data-static-row data-type="SISWA" data-status="REJECTED" class="hover:bg-slate-50/70"><td class="px-5 py-3 font-mono font-semibold text-slate-800">07:12:24 WIB</td><td class="px-5 py-3"><div class="font-semibold text-slate-900">Muhammad Ilham</div><div class="text-[11px] text-slate-400">NIS 20260102 &bull; X TKJ 1</div></td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">SISWA</span></td><td class="px-5 py-3 font-mono">RF-5520194B</td><td class="px-5 py-3 text-[11px]">GATE-PUTRA-01 (DUPLIKAT)</td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">Ditolak: Debounce 15s</span></td><td class="px-5 py-3 text-[11px] text-slate-400">Duplikat &lt; 15 detik</td></tr>
                        <tr data-static-row data-type="SISWA" data-status="REJECTED" class="hover:bg-slate-50/70"><td class="px-5 py-3 font-mono font-semibold text-slate-800">06:18:00 WIB</td><td class="px-5 py-3"><div class="font-semibold text-slate-900">Bagus Setiawan</div><div class="text-[11px] text-slate-400">NIS 20260105 &bull; XII TKJ 2</div></td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">SISWA</span></td><td class="px-5 py-3 font-mono">RF-9910023D</td><td class="px-5 py-3 text-[11px]">GATE-PUTRA-01 (EARLY)</td><td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">Ditolak: &lt; 06:30 WIB</span></td><td class="px-5 py-3 text-[11px] text-rose-600">Check-in belum dibuka</td></tr>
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

        <!-- Modal Input Manual -->
        <div x-show="showManualModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showManualModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm">Presensi Manual Gerbang (Kartu Tertinggal)</h3>
                    <button type="button" @click="showManualModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
                </div>
                <form data-kiosk-manual-form class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Siswa / Guru</label>
                        <input type="text" name="manual_name" required placeholder="Ketik nama lengkap..." class="w-full border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Tipe</label>
                            <select name="manual_type" class="w-full border border-slate-200 rounded-md px-3 py-2">
                                <option value="SISWA">Siswa</option>
                                <option value="GURU">Guru</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">NIS / NIP</label>
                            <input type="text" name="manual_number" value="NIS 20260188" class="w-full border border-slate-200 rounded-md px-3 py-2 font-mono">
                        </div>
                    </div>
                    <div class="pt-3 border-t border-slate-100 flex justify-end gap-2">
                        <button type="button" @click="showManualModal = false" class="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                        <button type="submit" class="px-3.5 py-1.5 bg-emerald-600 text-white rounded-md font-semibold cursor-pointer">Simpan Presensi Manual</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</x-app-shell>
