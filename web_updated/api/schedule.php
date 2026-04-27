<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

if (!isset($_SESSION['user'])) {
    sendJson(['ok' => false, 'message' => 'Unauthorized.'], 401);
}

try {
    $pdo = db();

    $stmt = $pdo->query(
        "SELECT
            d.id   AS day_id,
            d.day_name,
            d.emoji,
            d.sort_order,
            s.id   AS session_id,
            TIME_FORMAT(s.start_time, '%H:%i') AS start_time,
            TIME_FORMAT(s.end_time,   '%H:%i') AS end_time,
            s.title,
            s.type,
            s.teacher,
            s.room,
            GROUP_CONCAT(sg.group_code ORDER BY sg.group_code SEPARATOR ',') AS groups_csv
        FROM schedule_days d
        LEFT JOIN schedule_sessions s  ON s.day_id     = d.id
        LEFT JOIN session_groups   sg  ON sg.session_id = s.id
        GROUP BY
            d.id, d.day_name, d.emoji, d.sort_order,
            s.id, s.start_time, s.end_time, s.title, s.type, s.teacher, s.room
        ORDER BY d.sort_order ASC, s.start_time ASC, s.id ASC"
    );

    $rows      = $stmt->fetchAll();
    $schedule  = [];
    $dayIndex  = [];

    foreach ($rows as $row) {
        $dayId = (int)$row['day_id'];

        if (!isset($dayIndex[$dayId])) {
            $dayIndex[$dayId] = count($schedule);
            $schedule[]       = [
                'day'      => $row['day_name'],
                'emoji'    => $row['emoji'],
                'sessions' => [],
            ];
        }

        if ($row['session_id'] === null) {
            continue;
        }

        $groups = [];
        if (!empty($row['groups_csv'])) {
            $groups = explode(',', (string)$row['groups_csv']);
        }

        $schedule[$dayIndex[$dayId]]['sessions'][] = [
            'time'    => $row['start_time'] . '-' . $row['end_time'],
            'title'   => $row['title'],
            'type'    => $row['type'],
            'teacher' => $row['teacher'],
            'room'    => $row['room'],
            'groups'  => $groups,
        ];
    }
} catch (PDOException $e) {
    sendJson(['ok' => false, 'message' => 'Failed to load schedule from database.'], 500);
}

sendJson(['ok' => true, 'schedule' => $schedule]);