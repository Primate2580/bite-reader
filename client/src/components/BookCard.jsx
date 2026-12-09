import Cover from "./Cover.jsx";

export default function BookCard({ book, onClick }) {
  const pct = book.total ? Math.round((book.read / book.total) * 100) : 0;
  return (
    <button className="bookcard" onClick={onClick}>
      <Cover title={book.title} />
      <div className="t">{book.title}</div>
      <div className="bar"><div style={{ width: `${pct}%` }} /></div>
      <div className="s">{book.read}/{book.total} bites · {pct}%</div>
    </button>
  );
}
