<div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
    <!-- Header -->
    <div class="flex items-start gap-3 pb-3 border-b border-slate-100">
        <div class="w-8 h-8 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
        </div>
        <div>
            <h3 class="font-bold text-slate-800 text-sm">Integrasi Gerbang & M2M API</h3>
            <p class="text-xs text-slate-500 mt-1 leading-relaxed">
                Seluruh data perizinan santri langsung didistribusikan ke <span class="font-semibold text-slate-700">Terminal Gerbang Satpam</span> dan disinkronkan dengan <span class="font-semibold text-slate-700">SMK App</span> untuk dispensasi presensi kelas.
            </p>
        </div>
    </div>

    <!-- Integration Details Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs">
        <div class="p-3 bg-slate-50/70 rounded-lg border border-slate-100 flex items-center justify-between">
            <span class="text-slate-500 font-medium">HMAC Signature:</span>
            <span class="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                ACTIVE (SHA256)
            </span>
        </div>

        <div class="p-3 bg-slate-50/70 rounded-lg border border-slate-100 flex items-center justify-between">
            <span class="text-slate-500 font-medium">Total Program Pondok:</span>
            <span class="font-bold text-slate-800">4 Program</span>
        </div>

        <div class="p-3 bg-slate-50/70 rounded-lg border border-slate-100 flex items-center justify-between">
            <span class="text-slate-500 font-medium">Terminal Gate Satpam:</span>
            <span class="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                Online (Gate 1 & 2)
            </span>
        </div>

        <div class="p-3 bg-slate-50/70 rounded-lg border border-slate-100 flex items-center justify-between">
            <span class="text-slate-500 font-medium">Sync Latency:</span>
            <span class="font-mono text-[11px] text-emerald-600 font-semibold">14ms (WebSocket)</span>
        </div>
    </div>
</div>
