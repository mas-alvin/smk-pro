@props([
    'breadcrumb' => [],
    'title' => '',
    'description' => null,
    'variant' => 'list',
    'eyebrow' => null,
    'backHref' => null,
    'backTooltip' => 'Kembali ke daftar',
    'primaryAction' => null,
    'secondaryActions' => [],
    'tabs' => [],
])

@php
    $firstSecondary = $secondaryActions[0] ?? null;
    $overflowActions = count($secondaryActions) > 1 ? array_slice($secondaryActions, 1) : [];
@endphp

<div class="space-y-4">
    <!-- Title Row & Description (Breadcrumb moved to TopBar navbar) -->
    <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div class="min-w-0 space-y-1">
            @if($variant === 'hub' && $eyebrow)
                <p class="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">{{ $eyebrow }}</p>
            @endif

            <div class="flex items-center gap-3 min-w-0">
                @if($variant === 'detail' && $backHref)
                    <a href="{{ $backHref }}"
                       title="{{ $backTooltip }}"
                       aria-label="{{ $backTooltip }}"
                       class="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 flex items-center justify-center shrink-0 transition-colors">
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                    </a>
                @endif

                <h1 class="text-2xl leading-8 font-semibold text-slate-900 tracking-tight truncate">
                    {{ $title }}
                </h1>
            </div>

            @if($description)
                <p class="text-sm leading-5 text-slate-500 line-clamp-2 max-w-3xl">
                    {{ $description }}
                </p>
            @endif
        </div>

        @if($primaryAction || count($secondaryActions) > 0)
            <div class="flex items-center gap-2 shrink-0 flex-wrap">
                @if($firstSecondary)
                    @if(!empty($firstSecondary['href']))
                        <a href="{{ $firstSecondary['href'] }}"
                           class="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs">
                            {{ $firstSecondary['label'] }}
                        </a>
                    @else
                        <button type="button"
                                @if(!empty($firstSecondary['onClick'])) @click="{{ $firstSecondary['onClick'] }}" @endif
                                class="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs cursor-pointer">
                            {{ $firstSecondary['label'] }}
                        </button>
                    @endif
                @endif

                @if(count($secondaryActions) > 0)
                    <div x-data="{ openMore: false }"
                         @click.outside="openMore = false"
                         class="relative {{ count($overflowActions) === 0 ? 'xl:hidden' : '' }}">
                        <button @click="openMore = !openMore"
                                type="button"
                                class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs cursor-pointer">
                            <span>Lainnya</span>
                            <svg class="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>

                        <div x-show="openMore"
                             x-transition
                             class="absolute right-0 mt-1.5 w-48 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-30 text-xs"
                             style="display: none;">
                            @if($firstSecondary)
                                <div class="xl:hidden">
                                    @if(!empty($firstSecondary['href']))
                                        <a href="{{ $firstSecondary['href'] }}" class="block px-3 py-2 text-slate-700 hover:bg-slate-50">{{ $firstSecondary['label'] }}</a>
                                    @else
                                        <button type="button" @click="openMore = false; {{ $firstSecondary['onClick'] ?? '' }}" class="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 cursor-pointer">{{ $firstSecondary['label'] }}</button>
                                    @endif
                                </div>
                            @endif

                            @foreach($overflowActions as $act)
                                @if(!empty($act['href']))
                                    <a href="{{ $act['href'] }}" class="block px-3 py-2 text-slate-700 hover:bg-slate-50">{{ $act['label'] }}</a>
                                @else
                                    <button type="button" @click="openMore = false; {{ $act['onClick'] ?? '' }}" class="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 cursor-pointer">{{ $act['label'] }}</button>
                                @endif
                            @endforeach
                        </div>
                    </div>
                @endif

                @if($primaryAction)
                    @if(!empty($primaryAction['href']))
                        <a href="{{ $primaryAction['href'] }}"
                           class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors">
                            {{ $primaryAction['label'] }}
                        </a>
                    @else
                        <button type="button"
                                @if(!empty($primaryAction['onClick'])) @click="{{ $primaryAction['onClick'] }}" @endif
                                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer">
                            {{ $primaryAction['label'] }}
                        </button>
                    @endif
                @endif
            </div>
        @endif
    </div>

    @if(count($tabs) > 0)
        <div class="border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
            @foreach($tabs as $tab)
                <a href="{{ $tab['href'] }}"
                   class="px-3.5 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap {{ !empty($tab['active']) ? 'border-emerald-600 text-emerald-700 font-semibold' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300' }}">
                    {{ $tab['label'] }}
                </a>
            @endforeach
        </div>
    @endif

    @if(isset($context))
        <div>
            {{ $context }}
        </div>
    @endif
</div>
