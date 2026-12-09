import Icon from "./Icon.jsx";

const ITEMS = [
  { id: "home", label: "Home" },
  { id: "read", label: "Read" },
  { id: "stash", label: "Stash" },
  { id: "library", label: "Library" },
];

// Renders the desktop sidebar AND the mobile bottom bar; CSS shows the right one.
export default function Nav({ route }) {
  const link = (it) => (
    <a key={it.id} href={`#/${it.id}`} className={route === it.id ? "nav-item on" : "nav-item"}>
      <Icon name={it.id} />
      <span>{it.label}</span>
    </a>
  );
  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">B</div>
          Bite Reader
        </div>
        {ITEMS.map(link)}
        <div className="side-foot">Free. Your books, your pace.</div>
      </aside>
      <nav className="bottomnav">{ITEMS.map(link)}</nav>
    </>
  );
}
