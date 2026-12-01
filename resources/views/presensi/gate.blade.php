<x-app-shell
    title="Terminal Gerbang"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Terminal Gerbang'],
    ]"
>
    <div x-data="{ showTapModal: false }" class="space-y-6">
        <x-page-header
            variant="hub"
            title="Terminal Gerbang"
            description="Pemantauan status perangkat reader kartu RFID, gerbang masuk keluar, dan stream verifikasi langsung."
        />

        <!-- Terminal Gate Cards Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            @foreach($terminals as $t)
                <div class="bg-white rounded-lg border border-slate-200/90 p-4 shadow-2xs space-y-3">
                    <div class="flex items-start justify-between">
                        <div>
                            <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700">
                                {{ $t['code'] }}
                            </span>
                            <h4 class="font-bold text-slate-800 text-sm mt-1.5">{{ $t['name'] }}</h4>
                        </div>
                        <span class="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            {{ $t['status'] }}
                        </span>
                    </div>

                    <div class="text-xs space-y-1 text-slate-600">
                        <p class="text-[11px]"><strong class="text-slate-700">IP:</strong> <span class="font-mono">{{ $t['ip'] }}</span></p>
                        <p class="text-[11px]"><strong class="text-slate-700">Tipe:</strong> {{ $t['device_type'] }}</p>
                        <p class="text-[11px]"><strong class="text-slate-700">Lokasi:</strong> {{ $t['location'] }}</p>
                    </div>

                    <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span class="text-slate-400 text-[11px]">Tap Hari Ini:</span>
                        <span class="font-bold text-slate-800">{{ $t['today_taps'] }} Kali</span>
                    </div>
                </div>
            @endforeach
        </div>

        <!-- Live Gate Stream Monitor -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Live Stream Tap Gerbang Satpam Terkini</h3>
                    <p class="text-xs text-slate-500">Event verifikasi waktu nyata yang diterima gateway server dari sensor RFID.</p>
                </div>
                <button type="button" @click="showTapModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer shrink-0 self-start sm:self-auto">
                    + Tap Manual Satpam
                </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                @foreach($recentTaps as $tap)
                    <div class="p-3.5 rounded-lg border border-slate-200/80 bg-slate-50/50 flex items-start gap-3">
                        <div class="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
                            {{ substr($tap['name'], 0, 1) }}
                        </div>
                        <div class="text-xs flex-1 min-w-0">
                            <div class="flex items-center justify-between">
                                <p class="font-bold text-slate-900 truncate">{{ $tap['name'] }}</p>
                                <span class="text-[10px] font-mono text-slate-400">{{ $tap['time'] }}</span>
                            </div>
                            <p class="text-[11px] text-slate-500 mt-0.5">{{ $tap['role'] }}</p>
                            <div class="mt-2 flex items-center justify-between text-[10px]">
                                <span class="font-mono font-semibold text-slate-600 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                                    UID: {{ $tap['card_uid'] }}
                                </span>
                                <span class="px-1.5 py-0.5 rounded font-bold bg-emerald-100 text-emerald-800">
                                    PALANG TERBUKA
                                </span>
                            </div>
                        </div>
                    </div>
                @endforeach
            </div>
        </div>

        <!-- Modal Tap Manual Satpam -->
        <div x-show="showTapModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showTapModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Input Tap Manual Satpam / Pos Kos</h3>
                    <button type="button" @click="showTapModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Cari Siswa / Anak Kos / Guru</label>
                        <input type="text" placeholder="Ketik nama atau NIS/NIP..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Gerbang / Pos</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Gate Utama Putra</option>
                                <option>Gate Utama Putri</option>
                                <option>Pos Asrama &amp; Kos Mitra</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Arah Event</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option value="CHECK_IN">Masuk Sekolah (CHECK_IN)</option>
                                <option value="CHECK_OUT">Pulang / Kembali ke Kos</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Keterangan (Misal: Kartu Tertinggal)</label>
                        <input type="text" placeholder="Tercatat sebagai input manual..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showTapModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showTapModal = false; window.showToast('Event tap manual berhasil dikirim ke log gerbang.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Catat Tap Manual</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
