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
