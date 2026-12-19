-- run once:  npx wrangler d1 execute guestbook --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  text TEXT NOT NULL,
  at INTEGER NOT NULL,      -- ms since 1970
  who TEXT NOT NULL         -- hashed visitor address, only used for the posting limits
);
CREATE INDEX IF NOT EXISTS messages_at ON messages (at);
CREATE INDEX IF NOT EXISTS messages_who ON messages (who, at);
