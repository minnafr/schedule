<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJson(['ok' => false, 'message' => 'Method not allowed.'], 405);
}

// ─── تدمير الجلسة بالكامل ─────────────────────────────────────────────────
$_SESSION = [];

// حذف كوكيز الجلسة من المتصفح
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(
        session_name(),
        '',
        time() - 42000,
        $params['path'],
        $params['domain'],
        $params['secure'],
        $params['httponly']
    );
}

session_destroy();

sendJson(['ok' => true, 'message' => 'Logged out successfully.']);