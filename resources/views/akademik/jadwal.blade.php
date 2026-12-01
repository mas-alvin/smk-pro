<x-app-shell
    title="Jadwal Pelajaran"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Jadwal Pelajaran'],
    ]"
>
    <div x-data="{ showJadwalModal: false }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Jadwal Pelajaran"
            description="Matriks jadwal mingguan kegiatan belajar mengajar per kelas, ruang, dan guru pengampu."
            :primaryAction="['label' => 'Tambah Jadwal', 'onClick' => 'showJadwalModal = true']"
            :secondaryActions="[
                ['label' => 'Kelas & Rombel', 'href' => route('akademik.rombel')],
                ['label' => 'Mata Pelajaran', 'href' => route('akademik.mapel')],
            ]"
        />

        <!-- KPI Summary -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="TOTAL KELAS & ROMBEL" value="{{ $stats['total_classes'] }}" unit="Rombel" subtitle="Tingkat X, XI, XII SMK" color="blue">
                <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
            </x-stat-card>
            <x-stat-card title="MATA PELAJARAN" value="{{ $stats['total_subjects'] }}" unit="Mapel" subtitle="Kejuruan & Muatan Umum" color="emerald">
                <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
            </x-stat-card>
            <x-stat-card title="GURU PENGAMPU" value="{{ $stats['active_teachers'] ?? 28 }}" unit="Guru" subtitle="Pendidik Kejuruan & Umum" color="purple">
                <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="JADWAL MINGGUAN" value="{{ $stats['weekly_schedules'] ?? 72 }}" unit="Jadwal" subtitle="Matriks Jam Belajar KBM" color="orange">
                <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </x-stat-card>
        </div>

        <!-- Schedule Container -->
        <div class="bg-white rounded-lg border border-slate-200/90 p-5 shadow-2xs">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                    <h2 class="font-semibold text-slate-800 text-sm md:text-base">Master Matriks Jadwal Mingguan KBM</h2>
                    <p class="text-xs text-slate-500 mt-0.5">Pola jadwal berulang per hari, ruang, dan guru pengampu.</p>
                </div>

                <div class="flex items-center gap-2">
                    <span class="text-xs text-slate-500 font-medium">Filter Kelas:</span>
                    <select class="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                        <option value="all">Semua Rombel (18 Kelas)</option>
                        @foreach($classes as $c)
                            <option value="{{ $c['name'] }}">{{ $c['name'] }} (Kampus {{ $c['campus'] }})</option>
                        @endforeach
                    </select>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-5 gap-4 mt-4">
                @foreach(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'] as $day)
                    <div class="bg-slate-50/70 border border-slate-200/80 rounded-lg p-3 flex flex-col gap-2.5">
                        <div class="font-bold text-xs text-slate-700 px-2 py-1 bg-white rounded-md border border-slate-200 text-center shadow-2xs">
                            {{ $day }}
                        </div>

                        <div class="bg-white p-3 rounded-md border border-slate-200/90 shadow-2xs hover:border-emerald-400 transition-colors">
                            <span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">07:30 - 09:45</span>
                            <h3 class="font-semibold text-slate-800 text-xs mt-1 leading-snug">Pemrograman Web &amp; Mobile</h3>
                            <p class="text-[11px] text-slate-500 mt-0.5">XII RPL 1 • Lab 1</p>
                            <p class="text-[10px] text-slate-400 mt-1">Ahmad Fauzi, S.Kom</p>
                        </div>

                        <div class="bg-white p-3 rounded-md border border-slate-200/90 shadow-2xs hover:border-emerald-400 transition-colors">
                            <span class="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded">10:00 - 12:15</span>
                            <h3 class="font-semibold text-slate-800 text-xs mt-1 leading-snug">Administrasi Server</h3>
                            <p class="text-[11px] text-slate-500 mt-0.5">XI TKJ 2 • Lab Jaringan</p>
                            <p class="text-[10px] text-slate-400 mt-1">Budi Santoso, S.T</p>
                        </div>

                        <div class="bg-white p-3 rounded-md border border-slate-200/90 shadow-2xs hover:border-emerald-400 transition-colors">
                            <span class="text-[10px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded">13:00 - 15:15</span>
                            <h3 class="font-semibold text-slate-800 text-xs mt-1 leading-snug">Matematika Terapan</h3>
                            <p class="text-[11px] text-slate-500 mt-0.5">X RPL 1 • Teori 3</p>
                            <p class="text-[10px] text-slate-400 mt-1">Agus Priyono, M.Si</p>
                        </div>
                    </div>
                @endforeach
            </div>
        </div>

        <!-- Modal Tambah Jadwal KBM -->
        <div x-show="showJadwalModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showJadwalModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Tambah Slot Jadwal Pelajaran</h3>
                    <button type="button" @click="showJadwalModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Hari</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Senin</option>
                                <option>Selasa</option>
                                <option>Rabu</option>
                                <option>Kamis</option>
                                <option>Jumat</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Rombel / Kelas</label>
                            <input type="text" placeholder="XII RPL 1" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Mata Pelajaran &amp; Guru</label>
                        <input type="text" placeholder="Contoh: Pemrograman Web - Ahmad Fauzi, S.Kom" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Jam Mulai</label>
                            <input type="time" value="07:30" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Jam Selesai</label>
                            <input type="time" value="09:45" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showJadwalModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showJadwalModal = false; window.showToast('Slot jadwal pelajaran berhasil ditambahkan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Jadwal</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
