@props([
    'variant' => 'emerald',
    'size' => 'sm',
])

@php
$baseClasses = 'inline-flex items-center font-medium rounded-full transition-colors';

$variantClasses = match($variant) {
    'emerald' => 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    'blue' => 'bg-blue-50 text-blue-700 border border-blue-200/80',
    'purple' => 'bg-purple-50 text-purple-700 border border-purple-200/80',
    'orange' => 'bg-orange-50 text-orange-700 border border-orange-200/80',
    'gray' => 'bg-slate-100 text-slate-700 border border-slate-200',
    'dark' => 'bg-slate-900 text-white',
    'outline-emerald' => 'bg-transparent text-emerald-600 border border-emerald-400',
    'outline-gray' => 'bg-white text-slate-600 border border-slate-200',
    default => 'bg-slate-100 text-slate-700 border border-slate-200',
};

$sizeClasses = match($size) {
    'xs' => 'text-[10px] px-2 py-0.5 leading-tight',
    'sm' => 'text-xs px-2.5 py-1',
    'md' => 'text-sm px-3 py-1.5',
    default => 'text-xs px-2.5 py-1',
};
@endphp

<span {{ $attributes->merge(['class' => "$baseClasses $variantClasses $sizeClasses"]) }}>
    {{ $slot }}
</span>
