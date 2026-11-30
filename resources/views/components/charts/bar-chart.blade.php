<div x-data="programBarChart()" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
            </div>
            <div>
                <div class="flex items-center gap-2 flex-wrap">
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Rata-Rata Distribusi Santri per Program</h3>
                    <span class="text-[10px] font-mono px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-300 rounded">TanStack Charts</span>
                </div>
                <p class="text-xs text-slate-500 mt-0.5">Perbandingan populasi santri putra dan putri pada tiap kejuruan dan program pondok</p>
            </div>
        </div>

        <!-- Filter Buttons -->
        <div class="flex items-center gap-1.5 self-start sm:self-auto bg-slate-50 p-1 rounded-lg border border-slate-200/80">
            <button @click="setFilter('all')"
                    type="button"
                    :class="activeFilter === 'all' ? 'bg-white text-slate-800 shadow-2xs font-semibold border border-slate-200/60' : 'text-slate-500 hover:text-slate-700 font-medium'"
                    class="px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer">
                Semua Program
            </button>
            <button @click="setFilter('smk')"
                    type="button"
                    :class="activeFilter === 'smk' ? 'bg-white text-slate-800 shadow-2xs font-semibold border border-slate-200/60' : 'text-slate-500 hover:text-slate-700 font-medium'"
                    class="px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer">
                Unit SMK
            </button>
            <button @click="setFilter('pondok')"
                    type="button"
                    :class="activeFilter === 'pondok' ? 'bg-white text-slate-800 shadow-2xs font-semibold border border-slate-200/60' : 'text-slate-500 hover:text-slate-700 font-medium'"
                    class="px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer">
                Unit Pondok
            </button>
        </div>
    </div>

    <!-- Chart Canvas Container -->
    <div class="my-4 relative h-72 w-full">
        <canvas x-ref="chartCanvas"></canvas>
    </div>

    <!-- Footer & Legend -->
    <div class="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
        <div class="flex items-center gap-4">
            <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-xs bg-[#2563eb] inline-block"></span>
                <span class="text-slate-600 font-medium text-xs">Santri Putra (Laki-laki)</span>
            </div>
            <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-xs bg-[#059669] inline-block"></span>
                <span class="text-slate-600 font-medium text-xs">Santri Putri (Perempuan)</span>
            </div>
        </div>
        <div class="text-[11px] text-slate-400">
            Gaya visual: Bawaan TanStack Charts Bar Grammar
        </div>
    </div>
</div>
