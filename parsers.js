import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { EPub } from "epub2";
import pdf from "pdf-parse/lib/pdf-parse.js";
import { splitIntoBites } from "./bites.js";
import { splitPoetry } from "./poetry.js";

const ENTITIES = {
  nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'",
  rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", mdash: "—", ndash: "–", hellip: "…",
};

export function htmlToText(html) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

const wc = (s) => s.split(/\s+/).filter(Boolean).length;
const splitterFor = (kind) => (kind === "poetry" ? splitPoetry : splitIntoBites);

async function parseEpub(buffer, kind) {
  const split = splitterFor(kind);
  const tmp = path.join(os.tmpdir(), `upload-${Date.now()}.epub`);
  await fs.writeFile(tmp, buffer);
  try {
    const epub = await EPub.createAsync(tmp);
    const bites = [];
    for (const item of epub.flow) {
      let html;
      try {
        html = await epub.getChapterAsync(item.id);
      } catch {
        continue; // non-text item (image, css...)
      }
      const text = htmlToText(html);
      if (wc(text) < 30) continue; // cover, toc, blank pages
      bites.push(...split(text, item.title || null));
    }
    return {
      title: epub.metadata?.title || null,
      author: epub.metadata?.creator || null,
      bites,
    };
  } finally {
    await fs.rm(tmp, { force: true });
  }
}

async function parsePdf(buffer, kind) {
  const data = await pdf(buffer);
  return {
    title: data.info?.Title || null,
    author: data.info?.Author || null,
    bites: splitterFor(kind)(data.text || ""),
  };
}

export async function parseUpload(file, kind = "prose") {
  const ext = path.extname(file.originalname).toLowerCase();
  const fallbackTitle = path.basename(file.originalname, ext);
  let out;
  if (ext === ".epub") out = await parseEpub(file.buffer, kind);
  else if (ext === ".pdf") out = await parsePdf(file.buffer, kind);
  else if (ext === ".txt")
    out = { title: null, author: null, bites: splitterFor(kind)(file.buffer.toString("utf8")) };
  else throw Object.assign(new Error("Use an EPUB, PDF, or TXT file."), { status: 400 });

  if (out.bites.length === 0) {
    throw Object.assign(new Error("No readable text found (scanned PDFs won't work)."), { status: 400 });
  }
  return { ...out, title: (out.title || fallbackTitle).trim(), author: out.author?.trim() || null };
}
