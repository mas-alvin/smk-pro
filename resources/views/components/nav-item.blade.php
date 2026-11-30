@props([
    'href' => '#',
    'active' => false,
    'hasSubmenu' => false,
    'badge' => null,
])

<a href="{{ $href }}"
   {{ $attributes->merge([
       'class' => 'group flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-all duration-150 ' .
       ($active
           ? 'bg-emerald-600 text-white shadow-xs'
           : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70')
   ]) }}>
    <div class="flex items-center gap-2.5 truncate">
        @if(isset($icon))
            <span class="{{ $active ? 'text-white' : 'text-slate-400 group-hover:text-slate-600' }} shrink-0">
                {{ $icon }}
            </span>
        @endif
        <span class="truncate">{{ $slot }}</span>
    </div>

    @if($badge)
        <span class="ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-semibold {{ $active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600' }}">
            {{ $badge }}
        </span>
    @elseif($hasSubmenu)
        <svg class="w-3.5 h-3.5 ml-auto transition-transform duration-150 {{ $active ? 'text-white/80' : 'text-slate-400 group-hover:text-slate-600' }}" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
        </svg>
    @endif
</a>
