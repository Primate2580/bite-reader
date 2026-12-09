import { useState } from "react";
import BookCard from "../components/BookCard.jsx";

const thisMonth = () => new Date().toISOString().slice(0, 7);
// Vercel's default request limit is about 4.5 MB, so the online version caps uploads at 4 MB.
const MAX_MB = import.meta.env.PROD ? 4 : 20;

export default function Library({ books, tracks, onChanged, openRead }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState("");
  const [month, setMonth] = useState(thisMonth());
  const [picked, setPicked] = useState([]);
  const [isPoetry, setIsPoetry] = useState(false);
  const [cat, setCat] = useState("All");

  async function uploadFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) {
      setMsg(`That file is ${(file.size / 1048576).toFixed(1)} MB and the limit here is ${MAX_MB} MB. Try a smaller file, or an EPUB or TXT version.`);
      e.target.value = "";
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("kind", isPoetry ? "poetry" : "prose");
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      setMsg(res.ok ? `Added "${data.title}" (${data.bites} bites)` : data.error || "Upload failed (the file may be too large).");
      if (res.ok) onChanged();
    } catch {
      setMsg("Upload failed. Is the server running?");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  async function createTrack() {
    const res = await fetch("/api/tracks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month, theme, bookIds: picked }),
    });
    const data = await res.json();
    if (!res.ok) return setMsg(data.error);
    setTheme("");
    setPicked([]);
    setMsg("Track created.");
    onChanged();
  }

  async function removeTrack(id) {
    await fetch(`/api/tracks/${id}`, { method: "DELETE" });
    onChanged();
  }

  const catOf = (b) => b.category || "My uploads";
  const cats = [...new Set(books.map(catOf))];
  const shown = cat === "All" ? books : books.filter((b) => catOf(b) === cat);

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <>
      <div className="two">
        <section className="card form">
          <h3>Add your own book</h3>
          <label className="dropzone">
            {busy ? "Processing…" : "Tap to choose an EPUB, PDF or TXT"}
            <input type="file" accept=".epub,.pdf,.txt" onChange={uploadFile} disabled={busy} hidden />
          </label>
          <label className="check">
            <input type="checkbox" checked={isPoetry} onChange={(e) => setIsPoetry(e.target.checked)} />
            This is poetry (keeps line breaks, one poem per bite)
          </label>
        </section>

        <section className="card form">
          <h3>New monthly track</h3>
          <input className="input" type="text" placeholder="Theme, e.g. Faith + money"
            value={theme} onChange={(e) => setTheme(e.target.value)} />
          <input className="input" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          <div className="picklist">
            {books.map((b) => (
              <label key={b.id}>
                <input type="checkbox" checked={picked.includes(b.id)} onChange={() => toggle(b.id)} />
                {b.title}
              </label>
            ))}
          </div>
          <button className="btn" onClick={createTrack}>Create track</button>
        </section>
      </div>
      {msg && <p className="notice">{msg}</p>}

      {tracks.length > 0 && (
        <>
          <div className="sec-head"><h2>Your tracks</h2></div>
          <div className="card">
            {tracks.map((t) => (
              <div key={t.id} className="row track-row">
                <button className="linkbtn" onClick={() => openRead(`t:${t.id}`)}>
                  {t.month} · {t.theme} <span className="muted">({t.book_ids.length} books)</span>
                </button>
                <button className="btn danger" onClick={() => removeTrack(t.id)}>Delete</button>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="sec-head"><h2>All books ({books.length})</h2></div>
      <div className="chipbar">
        {["All", ...cats].map((c) => (
          <button key={c} className={c === cat ? "pill on" : "pill"} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="grid-books">
        {shown.map((b) => <BookCard key={b.id} book={b} onClick={() => openRead(`b:${b.id}`)} />)}
      </div>
    </>
  );
}
