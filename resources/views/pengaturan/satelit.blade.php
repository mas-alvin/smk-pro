<x-layouts.app :title="'Aplikasi Satelit (OAuth) - Pengaturan Master'">
    <div class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-500 text-white flex items-center justify-center shrink-0 shadow-xs border border-cyan-400/30">
                    <svg class="w-5 h-5 text-cyan-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z" />
                    </svg>
                </div>
                <div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <h2 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Aplikasi Satelit & Otorisasi OAuth 2.0</h2>
                        <span class="text-[10px] font-mono px-2 py-0.5 bg-cyan-50 text-cyan-700 border border-cyan-300 rounded-md font-semibold">
                            Single Sign-On (SSO) Central
                        </span>
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">
                        Pemberian token akses aman, callback redirect URI, dan sinkronisasi identitas antar aplikasi satelit dalam jaringan.
                    </p>
                </div>
            </div>

            <button type="button" class="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-colors self-start lg:self-auto">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                <span>Daftarkan Client OAuth</span>
            </button>
        </div>

        <!-- OAuth Applications Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @foreach($applications as $app)
                <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 space-y-3">
                    <div class="flex items-start justify-between border-b border-slate-100 pb-3">
                        <div>
                            <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                {{ $app['code'] }}
                            </span>
                            <h3 class="font-bold text-slate-900 text-sm mt-1.5">{{ $app['name'] }}</h3>
                        </div>
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {{ $app['status'] }}
                        </span>
                    </div>

                    <div class="text-xs space-y-1.5 text-slate-600">
                        <p><strong class="text-slate-700">Client ID:</strong> <span class="font-mono bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200 text-slate-800">{{ $app['client_id'] }}</span></p>
                        <p><strong class="text-slate-700">Redirect URI:</strong> <span class="font-mono text-[11px] text-blue-600 truncate block">{{ $app['redirect_uri'] }}</span></p>
                        <p><strong class="text-slate-700">Granted Scopes:</strong> <span class="font-mono text-[11px] text-slate-500">{{ $app['scope'] }}</span></p>
                    </div>

                    <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span class="text-slate-400">Tipe Akses: <strong class="text-slate-700">{{ $app['connected_devices'] }}</strong></span>
                        <button type="button" class="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer">
                            Regenerate Secret →
                        </button>
                    </div>
                </div>
            @endforeach
        </div>
    </div>
</x-layouts.app>
