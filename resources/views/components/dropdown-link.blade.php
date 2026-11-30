@props([
    'active' => false,
])

<a {{ $attributes->merge([
    'class' => 'w-full text-left px-3.5 py-2 text-xs font-medium transition-colors flex items-center justify-between ' .
    ($active
        ? 'bg-emerald-50 text-emerald-800 font-semibold'
        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900')
]) }}>
    {{ $slot }}
</a>
