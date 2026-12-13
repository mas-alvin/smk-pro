{{-- PATH: smk/resources/views/auth/sso-error.blade.php  (FILE BARU, buat folder auth jika belum ada) --}}
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Login SSO Gagal</title>
    <style>
        body { font-family: system-ui, sans-serif; background: #f3f4f6; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; }
        .card { background: #fff; padding: 32px; border-radius: 12px; max-width: 420px; box-shadow: 0 4px 20px rgba(0,0,0,.08); text-align: center; }
        h1 { font-size: 18px; margin: 0 0 8px; color: #044735; }
        p { color: #4b5563; font-size: 14px; margin: 0 0 20px; }
        a { display: inline-block; background: #044735; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-size: 14px; }
    </style>
</head>
<body>
    <div class="card">
        <h1>Login SSO Gagal</h1>
        <p>{{ $message }}</p>
        <a href="{{ route('sso.login') }}">Coba Login Lagi</a>
    </div>
</body>
</html>
