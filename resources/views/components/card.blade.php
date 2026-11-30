@props([
    'title' => null,
    'subtitle' => null,
    'icon' => null,
    'badge' => null,
])

<div {{ $attributes->merge(['class' => 'bg-white rounded-lg border border-slate-200/90 shadow-2xs transition-shadow duration-200 hover:shadow-xs']) }}>
    @if($title || isset($header) || isset($actions))
        <div class="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div class="flex items-start gap-3">
                @if(isset($icon))
                    <div class="p-1.5 rounded-md shrink-0">
                        {{ $icon }}
                    </div>
                @endif
                <div>
                    @if(isset($header))
                        {{ $header }}
                    @else
                        <div class="flex items-center gap-2">
                            <h3 class="font-semibold text-slate-800 text-sm md:text-base">{{ $title }}</h3>
                            @if(isset($badge))
                                {{ $badge }}
                            @endif
                        </div>
                        @if($subtitle)
                            <p class="text-xs text-slate-500 mt-0.5">{{ $subtitle }}</p>
                        @endif
                    @endif
                </div>
            </div>

            @if(isset($actions))
                <div class="flex items-center gap-2 shrink-0">
                    {{ $actions }}
                </div>
            @endif
        </div>
    @endif

    <div class="p-5">
        {{ $slot }}
    </div>

    @if(isset($footer))
        <div class="px-5 py-3 bg-slate-50/60 rounded-b-lg border-t border-slate-100 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            {{ $footer }}
        </div>
    @endif
</div>
