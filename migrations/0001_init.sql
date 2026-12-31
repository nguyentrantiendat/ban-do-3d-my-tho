CREATE TABLE places (
  id TEXT PRIMARY KEY,
  base_id TEXT,                       -- sửa/ẩn một địa điểm có sẵn trong dữ liệu mở
  name TEXT NOT NULL,
  lng REAL NOT NULL,
  lat REAL NOT NULL,
  cat TEXT NOT NULL DEFAULT 'service',
  note TEXT NOT NULL DEFAULT '',
  addr TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  web TEXT NOT NULL DEFAULT '',
  hidden INTEGER NOT NULL DEFAULT 0,
  deleted INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  synced_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX places_unsynced ON places(updated_at) WHERE synced_at < updated_at;
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
