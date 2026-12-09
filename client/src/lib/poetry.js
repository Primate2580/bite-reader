// Free, on-device poem analysis (heuristics, no AI). Good for noticing patterns,
// not for final answers: always check against the poem itself.
const STOP = new Set(("the a an and or but of to in on at for with as by is it its that this from be are was were i you he she " +
  "we they me my your his her our their not no so if then than there when what who will would have has had do does did all " +
  "into up out over oh o thy thou thee").split(" "));

const words = (s) => s.toLowerCase().match(/[a-z']+/g) || [];
const clean = (w) => w.toLowerCase().replace(/[^a-z]/g, "");

export function syllables(word) {
  let w = clean(word);
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const m = w.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}

const lineSyllables = (line) => words(line).reduce((n, w) => n + syllables(w), 0);

function lastWord(line) {
  const m = line.match(/[A-Za-z']+(?=[^A-Za-z']*$)/);
  return m ? clean(m[0]) : "";
}

function sound(w) {
  const base = w.length > 3 ? w.replace(/e$/, "") : w;
  const m = base.match(/[aeiouy]+[^aeiouy]*$/);
  return m ? m[0] : base;
}

const rhymes = (a, b) =>
  !!a && !!b && (a === b || sound(a) === sound(b) || (a.length >= 3 && b.length >= 3 && a.slice(-3) === b.slice(-3)));

function rhymeScheme(stanzas) {
  const out = [];
  let trueRhyme = false; // at least one pair of *different* words that rhyme
  for (const st of stanzas) {
    const ends = st.map(lastWord);
    const letters = [];
    let next = 0;
    ends.forEach((w, i) => {
      let found = -1;
      for (let j = 0; j < i; j++) {
        if (rhymes(w, ends[j])) {
          found = j;
          if (w !== ends[j]) trueRhyme = true;
          break;
        }
      }
      letters.push(found >= 0 ? letters[found] : String.fromCharCode(65 + (next++ % 26)));
    });
    out.push(letters.join(""));
  }
  return { scheme: out.join(" "), trueRhyme };
}

function meterHint(avg) {
  const r = Math.round(avg);
  const map = { 6: "trimeter length (6)", 8: "tetrameter length (8)", 10: "pentameter length (10)", 12: "hexameter length (12)" };
  return map[r] || null;
}

export function analyzePoem(body) {
  const stanzas = body.split("\n\n").map((s) => s.split("\n").map((l) => l.trim()).filter(Boolean)).filter((s) => s.length);
  const lines = stanzas.flat();
  const allWords = lines.flatMap(words);

  const perLine = lines.map(lineSyllables);
  const avg = perLine.reduce((a, b) => a + b, 0) / (perLine.length || 1);
  const sd = Math.sqrt(perLine.reduce((a, b) => a + (b - avg) ** 2, 0) / (perLine.length || 1));

  const { scheme, trueRhyme: hasRhyme } = rhymeScheme(stanzas.filter((s) => s.length >= 2));

  const starts = {};
  lines.forEach((l) => { const w = words(l)[0]; if (w) starts[w] = (starts[w] || 0) + 1; });
  const [aw, ac] = Object.entries(starts).sort((a, b) => b[1] - a[1])[0] || [];

  const freq = {};
  allWords.forEach((w) => { if (w.length >= 3 && !STOP.has(w)) freq[w] = (freq[w] || 0) + 1; });
  const repeated = Object.entries(freq).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const count = (set) => allWords.filter((w) => set.includes(w)).length;
  const first = count(["i", "me", "my", "mine", "myself", "i'm", "i'll", "i've", "i'd"]);
  const second = count(["you", "your", "yours", "thou", "thee", "thy", "thine", "you're"]);
  const plural = count(["we", "us", "our", "ours"]);
  const top = Math.max(first, second, plural);
  let voice = "No dominant pronoun (the poem may describe things rather than speak directly)";
  if (top >= 3) {
    if (top === first) voice = `First-person voice (I/me/my ×${first})`;
    else if (top === second) voice = `Speaks to someone (you/thou ×${second})`;
    else voice = `Collective voice (we/us/our ×${plural})`;
  }

  const text = lines.join(" ");
  return {
    lineCount: lines.length,
    stanzaCount: stanzas.length,
    avgWordsPerLine: +(allWords.length / (lines.length || 1)).toFixed(1),
    perLine,
    avgSyllables: +avg.toFixed(1),
    even: sd <= 1.5,
    meter: meterHint(avg),
    scheme,
    hasRhyme,
    anaphora: ac >= 3 ? { word: aw, count: ac } : null,
    repeated,
    voice,
    questions: (text.match(/\?/g) || []).length,
    exclamations: (text.match(/!/g) || []).length,
  };
}
