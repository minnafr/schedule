<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

// ─── Auth check: must be logged in AND admin ──────────────────────────────
if (!isset($_SESSION['user']['username'])) {
    sendJson(['ok' => false, 'message' => 'Unauthorized.'], 401);
}

try {
    $pdo  = db();
    $stmt = $pdo->prepare(
        'SELECT id, username, full_name, is_admin FROM users WHERE username = :u LIMIT 1'
    );
    $stmt->execute(['u' => $_SESSION['user']['username']]);
    $adminUser = $stmt->fetch();
} catch (PDOException $e) {
    sendJson(['ok' => false, 'message' => 'Database error.'], 500);
}

if (!$adminUser || !$adminUser['is_admin']) {
    sendJson(['ok' => false, 'message' => 'Forbidden — admin only.'], 403);
}

// ─── Route by action ──────────────────────────────────────────────────────
$action = $_GET['action'] ?? '';

// ══════════════════════════════════════════════════
//  GET actions
// ══════════════════════════════════════════════════

if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    // List all users
    if ($action === 'users') {
        try {
            $rows = $pdo->query(
                'SELECT id, username, full_name, is_admin, created_at FROM users ORDER BY id ASC'
            )->fetchAll();
            sendJson(['ok' => true, 'users' => $rows]);
        } catch (PDOException $e) {
            sendJson(['ok' => false, 'message' => 'Failed to fetch users.'], 500);
        }
    }

    // Full schedule (with session ids for editing)
    if ($action === 'schedule') {
        try {
            $rows = $pdo->query(
                "SELECT
                    d.id   AS day_id,
                    d.day_name, d.emoji, d.sort_order,
                    s.id   AS session_id,
                    TIME_FORMAT(s.start_time, '%H:%i') AS start_time,
                    TIME_FORMAT(s.end_time,   '%H:%i') AS end_time,
                    s.title, s.type, s.teacher, s.room,
                    GROUP_CONCAT(sg.group_code ORDER BY sg.group_code SEPARATOR ',') AS groups_csv
                FROM schedule_days d
                LEFT JOIN schedule_sessions s  ON s.day_id     = d.id
                LEFT JOIN session_groups   sg  ON sg.session_id = s.id
                GROUP BY d.id, d.day_name, d.emoji, d.sort_order,
                         s.id, s.start_time, s.end_time, s.title, s.type, s.teacher, s.room
                ORDER BY d.sort_order ASC, s.start_time ASC, s.id ASC"
            )->fetchAll();

            $days = [];
            $dayIdx = [];
            foreach ($rows as $row) {
                $dayId = (int)$row['day_id'];
                if (!isset($dayIdx[$dayId])) {
                    $dayIdx[$dayId] = count($days);
                    $days[] = [
                        'day_id'   => $dayId,
                        'day'      => $row['day_name'],
                        'emoji'    => $row['emoji'],
                        'sessions' => [],
                    ];
                }
                if ($row['session_id'] === null) continue;
                $groups = [];
                if (!empty($row['groups_csv'])) {
                    $groups = explode(',', (string)$row['groups_csv']);
                }
                $days[$dayIdx[$dayId]]['sessions'][] = [
                    'id'         => (int)$row['session_id'],
                    'start_time' => $row['start_time'],
                    'end_time'   => $row['end_time'],
                    'title'      => $row['title'],
                    'type'       => $row['type'],
                    'teacher'    => $row['teacher'],
                    'room'       => $row['room'],
                    'groups'     => $groups,
                ];
            }
            sendJson(['ok' => true, 'schedule' => $days]);
        } catch (PDOException $e) {
            sendJson(['ok' => false, 'message' => 'Failed to load schedule.'], 500);
        }
    }

    sendJson(['ok' => false, 'message' => 'Unknown GET action.'], 400);
}

// ══════════════════════════════════════════════════
//  POST actions
// ══════════════════════════════════════════════════

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input') ?: '', true) ?? [];

    // ── Update any user's profile ──────────────────────────────────────────
    if ($action === 'update_user') {
        $userId   = (int)($input['id'] ?? 0);
        $fullName = trim((string)($input['full_name'] ?? ''));
        $username = trim((string)($input['username'] ?? ''));
        $isAdmin  = isset($input['is_admin']) ? (int)(bool)$input['is_admin'] : null;
        $newPass  = (string)($input['new_password'] ?? '');

        if ($userId <= 0 || $fullName === '' || $username === '') {
            sendJson(['ok' => false, 'message' => 'id, full_name and username are required.'], 422);
        }
        if (!preg_match('/^[a-zA-Z0-9_]{2,50}$/', $username)) {
            sendJson(['ok' => false, 'message' => 'Invalid username format.'], 422);
        }

        try {
            // Check username conflict
            $chk = $pdo->prepare('SELECT id FROM users WHERE username=:u AND id<>:id LIMIT 1');
            $chk->execute(['u' => $username, 'id' => $userId]);
            if ($chk->fetch()) {
                sendJson(['ok' => false, 'message' => 'Username already taken.'], 409);
            }

            $setClauses = ['full_name = :full_name', 'username = :username'];
            $params     = ['full_name' => $fullName, 'username' => $username, 'id' => $userId];

            if ($isAdmin !== null) {
                $setClauses[] = 'is_admin = :is_admin';
                $params['is_admin'] = $isAdmin;
            }
            if ($newPass !== '') {
                if (strlen($newPass) < 6) {
                    sendJson(['ok' => false, 'message' => 'New password must be ≥ 6 characters.'], 422);
                }
                $setClauses[]       = 'password_hash = :password_hash';
                $params['password_hash'] = password_hash($newPass, PASSWORD_DEFAULT);
            }

            $sql = 'UPDATE users SET ' . implode(', ', $setClauses) . ' WHERE id = :id';
            $pdo->prepare($sql)->execute($params);

            sendJson(['ok' => true, 'message' => 'User updated.']);
        } catch (PDOException $e) {
            sendJson(['ok' => false, 'message' => 'Failed to update user.'], 500);
        }
    }

    // ── Delete user ────────────────────────────────────────────────────────
    if ($action === 'delete_user') {
        $userId = (int)($input['id'] ?? 0);
        if ($userId <= 0) {
            sendJson(['ok' => false, 'message' => 'User id required.'], 422);
        }
        if ($userId === (int)$adminUser['id']) {
            sendJson(['ok' => false, 'message' => 'Cannot delete your own account.'], 403);
        }
        try {
            $pdo->prepare('DELETE FROM users WHERE id = :id')->execute(['id' => $userId]);
            sendJson(['ok' => true, 'message' => 'User deleted.']);
        } catch (PDOException $e) {
            sendJson(['ok' => false, 'message' => 'Failed to delete user.'], 500);
        }
    }

    // ── Add session ────────────────────────────────────────────────────────
    if ($action === 'add_session') {
        $dayId     = (int)($input['day_id'] ?? 0);
        $startTime = trim((string)($input['start_time'] ?? ''));
        $endTime   = trim((string)($input['end_time']   ?? ''));
        $title     = trim((string)($input['title']   ?? ''));
        $type      = trim((string)($input['type']    ?? ''));
        $teacher   = trim((string)($input['teacher'] ?? ''));
        $room      = trim((string)($input['room']    ?? ''));
        $groups    = (array)($input['groups'] ?? []);

        if (!$dayId || !$startTime || !$endTime || !$title || !$type || !$teacher || !$room) {
            sendJson(['ok' => false, 'message' => 'All session fields are required.'], 422);
        }
        if (!in_array($type, ['Course','TW','PW'], true)) {
            sendJson(['ok' => false, 'message' => 'Invalid session type.'], 422);
        }
        if (empty($groups)) {
            sendJson(['ok' => false, 'message' => 'At least one group is required.'], 422);
        }

        try {
            $pdo->beginTransaction();
            $ins = $pdo->prepare(
                'INSERT INTO schedule_sessions (day_id, start_time, end_time, title, type, teacher, room)
                 VALUES (:day_id, :start, :end, :title, :type, :teacher, :room)'
            );
            $ins->execute([
                'day_id'  => $dayId,
                'start'   => $startTime . ':00',
                'end'     => $endTime   . ':00',
                'title'   => $title,
                'type'    => $type,
                'teacher' => $teacher,
                'room'    => $room,
            ]);
            $newId = (int)$pdo->lastInsertId();

            $insSg = $pdo->prepare(
                'INSERT INTO session_groups (session_id, group_code) VALUES (:sid, :gc)'
            );
            foreach ($groups as $g) {
                if (in_array($g, ['G1','G2','G3'], true)) {
                    $insSg->execute(['sid' => $newId, 'gc' => $g]);
                }
            }
            $pdo->commit();
            sendJson(['ok' => true, 'message' => 'Session added.', 'id' => $newId]);
        } catch (PDOException $e) {
            $pdo->rollBack();
            sendJson(['ok' => false, 'message' => 'Failed to add session.'], 500);
        }
    }

    // ── Update session ─────────────────────────────────────────────────────
    if ($action === 'update_session') {
        $id        = (int)($input['id'] ?? 0);
        $dayId     = (int)($input['day_id'] ?? 0);
        $startTime = trim((string)($input['start_time'] ?? ''));
        $endTime   = trim((string)($input['end_time']   ?? ''));
        $title     = trim((string)($input['title']   ?? ''));
        $type      = trim((string)($input['type']    ?? ''));
        $teacher   = trim((string)($input['teacher'] ?? ''));
        $room      = trim((string)($input['room']    ?? ''));
        $groups    = (array)($input['groups'] ?? []);

        if (!$id || !$dayId || !$startTime || !$endTime || !$title || !$type || !$teacher || !$room) {
            sendJson(['ok' => false, 'message' => 'All session fields are required.'], 422);
        }
        if (!in_array($type, ['Course','TW','PW'], true)) {
            sendJson(['ok' => false, 'message' => 'Invalid type.'], 422);
        }
        if (empty($groups)) {
            sendJson(['ok' => false, 'message' => 'At least one group required.'], 422);
        }

        try {
            $pdo->beginTransaction();
            $upd = $pdo->prepare(
                'UPDATE schedule_sessions
                 SET day_id=:day_id, start_time=:start, end_time=:end, title=:title, type=:type,
                     teacher=:teacher, room=:room
                 WHERE id=:id'
            );
            $upd->execute([
                'day_id'  => $dayId,
                'start'   => $startTime . ':00',
                'end'     => $endTime   . ':00',
                'title'   => $title,
                'type'    => $type,
                'teacher' => $teacher,
                'room'    => $room,
                'id'      => $id,
            ]);
            $pdo->prepare('DELETE FROM session_groups WHERE session_id=:id')->execute(['id' => $id]);
            $insSg = $pdo->prepare(
                'INSERT INTO session_groups (session_id, group_code) VALUES (:sid, :gc)'
            );
            foreach ($groups as $g) {
                if (in_array($g, ['G1','G2','G3'], true)) {
                    $insSg->execute(['sid' => $id, 'gc' => $g]);
                }
            }
            $pdo->commit();
            sendJson(['ok' => true, 'message' => 'Session updated.']);
        } catch (PDOException $e) {
            $pdo->rollBack();
            sendJson(['ok' => false, 'message' => 'Failed to update session.'], 500);
        }
    }

    // ── Delete session ─────────────────────────────────────────────────────
    if ($action === 'delete_session') {
        $id = (int)($input['id'] ?? 0);
        if (!$id) {
            sendJson(['ok' => false, 'message' => 'Session id required.'], 422);
        }
        try {
            $pdo->prepare('DELETE FROM schedule_sessions WHERE id=:id')->execute(['id' => $id]);
            sendJson(['ok' => true, 'message' => 'Session deleted.']);
        } catch (PDOException $e) {
            sendJson(['ok' => false, 'message' => 'Failed to delete session.'], 500);
        }
    }

    sendJson(['ok' => false, 'message' => 'Unknown POST action.'], 400);
}

sendJson(['ok' => false, 'message' => 'Method not allowed.'], 405);
