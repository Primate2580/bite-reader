CREATE TABLE IF NOT EXISTS books (
  id         SERIAL PRIMARY KEY,
  title      TEXT NOT NULL,
  author     TEXT,
  source     TEXT NOT NULL DEFAULT 'gutenberg',  -- gutenberg | upload
  source_id  TEXT,                                -- Gutenberg ID
  owner_id   INTEGER,                             -- NULL = public book
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (source, source_id)
);

CREATE TABLE IF NOT EXISTS bites (
  id             SERIAL PRIMARY KEY,
  book_id        INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  position       INTEGER NOT NULL,
  chapter_title  TEXT,
  body           TEXT NOT NULL,
  word_count     INTEGER NOT NULL,
  UNIQUE (book_id, position)
);

CREATE TABLE IF NOT EXISTS tracks (
  id     SERIAL PRIMARY KEY,
  month  DATE NOT NULL,          -- first day of the month
  theme  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS track_books (
  track_id INTEGER REFERENCES tracks(id) ON DELETE CASCADE,
  book_id  INTEGER REFERENCES books(id) ON DELETE CASCADE,
  PRIMARY KEY (track_id, book_id)
);

CREATE TABLE IF NOT EXISTS progress (
  user_id  INTEGER NOT NULL,
  bite_id  INTEGER NOT NULL REFERENCES bites(id) ON DELETE CASCADE,
  read_at  TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (user_id, bite_id)
);

CREATE INDEX IF NOT EXISTS idx_bites_book ON bites(book_id, position);

CREATE TABLE IF NOT EXISTS ideas (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL,
  bite_id    INTEGER NOT NULL REFERENCES bites(id) ON DELETE CASCADE,
  text       TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ideas_unique ON ideas (user_id, bite_id, md5(text));

-- poetry support + categories (safe to re-run)
ALTER TABLE books ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'prose';  -- prose | poetry
ALTER TABLE books ADD COLUMN IF NOT EXISTS category TEXT;
