<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

if (!isset($_SESSION['user']['username'])) {
    sendJson(['ok' => true, 'authenticated' => false]);
}

// Fetch current is_admin value from DB
try {
    $pdo  = db();
    $stmt = $pdo->prepare('SELECT is_admin FROM users WHERE username = :u LIMIT 1');
    $stmt->execute(['u' => $_SESSION['user']['username']]);
    $row = $stmt->fetch();
    $isAdmin = $row ? (bool)$row['is_admin'] : false;
} catch (PDOException $e) {
    $isAdmin = false;
}

sendJson([
    'ok'            => true,
    'authenticated' => true,
    'user'          => array_merge($_SESSION['user'], ['is_admin' => $isAdmin]),
]);
