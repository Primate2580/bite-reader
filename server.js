import express from "express";
import multer from "multer";
import { pool, saveBook } from "./save.js";
import { parseUpload } from "./parsers.js";
import { computeStreak } from "./streak.js";

const app = express();
app.use(express.json());
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

const USER_ID = 1;      // placeholder until login is added
const DAILY_GOAL = 3;   // bites per day

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error(e);
    res.status(e.status || 500).json({
      error: e.status ? e.message : "Server error",
      code: e.status ? undefined : e.code, // e.g. 42P01 = table missing (database not set up)
    });
  });

// Public books + this user's uploads. Optionally limited to one track.
async function getBooks(trackId) {
  const params = [USER_ID];
  let filter = "";
  if (trackId) {
    params.push(Number(trackId));
    filter = "AND b.id IN (SELECT book_id FROM track_books WHERE track_id = $2)";
  }
  const { rows } = await pool.query(
    `SELECT b.id, b.title, b.author, b.source, b.kind, b.category,
       (SELECT count(*) FROM bites WHERE book_id = b.id)::int AS total,
       (SELECT count(*) FROM progress p JOIN bites x ON x.id = p.bite_id
         WHERE x.book_id = b.id AND p.user_id = $1)::int AS read
     FROM books b
     WHERE (b.owner_id IS NULL OR b.owner_id = $1) ${filter}
     ORDER BY b.id`,
    params
  );
  return rows;
}

async function getStats() {
  const { rows } = await pool.query(
    `SELECT to_char(d, 'YYYY-MM-DD') AS d FROM
       (SELECT DISTINCT read_at::date AS d FROM progress WHERE user_id = $1) x
     ORDER BY d DESC`,
    [USER_ID]
  );
  const t = await pool.query(
    `SELECT to_char(current_date, 'YYYY-MM-DD') AS today,
       (SELECT count(*)::int FROM progress
         WHERE user_id = $1 AND read_at::date = current_date) AS n`,
    [USER_ID]
  );
  const books = await getBooks();
  return {
    today: t.rows[0].n,
    goal: DAILY_GOAL,
    streak: computeStreak(rows.map((r) => r.d), t.rows[0].today),
    booksDone: books.filter((b) => b.total > 0 && b.read >= b.total).length,
    booksTotal: books.length,
  };
}

app.get("/api/books", wrap(async (req, res) => {
  res.json({ books: await getBooks(), stats: await getStats() });
}));

// ---- Tracks ----
app.get("/api/tracks", wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT t.id, to_char(t.month, 'YYYY-MM') AS month, t.theme,
            COALESCE(array_agg(tb.book_id) FILTER (WHERE tb.book_id IS NOT NULL), '{}') AS book_ids
     FROM tracks t LEFT JOIN track_books tb ON tb.track_id = t.id
     GROUP BY t.id ORDER BY t.month DESC, t.id DESC`
  );
  res.json({ tracks: rows });
}));

app.post("/api/tracks", wrap(async (req, res) => {
  const { month, theme, bookIds } = req.body;
  if (!/^\d{4}-\d{2}$/.test(month || "") || !theme?.trim() || !Array.isArray(bookIds) || !bookIds.length) {
    return res.status(400).json({ error: "Need a month, a theme, and at least one book." });
  }
  const { rows } = await pool.query(
    "INSERT INTO tracks (month, theme) VALUES ($1, $2) RETURNING id",
    [`${month}-01`, theme.trim()]
  );
  await pool.query(
    "INSERT INTO track_books (track_id, book_id) SELECT $1, unnest($2::int[])",
    [rows[0].id, bookIds.map(Number)]
  );
  res.json({ id: rows[0].id });
}));

app.delete("/api/tracks/:id", wrap(async (req, res) => {
  await pool.query("DELETE FROM tracks WHERE id = $1", [Number(req.params.id)]);
  res.json({ ok: true });
}));

// ---- Uploads ----
app.post("/api/upload", upload.single("file"), wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file received." });
  const kind = req.body.kind === "poetry" ? "poetry" : "prose";
  const { title, author, bites } = await parseUpload(req.file, kind);
  const id = await saveBook({ title, author, source: "upload", ownerId: USER_ID, kind, bites });
  res.json({ id, title, bites: bites.length });
}));

// ---- Saved ideas ----
app.get("/api/ideas", wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.id, i.text, i.created_at, b.title, bt.chapter_title
     FROM ideas i
     JOIN bites bt ON bt.id = i.bite_id
     JOIN books b ON b.id = bt.book_id
     WHERE i.user_id = $1 ORDER BY i.created_at DESC`,
    [USER_ID]
  );
  res.json({ ideas: rows });
}));

// Tap a sentence: saves it, tap again: removes it.
app.post("/api/ideas/toggle", wrap(async (req, res) => {
  const biteId = Number(req.body.biteId);
  const text = String(req.body.text || "").trim();
  if (!biteId || !text) return res.status(400).json({ error: "Need biteId and text." });
  const del = await pool.query(
    "DELETE FROM ideas WHERE user_id = $1 AND bite_id = $2 AND md5(text) = md5($3) RETURNING id",
    [USER_ID, biteId, text]
  );
  if (del.rowCount) return res.json({ saved: false });
  await pool.query(
    "INSERT INTO ideas (user_id, bite_id, text) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING",
    [USER_ID, biteId, text]
  );
  res.json({ saved: true });
}));

app.delete("/api/ideas/:id", wrap(async (req, res) => {
  await pool.query("DELETE FROM ideas WHERE id = $1 AND user_id = $2", [Number(req.params.id), USER_ID]);
  res.json({ ok: true });
}));

// ---- Reading ----
// Next unread bite. ?bookId= stays in one book; ?trackId= mixes books in that track;
// neither = mix of everything. Mixing picks the book you're least far through.
app.get("/api/next", wrap(async (req, res) => {
  let book;
  if (req.query.bookId) {
    book = (await getBooks()).find((b) => b.id === Number(req.query.bookId));
  } else {
    const books = await getBooks(req.query.trackId);
    book = books
      .filter((b) => b.read < b.total)
      .sort((a, b) => a.read / a.total - b.read / b.total)[0];
  }
  if (!book || book.read >= book.total) return res.json({ bite: null });

  const { rows } = await pool.query(
    `SELECT bt.id, bt.position, bt.chapter_title, bt.body, bt.word_count
     FROM bites bt
     WHERE bt.book_id = $2
       AND NOT EXISTS (SELECT 1 FROM progress p
                       WHERE p.bite_id = bt.id AND p.user_id = $1)
     ORDER BY bt.position LIMIT 1`,
    [USER_ID, book.id]
  );
  if (!rows[0]) return res.json({ bite: null });
  const saved = await pool.query(
    "SELECT text FROM ideas WHERE user_id = $1 AND bite_id = $2",
    [USER_ID, rows[0].id]
  );
  res.json({ bite: { ...rows[0], book, saved: saved.rows.map((r) => r.text) } });
}));

app.post("/api/bites/:id/read", wrap(async (req, res) => {
  await pool.query(
    `INSERT INTO progress (user_id, bite_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [USER_ID, Number(req.params.id)]
  );
  res.json({ stats: await getStats() });
}));

// Locally we listen on a port; on Vercel the app is exported and run as a function.
if (!process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`API on http://localhost:${port}`));
}

export default app;
