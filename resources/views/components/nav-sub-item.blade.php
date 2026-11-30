@props([
    'href' => '#',
    'active' => false,
    'badge' => null,
])

<a href="{{ $href }}"
   class="flex items-center justify-between px-3 py-1.5 text-xs rounded-md transition-all duration-150 {{ $active ? 'bg-emerald-600 text-white font-semibold shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70' }}">
    <span class="truncate">{{ $slot }}</span>
    @if($badge)
        <span class="text-[10px] font-semibold px-1.5 py-0.2 rounded-full {{ $active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500' }}">
            {{ $badge }}
        </span>
    @endif
</a>
