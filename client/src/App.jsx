import { useCallback, useEffect, useState } from "react";
import Nav from "./components/Nav.jsx";
import Home from "./pages/Home.jsx";
import Read from "./pages/Read.jsx";
import Stash from "./pages/Stash.jsx";
import Library from "./pages/Library.jsx";

const TITLES = { home: "Home", read: "Read", stash: "My Stash", library: "Library" };
async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${data.error || "request failed"} (${data.code || res.status})`);
  return data;
}

const getRoute = () => {
  const r = window.location.hash.replace(/^#\/?/, "");
  return r in TITLES ? r : "home";
};

export default function App() {
  const [route, setRoute] = useState(getRoute());
  const [books, setBooks] = useState([]);
  const [tracks, setTracks] = useState([]);
  const [stats, setStats] = useState({ today: 0, goal: 3, streak: 0, booksDone: 0, booksTotal: 0 });
  const [scope, setScope] = useState(""); // "" | "t:ID" | "b:ID"
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const on = () => setRoute(getRoute());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const refresh = useCallback(async () => {
    const [b, t] = await Promise.all([getJson("/api/books"), getJson("/api/tracks")]);
    setBooks(b.books);
    setStats(b.stats);
    setTracks(t.tracks);
    return t.tracks;
  }, []);

  // first load: default the reader to this month's track if there is one
  useEffect(() => {
    (async () => {
      try {
        const t = await refresh();
        const month = new Date().toISOString().slice(0, 7);
        const current = t.find((x) => x.month === month);
        if (current) setScope(`t:${current.id}`);
      } catch (e) {
        setError(`The server returned an error: ${e.message}. If this is the live site, the database may not be set up yet.`);
      } finally {
        setReady(true);
      }
    })();
  }, [refresh]);

  const openRead = (sc) => {
    setScope(sc);
    window.location.hash = "#/read";
  };

  return (
    <div className="shell">
      <Nav route={route} />
      <div className="main">
        <header className="topbar">
          <h1>{TITLES[route]}</h1>
          <div className="chips">
            {stats.streak > 0 && <span className="chip">🔥 {stats.streak}-day streak</span>}
            <span className="chip">{stats.today}/{stats.goal} today</span>
          </div>
        </header>
        <div className="page">
          {error && <p className="error">{error}</p>}
          {!ready && <p className="muted">Loading…</p>}
          {ready && route === "home" && (
            <Home books={books} tracks={tracks} stats={stats} scope={scope} openRead={openRead} />
          )}
          {ready && route === "read" && (
            <Read books={books} tracks={tracks} scope={scope} setScope={setScope} refresh={refresh} />
          )}
          {ready && route === "stash" && <Stash />}
          {ready && route === "library" && (
            <Library books={books} tracks={tracks} onChanged={refresh} openRead={openRead} />
          )}
        </div>
      </div>
    </div>
  );
}
