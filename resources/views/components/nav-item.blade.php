@props([
    'href' => '#',
    'active' => false,
    'hasSubmenu' => false,
    'badge' => null,
    'title' => null,
])

<a href="{{ $href }}"
   :title="sidebarCollapsed ? '{{ $title ?? '' }}' : ''"
   :class="sidebarCollapsed ? 'w-10 h-10 mx-auto justify-center p-0 rounded-lg' : 'w-full justify-between px-3 py-2 rounded-lg'"
   class="desktop-sidebar-nav-item group flex items-center text-xs font-medium relative shrink-0 transition-all duration-200 cursor-pointer w-full justify-between px-3 py-2 rounded-lg {{ $active ? 'bg-emerald-600 text-white shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80' }}">
    <div class="flex items-center min-w-0" :class="sidebarCollapsed ? 'justify-center w-full' : 'gap-2.5'">
        @if(isset($icon))
            <span class="{{ $active ? 'text-white' : 'text-slate-500 group-hover:text-slate-800' }} shrink-0 flex items-center justify-center w-5 h-5 transition-colors">
                {{ $icon }}
            </span>
        @endif
        <div class="overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
             :class="sidebarCollapsed ? 'max-w-0 opacity-0 -translate-x-2 pointer-events-none' : 'max-w-[170px] opacity-100 translate-x-0'">
            <span class="truncate block">{{ $slot }}</span>
        </div>
    </div>

    @if($badge)
        <span class="ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-semibold transition-all duration-300"
              :class="sidebarCollapsed ? 'max-w-0 opacity-0 overflow-hidden pointer-events-none p-0 m-0' : 'inline-block {{ $active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600' }}'">
            {{ $badge }}
        </span>
    @elseif($hasSubmenu)
        <div class="overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ml-auto"
             :class="sidebarCollapsed ? 'max-w-0 opacity-0 pointer-events-none' : 'max-w-6 opacity-100'">
            <svg class="w-3.5 h-3.5 transition-transform duration-150 {{ $active ? 'text-white' : 'text-slate-400 group-hover:text-slate-600' }}" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
        </div>
    @endif
</a>
