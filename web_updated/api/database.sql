-- ============================================================
-- UBA Schedule — قاعدة البيانات
-- الفصل الثاني 2025/2026 · قسم علوم الحاسوب · السنة 3
-- ============================================================

CREATE DATABASE IF NOT EXISTS uba_schedule
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE uba_schedule;

-- ─── حذف الجداول القديمة بالترتيب الصحيح ──────────────────────────────────
DROP TABLE IF EXISTS session_groups;
DROP TABLE IF EXISTS schedule_sessions;
DROP TABLE IF EXISTS schedule_days;
DROP TABLE IF EXISTS student_groups;
DROP TABLE IF EXISTS users;

-- ─── جدول المستخدمين ───────────────────────────────────────────────────────
CREATE TABLE users (
    id            INT UNSIGNED   AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(50)    NOT NULL UNIQUE,
    full_name     VARCHAR(120)   NOT NULL,
    password_hash VARCHAR(255)   NOT NULL,
    is_admin      TINYINT(1)     NOT NULL DEFAULT 0,
    created_at    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── جدول المجموعات ────────────────────────────────────────────────────────
CREATE TABLE student_groups (
    code  VARCHAR(10) PRIMARY KEY,
    label VARCHAR(30) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── جدول الأيام ───────────────────────────────────────────────────────────
CREATE TABLE schedule_days (
    id         INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    day_name   VARCHAR(20)   NOT NULL UNIQUE,
    emoji      VARCHAR(10)   NOT NULL,
    sort_order TINYINT UNSIGNED NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── جدول الحصص ────────────────────────────────────────────────────────────
CREATE TABLE schedule_sessions (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    day_id     INT UNSIGNED NOT NULL,
    start_time TIME         NOT NULL,
    end_time   TIME         NOT NULL,
    title      VARCHAR(150) NOT NULL,
    type       ENUM('Course','TW','PW') NOT NULL,
    teacher    VARCHAR(100) NOT NULL,
    room       VARCHAR(60)  NOT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sessions_day
        FOREIGN KEY (day_id) REFERENCES schedule_days(id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── جدول ربط الحصص بالمجموعات ────────────────────────────────────────────
CREATE TABLE session_groups (
    session_id INT UNSIGNED NOT NULL,
    group_code VARCHAR(10)  NOT NULL,
    PRIMARY KEY (session_id, group_code),
    CONSTRAINT fk_sg_session
        FOREIGN KEY (session_id) REFERENCES schedule_sessions(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_sg_group
        FOREIGN KEY (group_code) REFERENCES student_groups(code)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ═══════════════════════════════════════════════════════════
-- البيانات الأساسية
-- ═══════════════════════════════════════════════════════════

INSERT INTO student_groups (code, label) VALUES
    ('G1', 'Group 1'),
    ('G2', 'Group 2'),
    ('G3', 'Group 3');

INSERT INTO schedule_days (day_name, emoji, sort_order) VALUES
    ('Sunday',    '☀️', 1),
    ('Monday',    '🌱', 2),
    ('Tuesday',   '⚡', 3),
    ('Wednesday', '🌊', 4),
    ('Thursday',  '🌙', 5);

-- ═══════════════════════════════════════════════════════════
-- الحصص
-- day_id: 1=الأحد  2=الاثنين  3=الثلاثاء  4=الأربعاء  5=الخميس
-- ═══════════════════════════════════════════════════════════

INSERT INTO schedule_sessions
    (day_id, start_time, end_time, title, type, teacher, room)
VALUES
-- ── الأحد (id 1-7) ─────────────────────────────────────────────────────────
-- إصلاح: حُذفت الحصة المكررة (OS PW G1 كانت مكررة مرتين 12:30 و 14:00)
-- تبقى حصة واحدة فقط للـ OS PW لـ G1 في 12:30
    (1, '08:00:00', '09:30:00', 'Advanced Networks',        'TW',     'Benhamida',   'T3'),         -- 1
    (1, '08:00:00', '09:30:00', 'OS: Sync & Communication', 'PW',     'Boughida',    'E1-TP2'),      -- 2
    (1, '08:00:00', '09:30:00', 'Project Management',       'TW',     'Benabdallah', 'E5.3'),        -- 3
    (1, '09:30:00', '11:00:00', 'Project Management',       'TW',     'Benabdallah', 'E5.3'),        -- 4
    (1, '09:30:00', '11:00:00', 'Advanced Networks',        'TW',     'Benhamida',   'T3'),          -- 5
    (1, '09:30:00', '11:00:00', 'Numerical Analysis 2',     'TW',     'Derdar',      'E5.1'),        -- 6
    (1, '11:00:00', '12:30:00', 'Numerical Analysis 2',     'Course', 'Derdar',      'E5.1'),        -- 7
    (1, '12:30:00', '14:00:00', 'OS: Sync & Communication', 'PW',     'Boughida',    'E8.12'),       -- 8  (G1 فقط — حصة واحدة)

-- ── الاثنين (id 9-16) ──────────────────────────────────────────────────────
-- إصلاح: أضفنا حصصاً لـ G3 في الفترة 11:00-14:00 (كانت فارغة)
    (2, '08:00:00', '09:30:00', 'WEB Programming',              'Course', 'Halimi',    'E5.1'),       -- 9
    (2, '09:30:00', '11:00:00', 'OS: Sync & Communication',     'Course', 'Seridi A',  'E5.1'),       -- 10
    (2, '11:00:00', '12:30:00', 'OS: Sync & Communication',     'TW',     'Seridi A',  'E5.1'),       -- 11  G1
    (2, '11:00:00', '12:30:00', 'WEB Programming',              'PW',     'Halimi',    'E1.TP1'),     -- 12  G2
    (2, '11:00:00', '12:30:00', 'OS: Sync & Communication',     'TW',     'Boughida',  'E5.12'),      -- 13  G3 (إضافة)
    (2, '12:30:00', '14:00:00', 'Numerical Analysis 2',         'TW',     'Derdar',    'E5.3'),       -- 14  G1
    (2, '12:30:00', '14:00:00', 'Intro to Computer Security',   'TW',     'Belamari',  'Internet-Room'), -- 15  G2
    (2, '12:30:00', '14:00:00', 'WEB Programming',              'PW',     'Halimi',    'E1.TP1'),     -- 16  G3 (إضافة)
    (2, '14:00:00', '15:30:00', 'Numerical Analysis 2',         'TW',     'Derdar',    'E5.3'),       -- 17  G1

-- ── الثلاثاء (id 18-21) — كل المجموعات معاً ──────────────────────────────
    (3, '08:00:00', '09:30:00', 'Project Management',           'Course', 'Benabdallah', 'E5.1'),    -- 18
    (3, '09:30:00', '11:00:00', 'Intro to Computer Security',   'Course', 'Bourbia',     'E5.1'),    -- 19
    (3, '11:00:00', '12:30:00', 'AI Ethics',                    'Course', 'Felkaoui',    'E5.1'),    -- 20
    (3, '14:00:00', '15:30:00', 'Project Management',           'PW',     'Benabdallah', 'E5.1'),    -- 21

-- ── الأربعاء (id 22-29) ────────────────────────────────────────────────────
    (4, '08:00:00', '09:30:00', 'OS: Sync & Communication',     'Course', 'Seridi A',  'E5.1'),      -- 22
    (4, '09:30:00', '11:00:00', 'Advanced Networks',            'Course', 'Benhamida', 'E5.1'),      -- 23
    (4, '11:00:00', '12:30:00', 'Intro to Computer Security',   'TW',     'Belamari',  'E8.14'),     -- 24  G1
    (4, '11:00:00', '12:30:00', 'Numerical Analysis 2',         'PW',     'Araar',     'E8.15'),     -- 25  G2
    (4, '11:00:00', '12:30:00', 'Advanced Networks',            'TW',     'Benhamida', 'E5.1'),      -- 26  G3
    (4, '12:30:00', '14:00:00', 'Numerical Analysis 2',         'PW',     'Araar',     'E8.15'),     -- 27  G1
    (4, '12:30:00', '14:00:00', 'Intro to Computer Security',   'TW',     'Belamari',  'E8.14'),     -- 28  G2
    (4, '14:00:00', '15:30:00', 'Advanced Networks',            'PW',     'Benhamida', 'A4'),         -- 29

-- ── الخميس (id 30-38) ──────────────────────────────────────────────────────
    (5, '08:00:00', '09:30:00', 'OS: Sync & Communication',     'TW',     'Boughida',   'E5.12'),    -- 30  G1
    (5, '08:00:00', '09:30:00', 'Intro to Computer Security',   'TW',     'Bourbia',    'E5.3'),     -- 31  G2
    (5, '09:30:00', '11:00:00', 'Intro to Computer Security',   'TW',     'Bourbia',    'E5.3'),     -- 32  G1
    (5, '09:30:00', '11:00:00', 'Project Management',           'TW',     'Benabdallah','E5.4'),     -- 33  G2
    (5, '09:30:00', '11:00:00', 'OS: Sync & Communication',     'TW',     'Boughida',   'E5.12'),    -- 34  G3
    (5, '11:00:00', '12:30:00', 'WEB Programming',              'PW',     'Halimi',     'E8.14'),    -- 35  G1
    (5, '11:00:00', '12:30:00', 'Intro to Computer Security',   'TW',     'Bourbia',    'E5.3'),     -- 36  G2
    (5, '11:00:00', '12:30:00', 'Numerical Analysis 2',         'PW',     'Araar',      'E8.15'),    -- 37  G3
    (5, '12:30:00', '14:00:00', 'WEB Programming',              'PW',     'Halimi',     'E8.14');    -- 38  G1

-- ═══════════════════════════════════════════════════════════
-- ربط الحصص بالمجموعات
-- ═══════════════════════════════════════════════════════════
INSERT INTO session_groups (session_id, group_code) VALUES
-- الأحد
    (1,'G1'),                           -- Advanced Networks TW
    (2,'G2'),                           -- OS PW
    (3,'G3'),                           -- Project Management TW
    (4,'G1'),                           -- Project Management TW
    (5,'G2'),                           -- Advanced Networks TW
    (6,'G3'),                           -- Numerical Analysis TW
    (7,'G1'),(7,'G2'),(7,'G3'),         -- Numerical Analysis Course
    (8,'G1'),                           -- OS PW (حصة واحدة بعد الإصلاح)

-- الاثنين
    (9,'G1'),(9,'G2'),(9,'G3'),         -- WEB Course
    (10,'G1'),(10,'G2'),(10,'G3'),      -- OS Course
    (11,'G1'),                          -- OS TW
    (12,'G2'),                          -- WEB PW
    (13,'G3'),                          -- OS TW (إضافة G3)
    (14,'G1'),                          -- Numerical Analysis TW
    (15,'G2'),                          -- Security TW
    (16,'G3'),                          -- WEB PW (إضافة G3)
    (17,'G1'),                          -- Numerical Analysis TW

-- الثلاثاء
    (18,'G1'),(18,'G2'),(18,'G3'),      -- Project Mgmt Course
    (19,'G1'),(19,'G2'),(19,'G3'),      -- Security Course
    (20,'G1'),(20,'G2'),(20,'G3'),      -- AI Ethics Course
    (21,'G1'),(21,'G2'),(21,'G3'),      -- Project Mgmt PW

-- الأربعاء
    (22,'G1'),(22,'G2'),(22,'G3'),      -- OS Course
    (23,'G1'),(23,'G2'),(23,'G3'),      -- Advanced Networks Course
    (24,'G1'),                          -- Security TW
    (25,'G2'),                          -- Numerical Analysis PW
    (26,'G3'),                          -- Advanced Networks TW
    (27,'G1'),                          -- Numerical Analysis PW
    (28,'G2'),                          -- Security TW
    (29,'G1'),(29,'G2'),(29,'G3'),      -- Advanced Networks PW

-- الخميس
    (30,'G1'),                          -- OS TW
    (31,'G2'),                          -- Security TW
    (32,'G1'),                          -- Security TW
    (33,'G2'),                          -- Project Mgmt TW
    (34,'G3'),                          -- OS TW
    (35,'G1'),                          -- WEB PW
    (36,'G2'),                          -- Security TW
    (37,'G3'),                          -- Numerical Analysis PW
    (38,'G1');                          -- WEB PW
-- ═══════════════════════════════════════════════════════════
-- Create a default admin account
-- Username: admin  |  Password: Admin@123
-- Change this password immediately after first login!
-- ═══════════════════════════════════════════════════════════
INSERT INTO users (username, full_name, password_hash, is_admin) VALUES
    ('admin', 'Administrator', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 1);
-- Note: the hash above is for 'password' (bcrypt) – replace with your own:
-- php -r "echo password_hash('YourPassword@1', PASSWORD_DEFAULT);"
