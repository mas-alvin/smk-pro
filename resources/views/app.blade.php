@php
    $runtimeAppearance = app(\App\Services\SystemSettingService::class)->getRuntimeAppearanceConfig();
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="h-full bg-slate-50 dark:bg-[#070b12]">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title inertia>{{ $runtimeAppearance['app_name'] ?? config('institution.name', 'e-SMK MT Pro') }}</title>

    <link rel="icon" type="image/png" href="{{ asset('images/logo-pesantren.png') }}">
    <link rel="shortcut icon" href="{{ asset('favicon.ico') }}">

    <script>
        (function () {
            const saved = localStorage.getItem('sidebar_collapsed');
            const isTablet = window.innerWidth >= 1024 && window.innerWidth < 1280;
            if (saved === 'true' || (saved === null && isTablet)) {
                document.documentElement.classList.add('sidebar-is-collapsed');
            }

            const defaultTheme = @json($runtimeAppearance['theme_mode'] ?? 'system');
            const storedTheme = localStorage.getItem('smk_theme_mode') || defaultTheme || 'system';
            const isDark = storedTheme === 'dark' || (storedTheme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
            document.documentElement.classList.toggle('dark', Boolean(isDark));
            document.documentElement.dataset.themeMode = storedTheme;

            const defaultTemplate = @json($runtimeAppearance['style_template'] ?? 'emerald_classic');
            const storedTemplate = localStorage.getItem('smk_style_template') || defaultTemplate || 'emerald_classic';
            document.documentElement.dataset.styleTemplate = storedTemplate;
        })();
    </script>

    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @inertiaHead
</head>
<body class="h-full font-sans antialiased text-slate-800 bg-slate-50 dark:text-slate-100 dark:bg-[#070b12]">
    @inertia
</body>
</html>
