<?php

return [
    'enabled' => env('SSO_ENABLED', true),
    'auth_url' => env('SSO_AUTH_URL', 'http://localhost:5251'),
    'internal_auth_url' => env('SSO_INTERNAL_AUTH_URL', 'http://nginx:5251'),
    'authorize_url' => env('SSO_AUTHORIZE_URL', rtrim((string) env('SSO_AUTH_URL', 'http://localhost:5251'), '/').'/oauth/authorize'),
    'client_id' => env('SSO_CLIENT_ID'),
    'client_secret' => env('SSO_CLIENT_SECRET'),
    'redirect_uri' => env('SSO_REDIRECT_URI', 'http://localhost:5253/auth/callback'),
];
