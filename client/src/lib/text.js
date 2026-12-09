export const SENT = /[^.!?]+[.!?]+["')\]”’]*\s*|[^.!?]+$/g;

// One punchy sentence to tease the bite (no AI needed).
export function hookLine(body) {
  const flat = body.replace(/\s+/g, " ").trim();
  const sentences = (flat.match(SENT) || [flat]).map((s) => s.trim());
  const good = sentences.find((s) => s.length >= 30 && s.length <= 140);
  return good || sentences[0].slice(0, 120) + "…";
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function initials(title) {
  return (
    title
      .split(/\s+/)
      .filter((w) => /^[A-Za-z]/.test(w))
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "B"
  );
}

export function hueFor(str) {
  let h = 0;
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
