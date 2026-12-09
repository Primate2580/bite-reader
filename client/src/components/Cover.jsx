import { hueFor, initials } from "../lib/text.js";

export default function Cover({ title }) {
  const h = hueFor(title);
  return (
    <div
      className="cover"
      style={{ background: `linear-gradient(135deg, hsl(${h} 70% 55%), hsl(${(h + 50) % 360} 70% 45%))` }}
    >
      {initials(title)}
    </div>
  );
}
