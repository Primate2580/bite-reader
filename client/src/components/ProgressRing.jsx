export default function ProgressRing({ value, label }) {
  const r = 50;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <svg className="ring" width="120" height="120" viewBox="0 0 120 120">
      <circle className="ring-bg" cx="60" cy="60" r={r} fill="none" strokeWidth="10" />
      <circle
        className="ring-fg" cx="60" cy="60" r={r} fill="none" strokeWidth="10"
        strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="66" textAnchor="middle" className="ring-text">{label}</text>
    </svg>
  );
}
