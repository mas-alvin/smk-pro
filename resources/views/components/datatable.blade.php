@props([
    'title' => null,
    'subtitle' => null,
    'searchPlaceholder' => 'Cari data...',
    'items' => null,
    'perPage' => 5,
    'defaultSort' => '',
    'defaultDirection' => 'asc',
    'exportable' => true,
    'exportFilename' => 'export-data.csv',
])

@php
    $hasItems = $items !== null;
    $itemsJson = $hasItems ? json_encode($items) : '[]';
@endphp

<div {{ $attributes->merge(['class' => 'bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden']) }}
     @if($hasItems)
        x-data="dataTable({
            items: {{ $itemsJson }},
            perPage: {{ $perPage }},
            defaultSort: '{{ $defaultSort }}',
            defaultDirection: '{{ $defaultDirection }}'
        })"
     @endif>

    <!-- Table Header Controls (Title, Search, Filters, Per-page, Actions) -->
    <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        @if($title)
            <div>
                <h3 class="font-bold text-slate-800 text-sm md:text-base">{{ $title }}</h3>
                @if($subtitle)
                    <p class="text-xs text-slate-500 mt-0.5">{{ $subtitle }}</p>
                @endif
            </div>
        @else
            <div></div>
        @endif

        <div class="flex items-center gap-2 sm:gap-2.5 flex-wrap w-full md:w-auto">
            <!-- Search Input with Alpine Real-Time Binding -->
            <div class="relative w-full sm:w-56">
                <input type="text"
                       @if($hasItems) x-model="searchQuery" @endif
                       placeholder="{{ $searchPlaceholder }}"
                       class="bg-slate-50 border border-slate-200 rounded-md pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 w-full transition-all" />
                <svg class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                @if($hasItems)
                    <button type="button"
                            x-show="searchQuery.length > 0"
                            @click="searchQuery = ''"
                            class="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            style="display: none;">
                        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                @endif
            </div>

            <!-- Items Per Page Dropdown -->
            @if($hasItems)
                <div class="flex items-center gap-1.5 text-xs text-slate-500">
                    <select x-model.number="perPage"
                            class="bg-slate-50 border border-slate-200 rounded-md px-2 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                        <option :value="5">5 / hal</option>
                        <option :value="10">10 / hal</option>
                        <option :value="25">25 / hal</option>
                        <option :value="50">50 / hal</option>
                    </select>
                </div>
            @endif

            <!-- Custom Filter Dropdowns Slot -->
            @if(isset($filters))
                {{ $filters }}
            @endif

            <!-- Export to CSV Button -->
            @if($hasItems && $exportable)
                <button type="button"
                        @click="exportCsv('{{ $exportFilename }}')"
                        class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Download Data sebagai CSV / Excel">
                    <svg class="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span class="hidden sm:inline">Export</span>
                </button>
            @endif

            <!-- Custom Action Buttons Slot -->
            @if(isset($actions))
                {{ $actions }}
            @endif
        </div>
    </div>

    <!-- Responsive Table Container -->
    <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-slate-600">
            @if(isset($head))
                <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider select-none">
                    {{ $head }}
                </thead>
            @endif
            <tbody class="divide-y divide-slate-100">
                {{ $slot }}
            </tbody>
        </table>

        <!-- Empty State Alert when 0 items found -->
        @if($hasItems)
            <div x-show="totalItems === 0"
                 class="p-8 text-center"
                 style="display: none;">
                <div class="w-12 h-12 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                    <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </div>
                <h4 class="font-bold text-slate-800 text-sm">Tidak ada data ditemukan</h4>
                <p class="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Kriteria pencarian <span class="font-mono font-semibold" x-text="'&quot;' + searchQuery + '&quot;'"></span> tidak cocok dengan rekaman data mana pun.
                </p>
                <button type="button"
                        @click="searchQuery = ''; if (filters) { for (let k in filters) filters[k] = 'all' }"
                        class="mt-3 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-semibold cursor-pointer transition-colors">
                    Reset Filter Pencarian
                </button>
            </div>
        @endif
    </div>

    <!-- Interactive Pagination Footer -->
    @if(isset($footer))
        <div class="p-4 border-t border-slate-100 text-xs text-slate-500">
            {{ $footer }}
        </div>
    @elseif($hasItems)
        <div class="p-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
            <div>
                <p x-show="totalItems > 0">
                    Menampilkan <span class="font-semibold text-slate-700" x-text="showingFrom"></span> sampai <span class="font-semibold text-slate-700" x-text="showingTo"></span> dari <span class="font-semibold text-slate-700" x-text="totalItems"></span> total entri
                    <template x-if="searchQuery.trim() !== ''">
                        <span class="text-slate-400 italic" x-text="'(hasil filter)'"></span>
                    </template>
                </p>
            </div>

            <!-- Page Number Buttons -->
            <div class="flex items-center gap-1 self-end sm:self-auto" x-show="totalItems > 0">
                <!-- Prev Button -->
                <button type="button"
                        @click="prevPage()"
                        :disabled="currentPage === 1"
                        :class="currentPage === 1 ? 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-400' : 'hover:bg-slate-100 text-slate-700 cursor-pointer'"
                        class="px-2.5 py-1 border border-slate-200 rounded-md text-xs font-medium transition-colors">
                    Sebelumnya
                </button>

                <!-- Dynamic Page Numbers -->
                <template x-for="(p, index) in pages" :key="index">
                    <div>
                        <template x-if="p === '...'">
                            <span class="px-2 py-1 text-slate-400 select-none">...</span>
                        </template>
                        <template x-if="p !== '...'">
                            <button type="button"
                                    @click="setPage(p)"
                                    :class="currentPage === p ? 'bg-emerald-600 text-white font-semibold shadow-xs' : 'border border-slate-200 hover:bg-slate-50 text-slate-700'"
                                    class="px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer"
                                    x-text="p">
                            </button>
                        </template>
                    </div>
                </template>

                <!-- Next Button -->
                <button type="button"
                        @click="nextPage()"
                        :disabled="currentPage === totalPages"
                        :class="currentPage === totalPages ? 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-400' : 'hover:bg-slate-100 text-slate-700 cursor-pointer'"
                        class="px-2.5 py-1 border border-slate-200 rounded-md text-xs font-medium transition-colors">
                    Selanjutnya
                </button>
            </div>
        </div>
    @endif
</div>
