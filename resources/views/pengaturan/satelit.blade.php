<x-app-shell
    title="Aplikasi Satelit"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Aplikasi Satelit'],
    ]"
>
    <div class="space-y-6">
        <x-page-header
            variant="list"
            title="Aplikasi Satelit"
            description="Pengelolaan client OAuth 2.0, callback URL, dan sinkronisasi identitas antar aplikasi satelit."
            :primaryAction="['label' => 'Daftarkan Aplikasi', 'onClick' => '']"
            :secondaryActions="[
                ['label' => 'Lembaga & Unit', 'href' => route('pengaturan.lembaga')],
            ]"
        />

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
</x-app-shell>
