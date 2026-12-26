CREATE TABLE IF NOT EXISTS paripath (
  date TEXT PRIMARY KEY,
  prayer TEXT NOT NULL DEFAULT '',
  thought TEXT NOT NULL DEFAULT '',
  news TEXT NOT NULL DEFAULT '',
  special TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
