<div x-data="donutInteractiveChart()" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
    <!-- Header -->
    <div class="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
                </svg>
            </div>
            <div>
                <div class="flex items-center gap-2 flex-wrap">
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Pie Chart - Interactive</h3>
                    <span class="text-[10px] font-mono px-1.5 py-0.5 bg-slate-100 text-slate-600 border border-slate-200 rounded">shadcn/ui</span>
                </div>
                <p class="text-xs text-slate-500 mt-0.5">Komposisi populasi santri, perizinan, dan alokasi kamar</p>
            </div>
        </div>

        <!-- Dropdown Filter -->
        <div class="relative shrink-0" x-data="{ open: false }">
            <button @click="open = !open"
                    @click.outside="open = false"
                    type="button"
                    class="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
                <span x-text="selectedLabel">Santri Mukim</span>
                <svg class="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            <div x-show="open"
                 x-transition
                 class="absolute right-0 mt-1.5 w-44 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-20 text-xs"
                 style="display: none;">
                <template x-for="(item, idx) in items" :key="idx">
                    <button @click="selectItem(idx); open = false"
                            type="button"
                            class="w-full text-left px-3 py-1.5 hover:bg-slate-50 transition-colors flex items-center justify-between cursor-pointer"
                            :class="activeIdx === idx ? 'text-emerald-700 font-semibold bg-emerald-50/50' : 'text-slate-700'">
                        <span x-text="item.label"></span>
                        <span class="text-[10px] text-slate-400" x-text="item.value"></span>
                    </button>
                </template>
            </div>
        </div>
    </div>

    <!-- Chart Container with Centered Metric -->
    <div class="relative my-4 flex items-center justify-center h-64">
        <canvas x-ref="donutCanvas"></canvas>

        <!-- Center Text Overlay -->
        <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
            <span class="text-3xl font-extrabold text-slate-900 tracking-tight" x-text="centerValue">86</span>
            <span class="text-[10px] font-bold text-slate-400 tracking-wider uppercase" x-text="centerLabel">SANTRI</span>
        </div>
    </div>

    <!-- Legend Pills -->
    <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-1.5 text-xs">
        <template x-for="(item, idx) in items" :key="idx">
            <button @click="selectItem(idx)"
                    type="button"
                    :class="activeIdx === idx
                        ? 'bg-slate-900 text-white shadow-xs font-semibold'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80 font-medium'"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-all duration-150 cursor-pointer">
                <span class="w-2 h-2 rounded-full shrink-0" :style="'background-color: ' + item.color"></span>
                <span x-text="item.label"></span>
            </button>
        </template>
    </div>
</div>
