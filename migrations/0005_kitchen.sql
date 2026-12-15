-- 0005 — the kitchen screen (/keuken). One table: a tablet the owner has paired.
--
-- A kitchen tablet is not a person: it has no mailbox to open a login link in, and it must not hold
-- an owner's session (prices, the VAT report). So an owner, logged in at /beheer, makes a one-time
-- pairing code; whoever types it into /keuken within 15 minutes gets a cookie that opens the
-- kitchen screen and nothing else. A row starts as a code (code_hash set, id_hash null) and
-- becomes a device (id_hash set, code_hash cleared). Only SHA-256 values are stored, as with staff
-- logins: a copy of this table opens nothing.
--
-- No change to `orders`: "done" is one more value in orders.kitchen_state, which 0001 left without
-- a CHECK for exactly this reason.
CREATE TABLE IF NOT EXISTS kitchen_devices (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  label           TEXT NOT NULL,             -- the owner's name for it: "iPad keuken"
  created_by      TEXT NOT NULL,             -- the owner's address
  created_at      TEXT NOT NULL,
  code_hash       TEXT UNIQUE,               -- pairing code; NULL once spent
  code_expires_at TEXT,
  id_hash         TEXT UNIQUE,               -- the device cookie; NULL until paired
  paired_at       TEXT,
  expires_at      TEXT,                      -- 180 days after pairing, fixed
  last_seen_at    TEXT,
  revoked_at      TEXT
);
