<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    // إعداد الكوكيز قبل بدء الجلسة: HttpOnly + SameSite لمنع XSS و CSRF
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'domain'   => '',
        'secure'   => false,   // اضبطها true عند استخدام HTTPS
        'httponly' => true,    // تمنع JavaScript من قراءة الكوكيز
        'samesite' => 'Lax',  // حماية أساسية من CSRF
    ]);
    session_start();
}

// ─── إعدادات قاعدة البيانات ───────────────────────────────────────────────
// تحذير: في بيئة الإنتاج انقل هذه القيم إلى متغيرات البيئة (.env)
// ولا تستخدم حساب root — أنشئ مستخدماً مخصصاً بصلاحيات محدودة
const DB_HOST = '127.0.0.1';
const DB_PORT = '3307';
const DB_NAME = 'uba_schedule';
const DB_USER = 'root';
const DB_PASS = '';

/**
 * يُرجع اتصال PDO مشتركاً (Singleton).
 * يرمي PDOException عند الفشل ليتمكن المُستدعي من معالجتها.
 */
function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        DB_HOST, DB_PORT, DB_NAME
    );

    // يرمي PDOException مباشرةً — المُستدعي هو من يعالج الخطأ
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);

    return $pdo;
}

/**
 * يُرسل استجابة JSON ثم يُنهي تنفيذ السكريبت.
 */
function sendJson(array $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    // منع التخزين المؤقت للاستجابات الحساسة
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}