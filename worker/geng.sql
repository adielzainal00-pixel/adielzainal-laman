-- Pangkalan data D1 "geng-pro": siapa bayar, siapa dalam group, bila tamat. Jalankan: wrangler d1 execute geng-pro --remote --file worker/geng.sql
CREATE TABLE IF NOT EXISTS bayaran (
  pesanan TEXT PRIMARY KEY, kod TEXT NOT NULL UNIQUE, emel TEXT NOT NULL DEFAULT '', nama TEXT NOT NULL DEFAULT '', tel TEXT NOT NULL DEFAULT '',
  dibayar INTEGER NOT NULL, hari INTEGER NOT NULL DEFAULT 30, tg_id INTEGER, dituntut INTEGER,
  batal INTEGER NOT NULL DEFAULT 0, diberitahu INTEGER NOT NULL DEFAULT 0,
  dari INTEGER   -- akaun Telegram lama, semasa ahli bertukar akaun (/pindah)
);
CREATE INDEX IF NOT EXISTS bayaran_tg ON bayaran (tg_id);
CREATE INDEX IF NOT EXISTS bayaran_emel ON bayaran (emel);
CREATE TABLE IF NOT EXISTS ahli (
  tg_id INTEGER PRIMARY KEY, nama TEXT NOT NULL DEFAULT '', emel TEXT NOT NULL DEFAULT '', tamat INTEGER NOT NULL DEFAULT 0,
  dalam INTEGER NOT NULL DEFAULT 0, ingat3 INTEGER NOT NULL DEFAULT 0, ingat0 INTEGER NOT NULL DEFAULT 0, ingat0_masa INTEGER NOT NULL DEFAULT 0,
  dikeluarkan INTEGER
);
CREATE INDEX IF NOT EXISTS ahli_tamat ON ahli (tamat);
CREATE TABLE IF NOT EXISTS tetapan (k TEXT PRIMARY KEY, v TEXT NOT NULL);
