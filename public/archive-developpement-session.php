<?php
declare(strict_types=1);

require __DIR__ . '/archive-developpement-auth.php';

archive_preview_boot();

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Cache-Control: no-store, no-cache, must-revalidate');

$password = archive_preview_password();
if ($password === '' || !archive_preview_is_authenticated()) {
    http_response_code(401);
    echo json_encode(['ok' => false]);
    exit;
}

echo json_encode(['ok' => true]);
