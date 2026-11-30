@props([
    'santriList' => [
        [
            'name' => 'Randi Pangalila Putra',
            'nis' => '2011027',
            'rfid' => 'RFID-SMK-027',
            'status' => 'MUKIM',
            'initial' => 'R',
            'color' => 'bg-emerald-100 text-emerald-800'
        ],
        [
            'name' => 'Salsa Bila Ramadhani',
            'nis' => '2011028',
            'rfid' => 'RFID-SMK-028',
            'status' => 'MUKIM',
            'initial' => 'S',
            'color' => 'bg-teal-100 text-teal-800'
        ],
        [
            'name' => 'Muhammad Zaky Al-Faruq',
            'nis' => '2011029',
            'rfid' => 'RFID-SMK-029',
            'status' => 'NON-MUKIM',
            'initial' => 'M',
            'color' => 'bg-blue-100 text-blue-800'
        ],
        [
            'name' => 'Aisyah Nurul Izzah',
            'nis' => '2011030',
            'rfid' => 'RFID-SMK-030',
            'status' => 'MUKIM',
            'initial' => 'A',
            'color' => 'bg-purple-100 text-purple-800'
        ]
    ]
])

<div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
    <!-- Header -->
    <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
            <h3 class="font-bold text-slate-800 text-sm">Pendaftaran & Aktivasi Santri Terbaru</h3>
            <p class="text-xs text-slate-500 mt-0.5">Data santri terdaftar dan telah memiliki Nomor Induk Santri (NIS)</p>
        </div>
        <a href="#" class="text-emerald-600 hover:text-emerald-700 font-semibold text-xs inline-flex items-center gap-1 transition-colors">
            Semua Santri
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
        </a>
    </div>

    <!-- List Items -->
    <div class="divide-y divide-slate-100 mt-2">
        @foreach($santriList as $santri)
            <div class="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/60 rounded-lg px-2 -mx-2 transition-colors">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-full {{ $santri['color'] }} flex items-center justify-center font-bold text-xs shrink-0">
                        {{ $santri['initial'] }}
                    </div>
                    <div>
                        <p class="text-xs font-semibold text-slate-800">{{ $santri['name'] }}</p>
                        <p class="text-[11px] text-slate-400">
                            {{ $santri['nis'] }} • RFID: <span class="font-mono text-slate-500">{{ $santri['rfid'] }}</span>
                        </p>
                    </div>
                </div>

                <div>
                    @if($santri['status'] === 'MUKIM')
                        <span class="text-[10px] font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                            MUKIM
                        </span>
                    @else
                        <span class="text-[10px] font-semibold px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded">
                            NON-MUKIM
                        </span>
                    @endif
                </div>
            </div>
        @endforeach
    </div>
</div>
