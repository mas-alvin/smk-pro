@props(['title'])

<div class="px-3 pt-4 pb-1.5">
    <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
        {{ $title ?? $slot }}
    </p>
</div>
