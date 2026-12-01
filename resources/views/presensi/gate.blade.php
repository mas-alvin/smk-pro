<x-app-shell
    title="Terminal Gerbang"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Terminal Gerbang'],
    ]"
>
    <div class="space-y-6">
        <x-page-header
            variant="hub"
            title="Terminal Gerbang"
            description="Pemantauan status perangkat reader kartu RFID, gerbang masuk keluar, dan stream verifikasi langsung."
            :primaryAction="['label' => 'Monitoring Presensi', 'href' => route('presensi.index')]"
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
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Live Stream Tap Gerbang Satpam Terkini</h3>
                    <p class="text-xs text-slate-500">Event verifikasi waktu nyata yang diterima gateway server dari sensor RFID.</p>
                </div>
                <span class="text-xs font-mono text-slate-400">Sinkronisasi Otomatis</span>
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
    </div>
</x-app-shell>
