import { useCallback, useEffect, useState } from "react";
import { SENT, hookLine } from "../lib/text.js";
import PoemView from "../components/PoemView.jsx";
import PoemAnalysis from "../components/PoemAnalysis.jsx";

function Sentences({ text, saved, onTap }) {
  const parts = text.match(SENT) || [text];
  return (
    <p>
      {parts.map((s, i) => {
        const t = s.trim();
        return (
          <span key={i} className={saved.has(t) ? "sent saved" : "sent"} onClick={() => onTap(t)}>
            {s}
          </span>
        );
      })}
    </p>
  );
}

export default function Read({ books, tracks, scope, setScope, refresh }) {
  const [bite, setBite] = useState(null);
  const [saved, setSaved] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [analyze, setAnalyze] = useState(false);

  const loadBite = useCallback(async (sc) => {
    let q = "";
    if (sc.startsWith("t:")) q = `?trackId=${sc.slice(2)}`;
    if (sc.startsWith("b:")) q = `?bookId=${sc.slice(2)}`;
    const data = await (await fetch(`/api/next${q}`)).json();
    setBite(data.bite);
    setSaved(new Set(data.bite?.saved || []));
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadBite(scope)
      .catch(() => alive && setError("Can't reach the server."))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [scope, loadBite]);

  async function nextBite() {
    if (!bite || busy) return;
    setBusy(true);
    try {
      await fetch(`/api/bites/${bite.id}/read`, { method: "POST" });
      await refresh();
      await loadBite(scope);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Couldn't save progress. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleIdea(text) {
    setSaved((prev) => {
      const n = new Set(prev);
      n.has(text) ? n.delete(text) : n.add(text);
      return n;
    });
    try {
      await fetch("/api/ideas/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ biteId: bite.id, text }),
      });
    } catch {
      setError("Couldn't save that idea.");
    }
  }

  const bk = bite?.book;
  const pct = bk ? Math.round((bk.read / bk.total) * 100) : 0;
  const isPoem = bk?.kind === "poetry";

  return (
    <div className="reader">
      <select className="input" value={scope} onChange={(e) => setScope(e.target.value)}>
        <option value="">Mixed (all books)</option>
        {tracks.length > 0 && (
          <optgroup label="Monthly tracks">
            {tracks.map((t) => <option key={t.id} value={`t:${t.id}`}>{t.month} · {t.theme}</option>)}
          </optgroup>
        )}
        <optgroup label="Single book">
          {books.map((b) => <option key={b.id} value={`b:${b.id}`}>{b.title} ({b.read}/{b.total})</option>)}
        </optgroup>
      </select>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && !error && books.length === 0 && (
        <p className="muted">No books yet. Add one in the <a className="link" href="#/library">Library</a>.</p>
      )}
      {!loading && !error && books.length > 0 && !bite && (
        <div className="card center">
          <h3>All done here 🎉</h3>
          <p className="muted">You've finished everything in this scope. Pick another one above.</p>
        </div>
      )}

      {bite && !loading && (
        <article className="card bitecard">
          <div className="source">
            <span className="tag">{bk.title}</span>
            {!isPoem && bite.chapter_title && <span>{bite.chapter_title}</span>}
            <span className="push">{pct}% read</span>
          </div>
          <div className="bar slim"><div style={{ width: `${pct}%` }} /></div>
          {isPoem ? (
            <>
              <h2 className="poem-title">{bite.chapter_title}</h2>
              <PoemView body={bite.body} saved={saved} onTap={toggleIdea} />
              <p className="tip">Tap any line to save it to your Stash.</p>
              <button className="btn ghost sm" onClick={() => setAnalyze((v) => !v)}>
                {analyze ? "Hide analysis" : "Analyze this poem"}
              </button>
              {analyze && <PoemAnalysis key={bite.id} biteId={bite.id} body={bite.body} />}
            </>
          ) : (
            <>
              <p className="hook">{hookLine(bite.body)}</p>
              <div className="prose">
                {bite.body.split("\n\n").map((p, i) => (
                  <Sentences key={i} text={p} saved={saved} onTap={toggleIdea} />
                ))}
              </div>
              <p className="tip">Tap any sentence to save it to your Stash.</p>
            </>
          )}
          <button className="btn block" onClick={nextBite} disabled={busy}>
            {busy ? "Saving…" : "Next bite →"}
          </button>
        </article>
      )}
    </div>
  );
}
