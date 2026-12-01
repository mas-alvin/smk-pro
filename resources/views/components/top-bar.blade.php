@props([
    'systemIssue' => null,
    'breadcrumb' => [],
])

@php
    $normalizedBreadcrumb = array_values(array_slice($breadcrumb, 0, 4));
    $crumbCount = count($normalizedBreadcrumb);
@endphp

<header class="h-14 bg-white border-b border-slate-200/90 px-4 xl:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 shrink-0">
    <!-- Left: Sidebar Toggle & Breadcrumb -->
    <div class="flex items-center gap-3 min-w-0">
        <button @click="if (window.innerWidth < 1024) { toggleMobileSidebar() } else { toggleSidebar() }"
                type="button"
                aria-label="Toggle Sidebar"
                class="p-2 -ml-1 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                title="Lipat / Buka Sidebar">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
        </button>

        @if($crumbCount > 0)
            <div class="hidden sm:block h-4 w-px bg-slate-200 shrink-0" aria-hidden="true"></div>
            <nav aria-label="Breadcrumb" class="flex items-center text-[13px] leading-5 text-slate-500 min-w-0">
                <ol class="flex items-center gap-1.5 truncate">
                    @foreach($normalizedBreadcrumb as $idx => $crumb)
                        @php
                            $isFirst = $idx === 0;
                            $isLast = $idx === $crumbCount - 1;
                            $isMiddle = !$isFirst && !$isLast;
                        @endphp

                        @if($idx > 0)
                            <li class="{{ $isMiddle ? 'hidden sm:inline-flex' : 'inline-flex' }} items-center text-slate-300 shrink-0" aria-hidden="true">
                                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                                </svg>
                            </li>
                        @endif

                        @if($idx === 1 && $crumbCount > 2)
                            <li class="inline-flex sm:hidden items-center gap-1.5 relative" x-data="{ openMiddle: false }" @click.outside="openMiddle = false">
                                <span class="text-slate-300" aria-hidden="true">
                                    <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                                    </svg>
                                </span>
                                <button type="button"
                                        @click="openMiddle = !openMiddle"
                                        class="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 font-medium leading-none cursor-pointer"
                                        aria-label="Lihat jalur navigasi lengkap">
                                    ...
                                </button>
                                <div x-show="openMiddle"
                                     x-transition
                                     class="absolute left-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-30"
                                     style="display: none;">
                                    @foreach(array_slice($normalizedBreadcrumb, 1, -1) as $mid)
                                        @if(!empty($mid['href']))
                                            <a href="{{ $mid['href'] }}" class="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">{{ $mid['label'] }}</a>
                                        @else
                                            <span class="block px-3 py-1.5 text-xs text-slate-500">{{ $mid['label'] }}</span>
                                        @endif
                                    @endforeach
                                </div>
                            </li>
                        @endif

                        <li class="{{ $isMiddle ? 'hidden sm:inline-flex' : 'inline-flex' }} items-center truncate">
                            @if($isLast)
                                <span class="font-medium text-slate-900 truncate" aria-current="page">{{ $crumb['label'] }}</span>
                            @elseif(!empty($crumb['href']))
                                <a href="{{ $crumb['href'] }}" class="hover:text-emerald-700 transition-colors truncate">{{ $crumb['label'] }}</a>
                            @else
                                <span class="text-slate-500 truncate">{{ $crumb['label'] }}</span>
                            @endif
                        </li>
                    @endforeach
                </ol>
            </nav>
        @endif
    </div>

    <!-- Right: System Issue (conditional), Search Icon, Notifications, Global Profile -->
    <div class="flex items-center gap-2 sm:gap-3 shrink-0">
        @if($systemIssue)
            <div class="flex items-center gap-1.5 px-2.5 py-1 bg-rose-50 border border-rose-200 rounded-md text-rose-700 text-xs font-semibold" title="{{ $systemIssue }}">
                <span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                <span class="hidden lg:inline">{{ $systemIssue }}</span>
            </div>
        @endif

        <!-- Search Icon Button (left of notifications) -->
        <button @click="searchOpen = true"
                type="button"
                aria-label="Pencarian Global"
                title="Pencarian Global (Ctrl + K)"
                class="p-2 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer">
            <svg class="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
        </button>

        <!-- Notifications Dropdown -->
        <div x-data="{ open: false }" class="relative" @click.outside="open = false">
            <button @click="open = !open"
                    type="button"
                    aria-label="Notifikasi"
                    class="relative p-2 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer">
                <svg class="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <span class="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white"></span>
            </button>

            <div x-show="open"
                 x-transition
                 class="absolute right-0 mt-1.5 w-72 bg-white rounded-lg shadow-lg border border-slate-200/90 py-1 z-30 text-xs"
                 style="display: none;">
                <div class="px-3 py-2 border-b border-slate-100 flex items-center justify-between">
                    <span class="font-semibold text-slate-800">Notifikasi Sistem</span>
                    <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">2 Baru</span>
                </div>
                <a href="{{ route('kesiswaan.perizinan') }}" class="block px-3 py-2.5 hover:bg-slate-50 border-b border-slate-100/80">
                    <p class="font-medium text-slate-800">2 Pengajuan E-Perizinan menunggu persetujuan</p>
                    <p class="text-[11px] text-slate-400 mt-0.5">Baru saja</p>
                </a>
                <a href="{{ route('presensi.index') }}" class="block px-3 py-2.5 hover:bg-slate-50">
                    <p class="font-medium text-slate-800">Sinkronisasi gerbang pagi selesai</p>
                    <p class="text-[11px] text-slate-400 mt-0.5">07:15 WIB</p>
                </a>
            </div>
        </div>

        <!-- Global Profile Dropdown -->
        <div x-data="{ open: false }" class="relative" @click.outside="open = false">
            <button @click="open = !open"
                    type="button"
                    class="flex items-center gap-2 p-1 rounded-md hover:bg-slate-100/80 transition-colors focus:outline-hidden cursor-pointer">
                <div class="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-semibold text-xs shrink-0">
                    SA
                </div>
                <div class="hidden xl:block text-left">
                    <p class="text-xs font-semibold text-slate-800 leading-tight">Super Admin</p>
                    <p class="text-[10px] font-medium text-slate-500 leading-tight">Administrator Pusat</p>
                </div>
                <svg class="w-3.5 h-3.5 text-slate-400 hidden sm:block transition-transform duration-200" :class="{ 'rotate-180': open }" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            <div x-show="open"
                 x-transition
                 class="absolute right-0 mt-1.5 w-52 bg-white rounded-lg shadow-lg border border-slate-200/90 py-1 z-30 text-xs"
                 style="display: none;">
                <div class="px-3 py-2 border-b border-slate-100">
                    <p class="font-semibold text-slate-800">Super Admin</p>
                    <p class="text-[11px] text-slate-500 truncate">admin@almujtama.sch.id</p>
                </div>
                <a href="{{ route('pengaturan.setting') }}" class="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50">
                    Pengaturan Sistem
                </a>
                <div class="border-t border-slate-100 my-1"></div>
                <a href="{{ route('home') }}" class="flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50">
                    Keluar
                </a>
            </div>
        </div>
    </div>
</header>
