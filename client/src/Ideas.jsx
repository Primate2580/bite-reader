import { useEffect, useState } from "react";

export default function Ideas() {
  const [ideas, setIdeas] = useState(null);
  const [copied, setCopied] = useState(false);

  async function load() {
    const data = await (await fetch("/api/ideas")).json();
    setIdeas(data.ideas);
  }
  useEffect(() => { load(); }, []);

  async function remove(id) {
    await fetch(`/api/ideas/${id}`, { method: "DELETE" });
    setIdeas((list) => list.filter((i) => i.id !== id));
  }

  async function copyAll() {
    const text = ideas.map((i) => `“${i.text}” — ${i.title}`).join("\n\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!ideas) return <p className="muted">Loading…</p>;
  if (!ideas.length)
    return <p className="muted">No saved ideas yet. While reading, tap any sentence to save it.</p>;

  return (
    <div className="ideas">
      <button className="small ghost" onClick={copyAll}>{copied ? "Copied!" : "Copy all"}</button>
      {ideas.map((i) => (
        <blockquote key={i.id}>
          <p>{i.text}</p>
          <footer>
            <span>{i.title}</span>
            <button className="small" onClick={() => remove(i.id)}>Remove</button>
          </footer>
        </blockquote>
      ))}
    </div>
  );
}
