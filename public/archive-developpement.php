<?php
declare(strict_types=1);

require __DIR__ . '/archive-developpement-auth.php';

archive_preview_boot();

$password = archive_preview_password();
$authenticated = $password !== '' && archive_preview_is_authenticated();
$ip = archive_preview_client_ip();
$error = '';
$locked = archive_preview_is_locked($ip);

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !$authenticated && !$locked) {
    $submitted = isset($_POST['password']) && is_string($_POST['password']) ? $_POST['password'] : '';
    if ($password !== '' && archive_preview_password_matches($password, $submitted)) {
        archive_preview_clear_failures($ip);
        archive_preview_login();
        header('Location: /archive-developpement', true, 303);
        exit;
    }
    archive_preview_register_failure($ip);
    $locked = archive_preview_is_locked($ip);
    $error = 'Mot de passe incorrect.';
}

if ($authenticated) {
    $index = __DIR__ . '/index.html';
    if (!is_readable($index)) {
        http_response_code(503);
        header('Content-Type: text/plain; charset=utf-8');
        echo 'Archives indisponibles.';
        exit;
    }
    header('Content-Type: text/html; charset=utf-8');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    readfile($index);
    exit;
}

http_response_code($locked ? 429 : 401);
archive_preview_render_login($error, $locked);
