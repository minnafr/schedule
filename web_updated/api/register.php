<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJson(['ok' => false, 'message' => 'Method not allowed.'], 405);
}

// ─── قراءة المدخلات ────────────────────────────────────────────────────────
$input    = json_decode(file_get_contents('php://input') ?: '', true);
$username = trim((string)($input['username'] ?? ''));
$password = (string)($input['password'] ?? '');
$fullName = trim((string)($input['fullName'] ?? ''));

// ─── التحقق من صحة اسم المستخدم ───────────────────────────────────────────
if (
    $username === ''
    || strlen($username) < 2
    || preg_match('/\s/', $username)
    || !preg_match('/^[a-zA-Z0-9_]+$/', $username)
) {
    sendJson(['ok' => false, 'message' => 'Invalid username format.'], 422);
}

// ─── التحقق من صحة كلمة المرور ────────────────────────────────────────────
if (
    $password === ''
    || strlen($password) < 6
    || !preg_match('/^[A-Z]/', $password)
    || !preg_match('/[0-9]/', $password)
    || !preg_match('/[^a-zA-Z0-9]/', $password)
    || preg_match('/\s/', $password)
) {
    sendJson(['ok' => false, 'message' => 'Password does not meet security rules.'], 422);
}

// إذا لم يُدخل الاسم الكامل نستخدم اسم المستخدم بديلاً
if ($fullName === '') {
    $fullName = $username;
}

// ─── حفظ المستخدم في قاعدة البيانات ──────────────────────────────────────
try {
    $pdo = db();

    // التحقق من عدم وجود اسم المستخدم مسبقاً
    $check = $pdo->prepare('SELECT id FROM users WHERE username = :username LIMIT 1');
    $check->execute(['username' => $username]);
    if ($check->fetch()) {
        sendJson(['ok' => false, 'message' => 'Username already exists.'], 409);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO users (username, full_name, password_hash)
         VALUES (:username, :full_name, :password_hash)'
    );
    $stmt->execute([
        'username'      => $username,
        'full_name'     => $fullName,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    ]);
} catch (PDOException $e) {
    error_log('Register failed: ' . $e->getMessage());
    sendJson([
        'ok' => false,
        'message' => 'Could not save user. Please try again.',
        'debug' => $e->getMessage(),
    ], 500);
}

// ─── إنشاء الجلسة بعد التسجيل ─────────────────────────────────────────────
// تجديد معرّف الجلسة لمنع Session Fixation
session_regenerate_id(true);

$_SESSION['user'] = [
    'username' => $username,
    'fullName' => $fullName,
];

sendJson([
    'ok'      => true,
    'message' => 'Registration successful.',
    'user'    => $_SESSION['user'],
]);