// Usage: npm run ingest -- 4507      (4507 = Gutenberg book ID)
import { stripGutenberg, splitIntoBites } from "./bites.js";
import { saveBook, pool } from "./save.js";

const id = process.argv[2];
if (!id) {
  console.error("Usage: npm run ingest -- <gutenberg-id>");
  process.exit(1);
}

async function download(id) {
  const urls = [
    `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`,
    `https://www.gutenberg.org/files/${id}/${id}-0.txt`,
  ];
  for (const u of urls) {
    const res = await fetch(u);
    if (res.ok) return res.text();
  }
  throw new Error(`Could not download book ${id}`);
}

const raw = await download(id);
const title = raw.match(/^Title:\s*(.+)$/m)?.[1].trim() ?? `Book ${id}`;
const author = raw.match(/^Author:\s*(.+)$/m)?.[1].trim() ?? null;
const bites = splitIntoBites(stripGutenberg(raw));

await saveBook({ title, author, source: "gutenberg", sourceId: id, bites });
console.log(`Saved "${title}" by ${author}: ${bites.length} bites`);
await pool.end();
