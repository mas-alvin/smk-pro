<!DOCTYPE html>
<html lang="id" class="h-full">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gagal Autentikasi SSO | SMK Pro</title>
    <style>
        body {
            min-height: 100vh;
            margin: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #f8fafc;
            font-family: system-ui, -apple-system, sans-serif;
            color: #0f172a;
        }
        .card {
            width: 100%;
            max-width: 480px;
            margin: 1.5rem;
            background: #ffffff;
            border-radius: 1rem;
            border: 1px solid #e2e8f0;
            box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
            padding: 2rem;
            text-align: center;
        }
        .badge {
            display: inline-block;
            padding: 0.25rem 0.75rem;
            border-radius: 9999px;
            background: #fef2f2;
            color: #dc2626;
            font-size: 0.75rem;
            font-weight: 600;
            margin-bottom: 1rem;
        }
        h1 { margin: 0 0 0.75rem; font-size: 1.375rem; }
        p { margin: 0 0 1.5rem; color: #475569; line-height: 1.6; font-size: 0.9375rem; }
        .actions { display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }
        a {
            display: inline-block;
            padding: 0.625rem 1.125rem;
            border-radius: 0.625rem;
            text-decoration: none;
            font-size: 0.875rem;
            font-weight: 600;
        }
        .btn-primary { background: #047857; color: #ffffff; }
        .btn-secondary { background: #f1f5f9; color: #334155; }
    </style>
</head>
<body>
    <div class="card">
        <span class="badge">SSO Callback Error</span>
        <h1>Autentikasi SSO Gagal</h1>
        <p>{{ $message ?? 'Autentikasi SSO gagal atau sesi sudah tidak berlaku.' }}</p>
        <div class="actions">
            <a href="{{ route('sso.login') }}" class="btn-primary">Coba Login Ulang</a>
            <a href="{{ rtrim(config('sso.auth_url'), '/') }}/profile" class="btn-secondary">Kembali ke Portal Auth</a>
        </div>
    </div>
</body>
</html>
