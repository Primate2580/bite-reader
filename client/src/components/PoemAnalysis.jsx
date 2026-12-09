import { useMemo, useState } from "react";
import { analyzePoem } from "../lib/poetry.js";

const PROMPTS = [
  ["Title", "What do you expect from the title? Does that change after reading?"],
  ["Paraphrase", "Say what happens in plain words, line by line."],
  ["Connotation", "Which words carry extra feeling or imagery beyond their dictionary meaning?"],
  ["Attitude", "What is the speaker's tone, and which words show it?"],
  ["Shifts", "Where does the mood, voice or idea turn?"],
  ["Title again", "Now what does the title mean?"],
  ["Theme", "What is the poem really saying about life?"],
];

const key = (id) => `poem-notes:${id}`;
const load = (id) => { try { return localStorage.getItem(key(id)) || ""; } catch { return ""; } };

export default function PoemAnalysis({ biteId, body }) {
  const a = useMemo(() => analyzePoem(body), [body]);
  const [notes, setNotes] = useState(() => load(biteId));

  function onNotes(v) {
    setNotes(v);
    try { localStorage.setItem(key(biteId), v); } catch { /* storage unavailable */ }
  }

  return (
    <section className="analysis">
      <h3>Quick analysis</h3>
      <dl className="facts">
        <dt>Shape</dt>
        <dd>{a.lineCount} lines in {a.stanzaCount} {a.stanzaCount === 1 ? "stanza" : "stanzas"} · {a.avgWordsPerLine} words per line</dd>

        <dt>Rhyme</dt>
        <dd>
          {a.hasRhyme
            ? <>End-rhyme pattern <b className="mono">{a.scheme}</b></>
            : "No clear end rhyme, so likely free verse"}
        </dd>

        <dt>Line length</dt>
        <dd>
          About {a.avgSyllables} syllables per line, {a.even ? "fairly even" : "varied"}
          {a.meter ? `, ${a.meter}` : ""}
          <div className="mono small">{a.perLine.join(" · ")}</div>
        </dd>

        <dt>Voice</dt>
        <dd>{a.voice}</dd>

        <dt>Repetition</dt>
        <dd>
          {a.anaphora ? <>{a.anaphora.count} lines begin with “{a.anaphora.word}” (anaphora). </> : null}
          {a.repeated.length
            ? <>Repeated words: {a.repeated.map(([w, n]) => `${w} ×${n}`).join(", ")}.</>
            : "No strongly repeated words."}
        </dd>

        <dt>Punctuation</dt>
        <dd>{a.questions} {a.questions === 1 ? "question" : "questions"}, {a.exclamations} {a.exclamations === 1 ? "exclamation" : "exclamations"}</dd>
      </dl>
      <p className="muted small">
        These are quick estimates: rhymes are matched by spelling, syllables are counted by rule, and stress isn't checked.
        Trust your ear over the numbers.
      </p>

      <h3>Think it through</h3>
      <ol className="prompts">
        {PROMPTS.map(([k, q]) => (
          <li key={k}><b>{k}:</b> {q}</li>
        ))}
      </ol>
      <textarea
        className="input" rows={5} placeholder="Your notes on this poem (saved in this browser)…"
        value={notes} onChange={(e) => onNotes(e.target.value)}
      />
    </section>
  );
}
