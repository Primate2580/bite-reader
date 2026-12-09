// Renders a poem with its line breaks. Tap a line to save it to your Stash.
export default function PoemView({ body, saved, onTap }) {
  return (
    <div className="poem">
      {body.split("\n\n").map((stanza, i) => (
        <div className="stanza" key={i}>
          {stanza.split("\n").map((ln, j) => {
            const t = ln.trim();
            return (
              <div key={j} className={saved.has(t) ? "line saved" : "line"} onClick={() => onTap(t)}>
                {ln}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
