<x-app-shell
    title="Kalender Akademik"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Kalender Akademik'],
    ]"
>
    <div x-data="{ showAgendaModal: false }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Kalender Akademik"
            description="Jadwal ujian semester, hari libur nasional, dan agenda kegiatan sekolah tahun ajaran aktif."
            :primaryAction="['label' => 'Tambah Agenda', 'onClick' => 'showAgendaModal = true']"
            :secondaryActions="[
                ['label' => 'Jadwal Pelajaran', 'href' => route('akademik.jadwal')],
            ]"
        />

        <!-- Kalender Container -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Agenda & Kalender Akademik 2026/2027</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Jadwal ujian semester, hari libur nasional, dan agenda kegiatan sekolah.</p>
                </div>
                <button type="button" @click="showAgendaModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs cursor-pointer">
                    + Tambah Agenda
                </button>
            </div>

            <div class="divide-y divide-slate-100 p-5">
                @foreach($events as $ev)
                    <div class="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 rounded-md px-3 -mx-3 transition-colors">
                        <div class="flex items-center gap-3.5">
                            <div class="w-10 h-10 rounded-md flex items-center justify-center shrink-0 {{ $ev['type'] === 'EXAM' ? 'bg-purple-50 text-purple-700' : ($ev['type'] === 'HOLIDAY' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700') }}">
                                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <div>
                                <h4 class="font-semibold text-slate-900 text-sm">{{ $ev['title'] }}</h4>
                                <p class="text-xs text-slate-500 mt-0.5">{{ $ev['date'] }}</p>
                            </div>
                        </div>

                        <div>
                            <span class="px-2.5 py-1 text-[11px] font-semibold rounded-md border {{ $ev['type'] === 'EXAM' ? 'bg-purple-50 text-purple-700 border-purple-200' : ($ev['type'] === 'HOLIDAY' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200') }}">
                                {{ $ev['badge'] }}
                            </span>
                        </div>
                    </div>
                @endforeach
            </div>
        </div>

        <!-- Modal Tambah Agenda Akademik -->
        <div x-show="showAgendaModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showAgendaModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Tambah Agenda Kalender Akademik</h3>
                    <button type="button" @click="showAgendaModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Judul Agenda / Libur</label>
                        <input type="text" placeholder="Contoh: Asesmen Sumatif Akhir Semester" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Tanggal</label>
                            <input type="date" value="2026-12-10" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Dampak Presensi</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Hari Efektif Ujian</option>
                                <option>Libur (Bebas Alpa RFID)</option>
                                <option>Kegiatan Sekolah</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showAgendaModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showAgendaModal = false; window.showToast('Agenda kalender akademik berhasil ditambahkan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Agenda</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
