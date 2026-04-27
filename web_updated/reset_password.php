<?php
$pdo = new PDO('mysql:host=127.0.0.1;port=3307;dbname=uba_schedule;charset=utf8mb4', 'root', '');
$hash = password_hash('password', PASSWORD_DEFAULT);
$stmt = $pdo->prepare('UPDATE users SET password_hash = :hash WHERE username = :user');
$stmt->execute([':hash' => $hash, ':user' => 'admin']);
echo "Admin password reset to: password\n";
echo "Password hash: " . $hash . "\n";
?>
