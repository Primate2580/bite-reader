import { useEffect, useState } from "react";
import ProgressRing from "../components/ProgressRing.jsx";
import BookCard from "../components/BookCard.jsx";
import { greeting } from "../lib/text.js";

export default function Home({ books, tracks, stats, scope, openRead }) {
  const [ideas, setIdeas] = useState([]);

  useEffect(() => {
    fetch("/api/ideas")
      .then((r) => r.json())
      .then((d) => setIdeas(d.ideas.slice(0, 4)))
      .catch(() => {});
  }, []);

  const left = Math.max(0, stats.goal - stats.today);
  const goalDone = left === 0;
  const month = new Date().toISOString().slice(0, 7);
  const track = tracks.find((t) => t.month === month);
  const trackBooks = track ? books.filter((b) => track.book_ids.includes(b.id)) : [];
  const inProgress = books
    .filter((b) => b.read < b.total)
    .sort((a, b) => b.read / b.total - a.read / a.total)
    .slice(0, 8);

  return (
    <>
      <section className="hero">
        <ProgressRing value={stats.today / stats.goal} label={`${stats.today}/${stats.goal}`} />
        <div>
          <h2>{greeting()}</h2>
          <p>
            {goalDone
              ? "Daily goal hit. Keep binging if you like."
              : `${left} more ${left === 1 ? "bite" : "bites"} to hit today's goal.`}
          </p>
          <button className="btn light" onClick={() => openRead(scope)}>
            {books.length ? "Continue reading →" : "Add a book to start"}
          </button>
        </div>
      </section>

      <section className="stats">
        <div className="card stat"><div className="num">{stats.streak}</div><div className="lbl">day streak</div></div>
        <div className="card stat"><div className="num">{stats.today}</div><div className="lbl">bites today</div></div>
        <div className="card stat">
          <div className="num">{stats.booksDone}/{stats.booksTotal}</div>
          <div className="lbl">books finished</div>
        </div>
      </section>

      <div className="sec-head"><h2>This month's track</h2></div>
      {track ? (
        <div className="card">
          <div className="row">
            <div>
              <div className="tag">{track.month}</div>
              <h3 className="track-title">{track.theme}</h3>
            </div>
            <button className="btn sm" onClick={() => openRead(`t:${track.id}`)}>Read track</button>
          </div>
          <div className="track-books">
            {trackBooks.map((b) => {
              const pct = b.total ? Math.round((b.read / b.total) * 100) : 0;
              return (
                <div key={b.id} className="track-book">
                  <span>{b.title}</span>
                  <div className="bar"><div style={{ width: `${pct}%` }} /></div>
                  <span className="muted">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="card">
          <p className="muted">No track for this month yet.</p>
          <a className="btn ghost sm" href="#/library">Create one in Library</a>
        </div>
      )}

      {inProgress.length > 0 && (
        <>
          <div className="sec-head"><h2>Keep going</h2></div>
          <div className="hscroll">
            {inProgress.map((b) => (
              <BookCard key={b.id} book={b} onClick={() => openRead(`b:${b.id}`)} />
            ))}
          </div>
        </>
      )}

      {ideas.length > 0 && (
        <>
          <div className="sec-head">
            <h2>Recently saved</h2>
            <a href="#/stash" className="link">See all</a>
          </div>
          <div className="masonry">
            {ideas.map((i) => (
              <div key={i.id} className="card idea">
                <p className="idea-text">{i.text}</p>
                <div className="src">{i.title}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
