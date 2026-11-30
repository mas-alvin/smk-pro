@props([
    'title',
    'value',
    'unit' => '',
    'subtitle' => '',
    'color' => 'blue',
])

@php
$borderAccent = match($color) {
    'blue' => 'border-l-4 border-l-blue-500',
    'emerald' => 'border-l-4 border-l-emerald-500',
    'purple' => 'border-l-4 border-l-purple-500',
    'orange' => 'border-l-4 border-l-orange-500',
    default => 'border-l-4 border-l-slate-400',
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

<div {{ $attributes->merge(['class' => "bg-white rounded-xl border border-slate-200/90 p-4 shadow-xs hover:shadow-md transition-all duration-200 $borderAccent flex items-center justify-between gap-3"]) }}>
    <div class="flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-lg {{ $iconBg }} flex items-center justify-center shrink-0">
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
