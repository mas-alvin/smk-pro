@props([
    'href' => '#',
    'active' => false,
    'hasSubmenu' => false,
    'badge' => null,
    'title' => null,
])

<a href="{{ $href }}"
   title="{{ $title ?? '' }}"
   :class="sidebarCollapsed ? 'w-10 h-10 mx-auto justify-center p-0 rounded-lg' : 'w-full justify-between px-3 py-2 rounded-md'"
   {{ $attributes->merge([
       'class' => 'w-full justify-between px-3 py-2 rounded-md group flex items-center text-xs font-medium relative shrink-0 ' .
       ($active
           ? 'bg-emerald-600 text-white shadow-xs font-semibold'
           : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70')
   ]) }}>
    <div class="flex items-center min-w-0" :class="sidebarCollapsed ? 'justify-center w-full' : 'gap-2.5'">
        @if(isset($icon))
            <span class="{{ $active ? 'text-white' : 'text-slate-400 group-hover:text-slate-600' }} shrink-0 flex items-center justify-center w-5 h-5 transition-colors">
                {{ $icon }}
            </span>
        @endif
        <div class="overflow-hidden whitespace-nowrap transition-all duration-200 ease-out"
             :class="sidebarCollapsed ? 'max-w-0 opacity-0 -translate-x-2 pointer-events-none hidden' : 'max-w-[170px] opacity-100 translate-x-0'">
            <span class="truncate block">{{ $slot }}</span>
        </div>
    </div>

    @if($badge)
        <span class="ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-semibold transition-all duration-200"
              :class="sidebarCollapsed ? 'hidden' : 'inline-block {{ $active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600' }}'">
            {{ $badge }}
        </span>
    @elseif($hasSubmenu)
        <div class="overflow-hidden whitespace-nowrap transition-all duration-200 ease-out ml-auto"
             :class="sidebarCollapsed ? 'hidden' : 'block'">
            <svg class="w-3.5 h-3.5 transition-transform duration-150 {{ $active ? 'text-white' : 'text-slate-400 group-hover:text-slate-600' }}" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
        </div>
    @endif
</a>
