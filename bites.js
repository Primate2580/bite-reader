// Splits plain book text into "bites" of roughly MIN..MAX words.
const MIN = 150;
const MAX = 450;

const isHeading = (p) =>
  p.length < 80 &&
  (/^(chapter|book|part|section|preface|introduction|foreword)\b/i.test(p) ||
    /^[IVXLC]+\.?$/.test(p));

const wc = (s) => s.split(/\s+/).filter(Boolean).length;

export function stripGutenberg(raw) {
  const start = raw.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n/i);
  const end = raw.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/i);
  let body = raw;
  if (start !== -1) body = body.slice(body.indexOf("\n", start) + 1);
  if (end !== -1) body = body.slice(0, body.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/i));
  return body;
}

export function splitIntoBites(text, firstChapter = null) {
  const paragraphs = text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

  const bites = [];
  let chapter = firstChapter;
  let buf = [];
  let words = 0;

  const flush = () => {
    if (!buf.length) return;
    bites.push({ chapter_title: chapter, body: buf.join("\n\n"), word_count: words });
    buf = [];
    words = 0;
  };

  for (const p of paragraphs) {
    if (isHeading(p)) {
      flush();               // a new chapter always starts a new bite
      chapter = p;
      continue;
    }
    // break oversized paragraphs by sentence
    const parts = wc(p) > MAX ? p.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) : [p];
    for (const part of parts) {
      const n = wc(part);
      if (words + n > MAX && words >= MIN) flush();
      buf.push(part.trim());
      words += n;
    }
  }
  flush();
  return bites;
}
