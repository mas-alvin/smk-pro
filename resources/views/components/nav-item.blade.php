@props([
    'href' => '#',
    'active' => false,
    'badge' => null,
    'title' => null,
])

<a href="{{ $href }}"
   :title="sidebarCollapsed ? '{{ $title ?? '' }}' : ''"
   class="desktop-sidebar-nav-item group flex items-center text-xs font-medium relative shrink-0 transition-all duration-200 cursor-pointer w-full justify-between px-3 py-2 rounded-lg {{ $active ? 'bg-emerald-600 text-white shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80' }}">
    <div class="desktop-sidebar-nav-item-inner flex items-center min-w-0 gap-2.5">
        @if(isset($icon))
            <span class="{{ $active ? 'text-white' : 'text-slate-500 group-hover:text-slate-800' }} shrink-0 flex items-center justify-center w-5 h-5 transition-colors">
                {{ $icon }}
            </span>
        @endif
        <div class="desktop-sidebar-hide-collapsed overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] max-w-[165px] opacity-100 translate-x-0">
            <span class="truncate block">{{ $slot }}</span>
        </div>
    </div>

    @if($badge)
        <span class="desktop-sidebar-hide-collapsed ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-semibold transition-all duration-300 {{ $active ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200' }}">
            {{ $badge }}
        </span>
    @endif
</a>
