<?php
// PATH: smk/config/sso.php  (FILE BARU)

return [
    /**
     * Base URL Identity Provider (auth service) - dipakai browser.
     */
    'auth_url' => env('SSO_AUTH_URL', 'http://localhost:5251'),

    /**
     * URL internal untuk server-to-server (token exchange, /api/user,
     * /api/logout) di dalam docker network. Port 5251 dilayani oleh
     * container `nginx`, bukan container `auth` (php-fpm).
     */
    'internal_auth_url' => env('SSO_INTERNAL_AUTH_URL', 'http://nginx:5251'),

    /**
     * Endpoint authorize di Identity Provider (Laravel Passport).
     * Di aplikasi auth endpoint ini adalah /oauth/authorize
     * (route /sso/authorize TIDAK ada di auth).
     */
    'authorize_url' => env('SSO_AUTHORIZE_URL', rtrim((string) env('SSO_AUTH_URL', 'http://localhost:5251'), '/') . '/oauth/authorize'),

    /**
     * Kredensial OAuth2 client untuk aplikasi SMK (tabel oauth_clients).
     */
    'client_id' => env('SSO_CLIENT_ID'),

    'client_secret' => env('SSO_CLIENT_SECRET'),

    'redirect_uri' => env('SSO_REDIRECT_URI', 'http://localhost:5253/auth/callback'),

    /**
     * Opsional: redirect setelah logout (mis. halaman login auth).
     */
    'logout_url' => env('SSO_LOGOUT_URL'),
];