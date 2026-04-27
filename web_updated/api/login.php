<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJson(['ok' => false, 'message' => 'Method not allowed.'], 405);
}

$ip         = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$attemptKey = 'login_fails_' . md5($ip);
$lockoutKey = 'login_lock_'  . md5($ip);

if (isset($_SESSION[$lockoutKey]) && $_SESSION[$lockoutKey] > time()) {
    $wait = ceil(($_SESSION[$lockoutKey] - time()) / 60);
    sendJson([
        'ok'      => false,
        'message' => "Too many failed attempts. Try again in {$wait} minute(s).",
    ], 429);
}

$input    = json_decode(file_get_contents('php://input') ?: '', true);
$username = trim((string)($input['username'] ?? ''));
$password = (string)($input['password'] ?? '');

if ($username === '' || $password === '') {
    sendJson(['ok' => false, 'message' => 'Username and password are required.'], 422);
}

try {
    $pdo  = db();
    $stmt = $pdo->prepare(
        'SELECT username, full_name, password_hash, is_admin FROM users WHERE username = :username LIMIT 1'
    );
    $stmt->execute(['username' => $username]);
    $user = $stmt->fetch();
} catch (PDOException $e) {
    sendJson(['ok' => false, 'message' => 'Database error. Please try again later.'], 500);
}

if (!$user || !password_verify($password, (string)$user['password_hash'])) {
    $_SESSION[$attemptKey] = ($_SESSION[$attemptKey] ?? 0) + 1;
    if ($_SESSION[$attemptKey] >= 5) {
        $_SESSION[$lockoutKey]  = time() + 900;
        $_SESSION[$attemptKey] = 0;
        sendJson(['ok' => false, 'message' => 'Too many failed attempts. Account locked for 15 minutes.'], 429);
    }
    $remaining = 5 - $_SESSION[$attemptKey];
    sendJson(['ok' => false, 'message' => "Invalid credentials. {$remaining} attempt(s) remaining."], 401);
}

unset($_SESSION[$attemptKey], $_SESSION[$lockoutKey]);
session_regenerate_id(true);

$_SESSION['user'] = [
    'username' => $user['username'],
    'fullName' => $user['full_name'],
    'is_admin' => (bool)$user['is_admin'],
];

sendJson([
    'ok'      => true,
    'message' => 'Login successful.',
    'user'    => $_SESSION['user'],
]);
