<x-app-shell
    title="Aplikasi Satelit"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Aplikasi Satelit'],
    ]"
>
    <div x-data="{ showOAuthModal: false }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Aplikasi Satelit"
            description="Pengelolaan client OAuth 2.0, callback URL, dan sinkronisasi identitas antar aplikasi satelit."
        />

        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
                <h2 class="font-bold text-slate-800 text-sm">Client OAuth 2.0 Terdaftar</h2>
                <p class="text-xs text-slate-500 mt-0.5">Kelola aplikasi satelit yang menggunakan login terpusat (SSO) dan API Data Center.</p>
            </div>
            <button type="button" @click="showOAuthModal = true" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer shrink-0 self-start sm:self-auto">
                + Daftarkan Aplikasi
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
                        <button type="button" @click="window.showToast('Client secret untuk {{ addslashes($app['name']) }} berhasil dirotasi.')" class="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer">
                            Regenerate Secret →
                        </button>
                    </div>
                </div>
            @endforeach
        </div>

        <!-- Modal Daftar Client Aplikasi Satelit -->
        <div x-show="showOAuthModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showOAuthModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Daftarkan Client OAuth Satelit</h3>
                    <button type="button" @click="showOAuthModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Aplikasi Satelit</label>
                        <input type="text" placeholder="Contoh: Portal E-Asrama & Kos" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Redirect URI Callback</label>
                        <input type="url" placeholder="https://absensi.smk-almujtama.sch.id/oauth/callback" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 font-mono">
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showOAuthModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showOAuthModal = false; window.showToast('Client aplikasi satelit OAuth 2.0 berhasil didaftarkan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Daftarkan Client</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
