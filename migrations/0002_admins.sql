ALTER TABLE places ADD COLUMN updated_by TEXT NOT NULL DEFAULT '';
CREATE TABLE admins (email TEXT PRIMARY KEY, added_by TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE login_codes (
  email TEXT PRIMARY KEY, hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
  sent_at INTEGER NOT NULL, day TEXT NOT NULL, day_count INTEGER NOT NULL
);
-- Bản địa điểm OpenStreetMap mới nhất, tự tải mỗi 2 tuần
CREATE TABLE snapshots (key TEXT PRIMARY KEY, value TEXT NOT NULL, count INTEGER NOT NULL, updated_at INTEGER NOT NULL);
