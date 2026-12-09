import { useEffect, useState } from "react";

export default function Stash() {
  const [ideas, setIdeas] = useState(null);
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/ideas").then((r) => r.json()).then((d) => setIdeas(d.ideas));
  }, []);

  async function remove(id) {
    await fetch(`/api/ideas/${id}`, { method: "DELETE" });
    setIdeas((list) => list.filter((i) => i.id !== id));
  }

  if (!ideas) return <p className="muted">Loading…</p>;

  const needle = q.trim().toLowerCase();
  const shown = needle
    ? ideas.filter((i) => `${i.text} ${i.title}`.toLowerCase().includes(needle))
    : ideas;

  async function copyAll() {
    await navigator.clipboard.writeText(shown.map((i) => `“${i.text}” — ${i.title}`).join("\n\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!ideas.length)
    return (
      <div className="card center">
        <h3>Your Stash is empty</h3>
        <p className="muted">While reading, tap any sentence to save it here.</p>
        <a className="btn sm" href="#/read">Start reading</a>
      </div>
    );

  return (
    <>
      <div className="toolbar">
        <input
          className="input" type="search" placeholder="Search your ideas…"
          value={q} onChange={(e) => setQ(e.target.value)}
        />
        <button className="btn ghost sm" onClick={copyAll}>{copied ? "Copied!" : "Copy all"}</button>
      </div>
      <p className="muted count">{shown.length} {shown.length === 1 ? "idea" : "ideas"}</p>
      <div className="masonry">
        {shown.map((i) => (
          <div key={i.id} className="card idea">
            <p className="idea-text">{i.text}</p>
            <div className="idea-foot">
              <span className="src">{i.title}</span>
              <button className="btn danger" onClick={() => remove(i.id)}>Remove</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
