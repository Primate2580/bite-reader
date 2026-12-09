// Splits verse into bites: one poem per bite (long poems are split by stanza).
// Keeps line breaks: lines joined with "\n", stanzas with "\n\n".
const MAX_LINES = 40;
const wc = (s) => s.split(/\s+/).filter(Boolean).length;

function dedent(lines) {
  const ind = lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length);
  const m = ind.length ? Math.min(...ind) : 0;
  return lines.map((l) => l.slice(m));
}

export function splitPoetry(text, firstTitle = null) {
  const norm = text
    .replace(/\r\n/g, "\n")
    .replace(/\t/g, "    ")
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .join("\n");

  const bites = [];
  // Gutenberg collections separate poems by 2+ blank lines, stanzas by 1.
  for (const sec of norm.split(/\n{3,}/)) {
    const lines = dedent(sec.replace(/^\n+|\n+$/g, "").split("\n"));
    if (!lines.length || !lines.join("").trim()) continue;

    let stanzas = lines.join("\n").split(/\n\n/).filter((s) => s.trim());
    let title = null;
    if (stanzas.length >= 2 && stanzas[0].split("\n").length === 1 && stanzas[0].trim().length <= 70) {
      title = stanzas.shift().trim();
    }

    // strip the verse's own indentation (after the title is removed)
    stanzas = dedent(stanzas.join("\n\n").split("\n")).join("\n").split(/\n\n/).filter((s) => s.trim());
    const verse = stanzas.join("\n").split("\n");
    if (verse.length < 4) continue;                                   // headings, page junk
    const avg = verse.reduce((n, l) => n + l.length, 0) / verse.length;
    if (avg > 100) continue;                                          // looks like prose

    if (!title) title = firstTitle || verse[0].trim().slice(0, 50) + "…";

    if (verse.length <= MAX_LINES) {
      bites.push({ chapter_title: title, body: stanzas.join("\n\n"), word_count: wc(stanzas.join(" ")) });
      continue;
    }
    // long poem: group stanzas up to MAX_LINES
    let group = [], n = 0, part = 1;
    const flush = () => {
      if (!group.length) return;
      bites.push({
        chapter_title: `${title} (part ${part++})`,
        body: group.join("\n\n"),
        word_count: wc(group.join(" ")),
      });
      group = []; n = 0;
    };
    for (const st of stanzas) {
      const k = st.split("\n").length;
      if (n + k > MAX_LINES && n > 0) flush();
      group.push(st); n += k;
    }
    flush();
  }
  return bites;
}
