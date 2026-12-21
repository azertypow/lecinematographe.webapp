<?php
declare(strict_types=1);

const ARCHIVE_PREVIEW_COOKIE = 'lc_archive_preview';
const ARCHIVE_PREVIEW_MAX_ATTEMPTS = 5;
const ARCHIVE_PREVIEW_WINDOW_SECONDS = 900;
const ARCHIVE_PREVIEW_SESSION_SECONDS = 43200;

function archive_preview_boot(): void
{
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || ((int) ($_SERVER['SERVER_PORT'] ?? 0) === 443)
        || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');

    session_name(ARCHIVE_PREVIEW_COOKIE);
    session_set_cookie_params([
        'lifetime' => ARCHIVE_PREVIEW_SESSION_SECONDS,
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }
}

function archive_preview_password(): string
{
    $fromEnv = getenv('ARCHIVE_DEVELOPPEMENT_PASSWORD');
    if (is_string($fromEnv) && $fromEnv !== '') {
        return $fromEnv;
    }
    if (!empty($_SERVER['ARCHIVE_DEVELOPPEMENT_PASSWORD']) && is_string($_SERVER['ARCHIVE_DEVELOPPEMENT_PASSWORD'])) {
        return $_SERVER['ARCHIVE_DEVELOPPEMENT_PASSWORD'];
    }

    $candidates = [
        dirname(__DIR__, 2) . '/archive-developpement.env',
        dirname(__DIR__) . '/archive-developpement.env',
    ];
    foreach ($candidates as $file) {
        if (!is_readable($file)) {
            continue;
        }
        $lines = file($file, FILE_IGNORE_NEW_LINES);
        if ($lines === false) {
            continue;
        }
        foreach ($lines as $line) {
            $line = trim($line);
            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }
            if (str_starts_with($line, 'ARCHIVE_DEVELOPPEMENT_PASSWORD=')) {
                return trim(substr($line, strlen('ARCHIVE_DEVELOPPEMENT_PASSWORD=')), " \t\"'");
            }
        }
    }

    return '';
}

function archive_preview_is_authenticated(): bool
{
    if (empty($_SESSION['archive_preview_ok']) || $_SESSION['archive_preview_ok'] !== true) {
        return false;
    }
    $expires = (int) ($_SESSION['archive_preview_expires'] ?? 0);
    return $expires > time();
}

function archive_preview_password_matches(string $expected, string $submitted): bool
{
    return hash_equals(hash('sha256', $expected), hash('sha256', $submitted));
}

function archive_preview_login(): void
{
    session_regenerate_id(true);
    $_SESSION['archive_preview_ok'] = true;
    $_SESSION['archive_preview_expires'] = time() + ARCHIVE_PREVIEW_SESSION_SECONDS;
}

function archive_preview_client_ip(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    return is_string($ip) && $ip !== '' ? $ip : 'unknown';
}

function archive_preview_attempts_file(): string
{
    $dir = dirname(__DIR__, 2) . '/tmp';
    if (!is_dir($dir)) {
        $dir = sys_get_temp_dir();
    }
    return rtrim($dir, '/') . '/lc-archive-preview-attempts.json';
}

function archive_preview_read_attempts(): array
{
    $file = archive_preview_attempts_file();
    if (!is_readable($file)) {
        return [];
    }
    $raw = file_get_contents($file);
    $data = is_string($raw) ? json_decode($raw, true) : null;
    return is_array($data) ? $data : [];
}

function archive_preview_write_attempts(array $data): void
{
    $file = archive_preview_attempts_file();
    $handle = fopen($file, 'c+');
    if ($handle === false) {
        return;
    }
    flock($handle, LOCK_EX);
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode($data));
    fflush($handle);
    flock($handle, LOCK_UN);
    fclose($handle);
}

function archive_preview_is_locked(string $ip): bool
{
    $data = archive_preview_read_attempts();
    if (!isset($data[$ip]) || !is_array($data[$ip])) {
        return false;
    }
    $resetAt = (int) ($data[$ip]['resetAt'] ?? 0);
    if (time() > $resetAt) {
        return false;
    }
    return (int) ($data[$ip]['count'] ?? 0) >= ARCHIVE_PREVIEW_MAX_ATTEMPTS;
}

function archive_preview_register_failure(string $ip): void
{
    $data = archive_preview_read_attempts();
    $now = time();
    $current = isset($data[$ip]) && is_array($data[$ip]) ? $data[$ip] : ['count' => 0, 'resetAt' => $now + ARCHIVE_PREVIEW_WINDOW_SECONDS];
    if ($now > (int) ($current['resetAt'] ?? 0)) {
        $current = ['count' => 0, 'resetAt' => $now + ARCHIVE_PREVIEW_WINDOW_SECONDS];
    }
    $current['count'] = (int) $current['count'] + 1;
    $data[$ip] = $current;
    archive_preview_write_attempts($data);
}

function archive_preview_clear_failures(string $ip): void
{
    $data = archive_preview_read_attempts();
    unset($data[$ip]);
    archive_preview_write_attempts($data);
}

function archive_preview_render_login(string $error, bool $locked): void
{
    $message = $locked ? 'Trop de tentatives. Réessayez plus tard.' : $error;
    header('Content-Type: text/html; charset=utf-8');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    $safeMessage = htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    echo <<<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow, noarchive">
    <title>Archives — Le Cinématographe</title>
    <style>
        @font-face {
            font-family: "DIN Dong";
            src: url("/fonts/DINdong.woff2") format("woff2");
            font-weight: 400;
            font-style: normal;
        }
        * { box-sizing: border-box; }
        html, body {
            margin: 0;
            min-height: 100%;
            background: #000;
            color: #fff;
            font-family: "DIN Dong", Arial, sans-serif;
        }
        main {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 2rem 1.25rem;
        }
        img {
            display: block;
            width: min(280px, 78vw);
            height: auto;
            margin-bottom: 2.5rem;
        }
        form {
            width: min(320px, 100%);
            display: flex;
            flex-direction: column;
            gap: 0.85rem;
        }
        label {
            font-size: 0.78rem;
            letter-spacing: 0.08em;
            text-transform: uppercase;
        }
        input {
            width: 100%;
            min-height: 48px;
            padding: 0 0.85rem;
            border: 1px solid #fff;
            background: #000;
            color: #fff;
            font: inherit;
        }
        button {
            min-height: 48px;
            border: 0;
            background: #fff;
            color: #000;
            font: inherit;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            cursor: pointer;
        }
        .error {
            min-height: 1.2em;
            margin: 0;
            color: #fff;
            font-size: 0.85rem;
        }
    </style>
</head>
<body>
    <main>
        <img src="/images/leCinematographe-logo_type--white.svg" alt="Le Cinématographe">
        <form method="post" action="/archive-developpement">
            <label for="archive-password">Mot de passe</label>
            <input id="archive-password" name="password" type="password" autocomplete="current-password" required>
            <button type="submit">Accéder aux archives</button>
            <p class="error" role="alert">{$safeMessage}</p>
        </form>
    </main>
</body>
</html>
HTML;
}
