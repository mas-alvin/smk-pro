@props([
    'align' => 'right',
    'width' => 'w-52',
    'contentClasses' => 'py-1.5 bg-white',
])

@php
$alignmentClasses = match ($align) {
    'left' => 'origin-top-left left-0',
    'top' => 'origin-top',
    'right' => 'origin-top-right right-0',
    default => 'origin-top-right right-0',
};
@endphp

<div class="relative inline-block text-left" x-data="{ open: false }" @click.outside="open = false" @close.stop="open = false">
    <div @click="open = !open">
        {{ $trigger }}
    </div>

    <div x-show="open"
         x-transition:enter="transition cubic-bezier(0.16, 1, 0.3, 1) duration-200"
         x-transition:enter-start="opacity-0 -translate-y-1 scale-[0.98]"
         x-transition:enter-end="opacity-100 translate-y-0 scale-100"
         x-transition:leave="transition ease-in duration-120"
         x-transition:leave-start="opacity-100 translate-y-0 scale-100"
         x-transition:leave-end="opacity-0 -translate-y-1 scale-[0.98]"
         class="absolute z-50 mt-1.5 {{ $width }} rounded-lg shadow-lg border border-slate-200/90 ring-1 ring-black/5 divide-y divide-slate-100 {{ $alignmentClasses }} {{ $contentClasses }}"
         style="display: none;"
         @click="open = false">
        {{ $content }}
    </div>
</div>
