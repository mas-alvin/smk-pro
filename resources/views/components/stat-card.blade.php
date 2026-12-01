@props([
    'title',
    'value',
    'unit' => '',
    'subtitle' => '',
    'color' => 'blue',
])

@php
$accentBg = match($color) {
    'blue' => 'bg-blue-500',
    'emerald' => 'bg-emerald-500',
    'purple' => 'bg-purple-500',
    'orange' => 'bg-orange-500',
    default => 'bg-slate-400',
};

$iconBg = match($color) {
    'blue' => 'bg-blue-50 text-blue-600',
    'emerald' => 'bg-emerald-50 text-emerald-600',
    'purple' => 'bg-purple-50 text-purple-600',
    'orange' => 'bg-orange-50 text-orange-600',
    default => 'bg-slate-100 text-slate-600',
};

$subtitleColor = match($color) {
    'blue' => 'text-blue-600',
    'emerald' => 'text-slate-500',
    'purple' => 'text-slate-500',
    'orange' => 'text-slate-500',
    default => 'text-slate-500',
};
@endphp

<div {{ $attributes->merge(['class' => 'bg-white rounded-lg border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all duration-200 flex overflow-hidden']) }}>
    <!-- Straight vertical accent line on the left (never curves with the card border) -->
    <div class="w-[3px] shrink-0 {{ $accentBg }}"></div>

    <!-- Main Card Body -->
    <div class="p-4 flex-1 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3.5">
            <div class="w-10 h-10 rounded-md {{ $iconBg }} flex items-center justify-center shrink-0">
                {{ $slot }}
            </div>
            <div>
                <p class="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{{ $title }}</p>
                <div class="flex items-baseline gap-1.5 mt-0.5">
                    <span class="text-2xl font-bold text-slate-900 tracking-tight">{{ $value }}</span>
                    @if($unit)
                        <span class="text-xs text-slate-500 font-medium">{{ $unit }}</span>
                    @endif
                </div>
                @if($subtitle)
                    <p class="text-xs font-medium {{ $subtitleColor }} mt-0.5">{{ $subtitle }}</p>
                @endif
            </div>
        </div>
    </div>
</div>
