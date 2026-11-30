@props([
    'title',
    'active' => false,
    'open' => false,
])

<div x-data="{ open: {{ $active || $open ? 'true' : 'false' }} }" class="space-y-0.5">
    <button @click="if (sidebarCollapsed) { sidebarCollapsed = false; open = true; } else { open = !open }"
            type="button"
            :title="sidebarCollapsed ? '{{ $title }}' : ''"
            :class="sidebarCollapsed ? 'w-10 h-10 mx-auto justify-center p-0 rounded-lg' : 'w-full justify-between px-3 py-2 rounded-lg'"
            class="w-full justify-between px-3 py-2 rounded-md group flex items-center text-xs font-medium cursor-pointer relative shrink-0 {{ $active ? 'bg-emerald-600 text-white font-semibold shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70' }}">
        <div class="flex items-center min-w-0" :class="sidebarCollapsed ? 'justify-center w-full' : 'gap-2.5'">
            @if(isset($icon))
                <span class="{{ $active ? 'text-white' : 'text-slate-400 group-hover:text-slate-600' }} shrink-0 flex items-center justify-center w-5 h-5 transition-colors">
                    {{ $icon }}
                </span>
            @endif
            <div class="overflow-hidden whitespace-nowrap transition-all duration-200 ease-out text-left"
                 :class="sidebarCollapsed ? 'max-w-0 opacity-0 -translate-x-2 pointer-events-none hidden' : 'max-w-[170px] opacity-100 translate-x-0'">
                <span class="truncate block">{{ $title }}</span>
            </div>
        </div>
        <div class="overflow-hidden whitespace-nowrap transition-all duration-200 ease-out ml-auto"
             :class="sidebarCollapsed ? 'hidden' : 'block'">
            <svg class="w-3.5 h-3.5 {{ $active ? 'text-white/90' : 'text-slate-400' }} transition-transform duration-200"
                 :class="{ 'rotate-180': open }"
                 fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
        </div>
    </button>

    <div x-show="open && !sidebarCollapsed"
         x-transition:enter="transition ease-out duration-200"
         x-transition:enter-start="opacity-0 -translate-y-1.5"
         x-transition:enter-end="opacity-100 translate-y-0"
         x-transition:leave="transition ease-in duration-150"
         x-transition:leave-start="opacity-100 translate-y-0"
         x-transition:leave-end="opacity-0 -translate-y-1.5"
         class="pl-7 pr-2 space-y-0.5 pt-0.5 pb-1"
         style="display: none;">
        {{ $slot }}
    </div>
</div>
