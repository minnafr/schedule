<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

if (!isset($_SESSION['user']['username'])) {
    sendJson(['ok' => false, 'message' => 'Unauthorized.'], 401);
}

function isValidUsername(string $username): bool
{
    return $username !== ''
        && strlen($username) >= 2
        && !preg_match('/\s/', $username)
        && preg_match('/^[a-zA-Z0-9_]+$/', $username);
}

function isValidPassword(string $password): bool
{
    return $password !== ''
        && strlen($password) >= 6
        && preg_match('/^[A-Z]/', $password)
        && preg_match('/[0-9]/', $password)
        && preg_match('/[^a-zA-Z0-9]/', $password)
        && !preg_match('/\s/', $password);
}

try {
    $pdo = db();
    $stmt = $pdo->prepare(
        'SELECT id, username, full_name, password_hash FROM users WHERE username = :username LIMIT 1'
    );
    $stmt->execute(['username' => (string)$_SESSION['user']['username']]);
    $user = $stmt->fetch();
} catch (PDOException $e) {
    sendJson(['ok' => false, 'message' => 'Database error.'], 500);
}

if (!$user) {
    sendJson(['ok' => false, 'message' => 'Profile not found.'], 404);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    sendJson([
        'ok' => true,
        'user' => [
            'username' => $user['username'],
            'fullName' => $user['full_name'],
        ],
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJson(['ok' => false, 'message' => 'Method not allowed.'], 405);
}

$input = json_decode(file_get_contents('php://input') ?: '', true);
$fullName = trim((string)($input['fullName'] ?? ''));
$username = trim((string)($input['username'] ?? ''));
$currentPassword = (string)($input['currentPassword'] ?? '');
$newPassword = (string)($input['newPassword'] ?? '');
$confirmPassword = (string)($input['confirmPassword'] ?? '');

if ($fullName === '' || strlen($fullName) < 2) {
    sendJson(['ok' => false, 'message' => 'Full name must be at least 2 characters.'], 422);
}

if (!isValidUsername($username)) {
    sendJson(['ok' => false, 'message' => 'Invalid username format.'], 422);
}

try {
    $pdo = db();

    if ($username !== $user['username']) {
        $check = $pdo->prepare('SELECT id FROM users WHERE username = :username AND id <> :id LIMIT 1');
        $check->execute([
            'username' => $username,
            'id' => $user['id'],
        ]);

        if ($check->fetch()) {
            sendJson(['ok' => false, 'message' => 'Username already exists.'], 409);
        }
    }

    $passwordChangeRequested = $currentPassword !== '' || $newPassword !== '' || $confirmPassword !== '';
    $passwordHash = null;

    if ($passwordChangeRequested) {
        if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
            sendJson(['ok' => false, 'message' => 'Current password, new password, and confirmation are required.'], 422);
        }

        if (!password_verify($currentPassword, (string)$user['password_hash'])) {
            sendJson(['ok' => false, 'message' => 'Current password is incorrect.'], 401);
        }

        if ($newPassword !== $confirmPassword) {
            sendJson(['ok' => false, 'message' => 'New password confirmation does not match.'], 422);
        }

        if (!isValidPassword($newPassword)) {
            sendJson(['ok' => false, 'message' => 'Password does not meet security rules.'], 422);
        }

        $passwordHash = password_hash($newPassword, PASSWORD_DEFAULT);
    }

    $sql = 'UPDATE users SET username = :username, full_name = :full_name';
    if ($passwordHash !== null) {
        $sql .= ', password_hash = :password_hash';
    }
    $sql .= ' WHERE id = :id';

    $params = [
        'username' => $username,
        'full_name' => $fullName,
        'id' => $user['id'],
    ];
    if ($passwordHash !== null) {
        $params['password_hash'] = $passwordHash;
    }

    $update = $pdo->prepare($sql);
    $update->execute($params);
} catch (PDOException $e) {
    sendJson(['ok' => false, 'message' => 'Could not update profile.'], 500);
}

session_regenerate_id(true);
$_SESSION['user'] = [
    'username' => $username,
    'fullName' => $fullName,
];

sendJson([
    'ok' => true,
    'message' => 'Profile updated successfully.',
    'user' => $_SESSION['user'],
]);