// Usage:
//   npm run seed -- --dry                  preview what would be added (nothing saved)
//   npm run seed                           add everything in catalog.js
//   npm run seed -- --only=Poetry          only one category
// Books already in your library are skipped, so your progress is never reset.
import { CATALOG, kindOf, pickMatch, tidyAuthor } from "./catalog.js";
import { stripGutenberg, splitIntoBites } from "./bites.js";
import { splitPoetry } from "./poetry.js";
import { saveBook, pool } from "./save.js";

const dry = process.argv.includes("--dry");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).toLowerCase();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function find(entry) {
  const url = `https://gutendex.com/books/?languages=en&search=${encodeURIComponent(entry.q)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gutendex error ${res.status}`);
  const { results } = await res.json();
  return pickMatch(entry, results);
}

async function download(book) {
  const f = book.formats || {};
  const urls = [
    f["text/plain; charset=utf-8"],
    f["text/plain; charset=us-ascii"],
    f["text/plain"],
    `https://www.gutenberg.org/cache/epub/${book.id}/pg${book.id}.txt`,
  ].filter((u) => u && !u.endsWith(".zip"));
  for (const u of urls) {
    const res = await fetch(u);
    if (res.ok) return res.text();
  }
  throw new Error("no plain-text download");
}

let added = 0, skipped = 0, missing = [];
for (const entry of CATALOG) {
  if (only && entry.category.toLowerCase() !== only) continue;
  try {
    const book = await find(entry);
    if (!book) {
      missing.push(entry.q);
      console.log(`✗ not found: ${entry.q}`);
      continue;
    }
    const author = tidyAuthor(book.authors?.[0]?.name);
    const label = `${book.title.replace(/\s+/g, " ")} — ${author} [id ${book.id}]`;
    if (dry) {
      console.log(`✓ ${entry.category}: ${label}`);
      await sleep(250);
      continue;
    }
    const exists = await pool.query(
      "SELECT 1 FROM books WHERE source = 'gutenberg' AND source_id = $1",
      [String(book.id)]
    );
    if (exists.rowCount) {
      skipped++;
      console.log(`· already added: ${label}`);
      continue;
    }
    const kind = kindOf(entry.category);
    const body = stripGutenberg(await download(book));
    const bites = (kind === "poetry" ? splitPoetry : splitIntoBites)(body);
    if (!bites.length) {
      console.log(`✗ no readable text: ${label}`);
      missing.push(entry.q);
      continue;
    }
    await saveBook({
      title: book.title.replace(/\s+/g, " ").trim(),
      author,
      source: "gutenberg",
      sourceId: String(book.id),
      kind,
      category: entry.category,
      bites,
    });
    added++;
    console.log(`+ ${entry.category}: ${label} (${bites.length} bites)`);
    await sleep(400);
  } catch (e) {
    missing.push(entry.q);
    console.log(`✗ ${entry.q}: ${e.message}`);
  }
}
console.log(dry ? "\nDry run only, nothing saved." : `\nAdded ${added}, skipped ${skipped}.`);
if (missing.length) console.log(`Not added (${missing.length}):`, missing.join(" | "));
await pool.end();
