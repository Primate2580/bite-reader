import { useState } from "react";

const thisMonth = () => new Date().toISOString().slice(0, 7);

export default function Library({ books, tracks, onChanged }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState("");
  const [month, setMonth] = useState(thisMonth());
  const [picked, setPicked] = useState([]);

  async function uploadFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      setMsg(res.ok ? `Added "${data.title}" (${data.bites} bites)` : data.error);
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

  const toggle = (id) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="library">
      <section>
        <h2>Add your own book</h2>
        <label className="file">
          {busy ? "Processing…" : "Choose EPUB, PDF or TXT"}
          <input type="file" accept=".epub,.pdf,.txt" onChange={uploadFile} disabled={busy} hidden />
        </label>
        {msg && <p className="muted">{msg}</p>}
      </section>

      <section>
        <h2>New monthly track</h2>
        <input
          type="text" placeholder="Theme, e.g. Faith + money"
          value={theme} onChange={(e) => setTheme(e.target.value)}
        />
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        <div className="picklist">
          {books.map((b) => (
            <label key={b.id}>
              <input type="checkbox" checked={picked.includes(b.id)} onChange={() => toggle(b.id)} />
              {b.title}
            </label>
          ))}
        </div>
        <button onClick={createTrack}>Create track</button>
      </section>

      {tracks.length > 0 && (
        <section>
          <h2>Your tracks</h2>
          {tracks.map((t) => (
            <div key={t.id} className="trackrow">
              <span>{t.month} · {t.theme} ({t.book_ids.length} books)</span>
              <button className="small" onClick={() => removeTrack(t.id)}>Delete</button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
