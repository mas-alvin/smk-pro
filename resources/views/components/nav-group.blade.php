@props([
    'title',
    'active' => false,
    'open' => false,
])

<div x-data="{ open: {{ ($active || $open) ? 'true' : 'false' }} }" class="space-y-0.5">
    <button @click="if (sidebarCollapsed) { toggleSidebar(); open = true; } else { open = !open }"
            type="button"
            :title="sidebarCollapsed ? '{{ $title }}' : ''"
            :class="sidebarCollapsed ? 'w-10 h-10 mx-auto justify-center p-0 rounded-lg' : 'w-full justify-between px-3 py-2 rounded-lg'"
            class="desktop-sidebar-nav-item group/grp flex items-center text-xs font-medium cursor-pointer relative shrink-0 transition-all duration-200 w-full justify-between px-3 py-2 rounded-lg {{ $active ? 'bg-emerald-600 text-white font-semibold shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80' }}">
        
        <div class="flex items-center min-w-0" :class="sidebarCollapsed ? 'justify-center w-full' : 'gap-2.5'">
            @if(isset($icon))
                <span class="{{ $active ? 'text-white' : 'text-slate-500 group-hover/grp:text-slate-800' }} shrink-0 flex items-center justify-center w-5 h-5 transition-colors">
                    {{ $icon }}
                </span>
            @endif
            <div class="overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] text-left"
                 :class="sidebarCollapsed ? 'max-w-0 opacity-0 -translate-x-2 pointer-events-none' : 'max-w-[170px] opacity-100 translate-x-0'">
                <span class="truncate block">{{ $title }}</span>
            </div>
        </div>

        <div class="overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ml-auto"
             :class="sidebarCollapsed ? 'max-w-0 opacity-0 pointer-events-none' : 'max-w-6 opacity-100'">
            <svg class="w-3.5 h-3.5 sidebar-accordion-chevron {{ $active ? 'text-white/90' : 'text-slate-400 group-hover/grp:text-slate-600' }} {{ ($active || $open) ? 'is-open' : '' }}"
                 :class="{ 'is-open': open && !sidebarCollapsed }"
                 fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
        </div>
    </button>

    <!-- Ultra-Smooth Accordion Dropdown using Clean Dedicated Class Toggle -->
    <div class="sidebar-accordion {{ ($active || $open) ? 'is-open' : '' }}"
         :class="{ 'is-open': open && !sidebarCollapsed }">
        <div class="overflow-hidden">
            <div class="pl-7 pr-2 space-y-0.5 pb-1">
                {{ $slot }}
            </div>
        </div>
    </div>
</div>
