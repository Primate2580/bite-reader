import pg from "pg";

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3 });

// Saves a book and its bites in one transaction. Returns the book id.
export async function saveBook({
  title, author, source, sourceId = null, ownerId = null,
  kind = "prose", category = null, bites,
}) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const sql = sourceId
      ? `INSERT INTO books (title, author, source, source_id, owner_id, kind, category)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (source, source_id)
         DO UPDATE SET title = EXCLUDED.title, kind = EXCLUDED.kind, category = EXCLUDED.category
         RETURNING id`
      : `INSERT INTO books (title, author, source, source_id, owner_id, kind, category)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`;
    const { rows } = await client.query(sql, [title, author, source, sourceId, ownerId, kind, category]);
    const bookId = rows[0].id;
    await client.query("DELETE FROM bites WHERE book_id = $1", [bookId]);
    await client.query(
      `INSERT INTO bites (book_id, position, chapter_title, body, word_count)
       SELECT $1, * FROM unnest($2::int[], $3::text[], $4::text[], $5::int[])`,
      [
        bookId,
        bites.map((_, i) => i + 1),
        bites.map((b) => b.chapter_title),
        bites.map((b) => b.body),
        bites.map((b) => b.word_count),
      ]
    );
    await client.query("COMMIT");
    return bookId;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
