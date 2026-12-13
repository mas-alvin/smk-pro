<?php
// PATH: smk/config/backoffice.php  (FILE BARU)

return [
    /**
     * Base URL API backoffice untuk panggilan server-to-server.
     * Di docker gunakan hostname service/nginx backoffice,
     * bukan localhost (localhost = container smk sendiri).
     */
    'api_url' => env('BACKOFFICE_API_URL', 'http://localhost:5252/api/v1'),

    /**
     * Cara smk mengautentikasi diri ke backoffice:
     *  - auto   : pakai access token SSO user yang sedang login bila ada, selain itu client credentials
     *  - user   : wajib token SSO user (tanpa fallback)
     *  - client : selalu client credentials (api_clients) - untuk cron/queue
     */
    'auth_mode' => env('BACKOFFICE_API_AUTH_MODE', 'auto'),

    // Kredensial M2M dari tabel api_clients (opsional bila hanya memakai mode user). di backoffice (secret = plaintext).
    'client_id' => env('BACKOFFICE_API_CLIENT_ID'),
    'client_secret' => env('BACKOFFICE_API_CLIENT_SECRET'),

    'timeout' => (int) env('BACKOFFICE_API_TIMEOUT', 10),
    'connect_timeout' => (int) env('BACKOFFICE_API_CONNECT_TIMEOUT', 3),
    'retries' => (int) env('BACKOFFICE_API_RETRIES', 2),

    // Cache data master yang jarang berubah (detik). 0 = nonaktif.
    'cache_ttl' => (int) env('BACKOFFICE_API_CACHE_TTL', 300),
];