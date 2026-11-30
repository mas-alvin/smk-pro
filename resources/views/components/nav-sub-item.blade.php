@props([
    'href' => '#',
    'active' => false,
    'badge' => null,
])

<a href="{{ $href }}"
   class="flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md transition-colors {{ $active ? 'bg-emerald-50 text-emerald-800 font-semibold border-l-2 border-emerald-600' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/70' }}">
    <span class="truncate">{{ $slot }}</span>
    @if($badge)
        <span class="text-[10px] font-semibold px-1.5 py-0.2 rounded-full {{ $active ? 'bg-emerald-200/80 text-emerald-800' : 'bg-slate-100 text-slate-500' }}">
            {{ $badge }}
        </span>
    @endif
</a>
