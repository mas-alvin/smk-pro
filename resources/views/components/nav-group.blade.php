@props([
    'title',
    'active' => false,
    'open' => false,
])

<div x-data="{ open: {{ $active || $open ? 'true' : 'false' }} }" class="space-y-0.5">
    <button @click="open = !open"
            type="button"
            class="w-full group flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-all duration-150 cursor-pointer {{ $active ? 'text-emerald-700 font-semibold bg-emerald-50/70' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70' }}">
        <div class="flex items-center gap-2.5 truncate">
            @if(isset($icon))
                <span class="{{ $active ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-600' }} shrink-0">
                    {{ $icon }}
                </span>
            @endif
            <span class="truncate">{{ $title }}</span>
        </div>
        <svg class="w-3.5 h-3.5 ml-auto text-slate-400 transition-transform duration-200"
             :class="{ 'rotate-180': open }"
             fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
        </svg>
    </button>

    <div x-show="open"
         x-transition:enter="transition ease-out duration-150"
         x-transition:enter-start="opacity-0 -translate-y-1"
         x-transition:enter-end="opacity-100 translate-y-0"
         class="pl-7 pr-2 space-y-0.5 pt-0.5 pb-1"
         style="display: none;">
        {{ $slot }}
    </div>
</div>
