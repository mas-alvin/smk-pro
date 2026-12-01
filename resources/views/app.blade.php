<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="h-full bg-slate-50">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title inertia>{{ config('institution.name', "E-Al-Mujtama'") }} Pro</title>

    <link rel="icon" type="image/png" href="{{ asset('images/logo-pesantren.png') }}">
    <link rel="shortcut icon" href="{{ asset('favicon.ico') }}">

    <script>
        (function () {
            const saved = localStorage.getItem('sidebar_collapsed');
            const isTablet = window.innerWidth >= 1024 && window.innerWidth < 1280;
            if (saved === 'true' || (saved === null && isTablet)) {
                document.documentElement.classList.add('sidebar-is-collapsed');
            }
        })();
    </script>

    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @inertiaHead
</head>
<body class="h-full font-sans antialiased text-slate-800 bg-slate-50">
    @inertia
</body>
</html>
