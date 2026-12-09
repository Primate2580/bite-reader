-- Run this ONCE in Neon's SQL Editor. Safe to run again (it skips what already exists).
CREATE INDEX IF NOT EXISTS idx_bites_book ON bites(book_id, position);

CREATE TABLE IF NOT EXISTS ideas (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL,
  bite_id    INTEGER NOT NULL REFERENCES bites(id) ON DELETE CASCADE,
  text       TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ideas_unique ON ideas (user_id, bite_id, md5(text));
