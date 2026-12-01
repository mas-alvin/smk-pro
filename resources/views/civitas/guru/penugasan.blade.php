<x-app-shell
    title="Penugasan Kampus"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Penugasan Kampus'],
    ]"
>
    <div x-data="{ showAssignModal: false, selectedTeacher: '' }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Penugasan Kampus"
            description="Pemetaan jadwal tugas mengajar guru pada Kampus Putra dan Kampus Putri."
        />

        <!-- Blueprint Rule Notice -->
        <div class="bg-gradient-to-r from-purple-50/80 to-blue-50/80 border border-purple-200/90 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-2xs">
            <div class="flex items-start gap-3.5">
                <div class="p-2 rounded-md bg-purple-100 text-purple-700 shrink-0 mt-0.5">
                    <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                </div>
                <div class="text-xs">
                    <p class="font-bold text-slate-800 text-sm">Prinsip Penugasan Multi-Lokasi Guru (Blueprint SMK)</p>
                    <p class="text-slate-600 mt-1 leading-relaxed">
                        Seorang guru diperkenankan mengajar di lebih dari satu lokasi (misalnya <strong class="text-slate-800">Kampus Putra pada sesi pagi</strong> dan <strong class="text-slate-800">Kampus Putri pada sesi siang</strong>).
                        Kehadiran guru dinilai secara spesifik <span class="font-semibold text-purple-800 bg-white/80 px-1 rounded border border-purple-300">per sesi penugasan dan per lokasi gerbang</span>, sehingga tap di satu kampus tidak otomatis membuktikan kehadiran di kampus lainnya.
                    </p>
                </div>
            </div>
            <button type="button" @click="selectedTeacher = ''; showAssignModal = true" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer shrink-0 self-start sm:self-center">
                + Tambah Penugasan
            </button>
        </div>

        <!-- Assignments Grid Container -->
        <div class="space-y-4">
            @foreach($assignments as $a)
                <div class="bg-white rounded-lg border border-slate-200/90 p-5 shadow-2xs hover:border-emerald-300 transition-colors">
                    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
                        <div class="flex items-center gap-3">
                            <div class="w-9 h-9 rounded-md bg-purple-50 text-purple-700 flex items-center justify-center font-bold text-sm shrink-0 border border-purple-100">
                                {{ substr($a['teacher'], 0, 1) }}
                            </div>
                            <div>
                                <h4 class="font-bold text-slate-900 text-sm">{{ $a['teacher'] }}</h4>
                                <p class="text-xs text-slate-500">Homebase: <span class="font-semibold text-slate-700">{{ $a['homebase'] }}</span></p>
                            </div>
                        </div>

                        <span class="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-auto">
                            2 Sesi Terjadwal Hari Ini
                        </span>
                    </div>

                    <!-- Slots comparison -->
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                        <!-- Morning Slot -->
                        <div class="p-4 rounded-lg bg-blue-50/60 border border-blue-200/80">
                            <div class="flex items-center justify-between">
                                <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800">
                                    Sesi Pagi (Slot 1)
                                </span>
                                <span class="text-xs font-mono font-bold text-blue-900">{{ $a['morning_slot']['time'] }}</span>
                            </div>
                            <h5 class="font-bold text-slate-800 text-xs mt-2">{{ $a['morning_slot']['subject'] }}</h5>
                            <p class="text-[11px] text-slate-600 mt-0.5">{{ $a['morning_slot']['campus'] }} • {{ $a['morning_slot']['room'] }}</p>
                        </div>

                        <!-- Afternoon Slot -->
                        <div class="p-4 rounded-lg bg-purple-50/60 border border-purple-200/80">
                            <div class="flex items-center justify-between">
                                <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800">
                                    Sesi Siang (Slot 2)
                                </span>
                                <span class="text-xs font-mono font-bold text-purple-900">{{ $a['afternoon_slot']['time'] }}</span>
                            </div>
                            <h5 class="font-bold text-slate-800 text-xs mt-2">{{ $a['afternoon_slot']['subject'] }}</h5>
                            <p class="text-[11px] text-slate-600 mt-0.5">{{ $a['afternoon_slot']['campus'] }} • {{ $a['afternoon_slot']['room'] }}</p>
                        </div>
                    </div>

                    <div class="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <p class="text-slate-500 italic">{{ $a['notes'] }}</p>
                        <button type="button" @click="selectedTeacher = '{{ addslashes($a['teacher']) }}'; showAssignModal = true" class="text-emerald-700 hover:text-emerald-800 font-semibold text-xs flex items-center gap-1 cursor-pointer">
                            <span>Detail Penugasan</span>
                            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                </div>
            @endforeach
        </div>

        <!-- Modal Tambah / Edit Penugasan Kampus -->
        <div x-show="showAssignModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showAssignModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base">Atur Penugasan Kampus Guru</h3>
                        <p class="text-[11px] text-slate-500 mt-0.5" x-text="selectedTeacher ? ('Pengampu: ' + selectedTeacher) : 'Tambah Slot Penugasan Baru'"></p>
                    </div>
                    <button type="button" @click="showAssignModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Guru Pengampu</label>
                        <input type="text" x-model="selectedTeacher" placeholder="Ketik nama guru..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Lokasi Kampus</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Kampus Putra</option>
                                <option>Kampus Putri</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Sesi / Waktu</label>
                            <input type="text" value="07:00 - 11:30" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 font-mono">
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Mata Pelajaran &amp; Ruang</label>
                        <input type="text" placeholder="Contoh: Pemrograman Web - Lab RPL 1" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showAssignModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showAssignModal = false; window.showToast('Penugasan kampus guru berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Penugasan</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
