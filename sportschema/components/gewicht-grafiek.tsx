import { kg } from "@/lib/format";

/** Rustige lijn van het gewicht over de tijd. De lijst eronder is de hoofdzaak. */
export default function GewichtGrafiek({
  punten,
}: {
  punten: { datum: string; gewicht: number }[];
}) {
  if (punten.length < 2) return null;

  const b = 300;
  const h = 72;
  const marge = 10;

  const min = Math.min(...punten.map((p) => p.gewicht));
  const max = Math.max(...punten.map((p) => p.gewicht));
  const spreiding = max - min || 1;

  const xy = punten.map((p, i) => {
    const x = marge + (i * (b - 2 * marge)) / (punten.length - 1);
    const y = h - marge - ((p.gewicht - min) / spreiding) * (h - 2 * marge);
    return { x, y };
  });

  const pad = xy.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");

  return (
    <figure className="mt-4 rounded-xl border border-clay bg-card p-3">
      <svg
        viewBox={`0 0 ${b} ${h}`}
        className="h-20 w-full"
        role="img"
        aria-label={`Gewicht van ${kg(min)} tot ${kg(max)} kg over ${punten.length} trainingen`}
      >
        <path d={pad} fill="none" stroke="#A6401F" strokeWidth="1.5" />
        {xy.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="2.5" fill="#A6401F" />
        ))}
      </svg>
      <figcaption className="tnum mt-1 flex justify-between text-xs text-ink/45">
        <span>{kg(min)} kg</span>
        <span>{kg(max)} kg</span>
      </figcaption>
    </figure>
  );
}
