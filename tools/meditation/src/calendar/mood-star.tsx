const starOutline = "M48 2.6"
  + "C58 2.6 59.2 24.4 66.1 27.1C72.8 29.8 93.3 27 93.3 38"
  + "C93.3 47.5 75 54.3 75 61.6C75 68.1 83.9 82.7 75.4 87.5"
  + "C67.3 91.9 55.4 77 48 77C40.6 77 28.7 91.9 20.6 87.5"
  + "C12.1 82.7 21 68.1 21 61.6C21 54.3 2.7 47.5 2.7 38"
  + "C2.7 27 23.2 29.8 29.9 27.1C36.8 24.4 38 2.6 48 2.6Z";

const colors = ["#fec128", "#02a964", "#9d69e8"];
const expressions = [
  { eyes: "M39 45h.1 M57 45h.1", mouth: "M43 54q5-6 10 0" },
  { eyes: "M39 45h.1 M57 45h.1", mouth: "M44 53h8" },
  { eyes: "M36 42l6 2.6 M60 42l-6 2.6 M39 48h.1 M57 48h.1", mouth: "M43 55q5-5 10 0" },
];
const happy = { eyes: "M35 42.5q4.3 5.6 8.6 0 M52.4 42.5q4.3 5.6 8.6 0", mouth: "M43 52q5 5.8 10 0" };

function dateVariation(day: string) {
  // Date-derived variation keeps the same expression and color across reloads and devices.
  let hash = 2166136261;
  for (let i = 0; i < day.length; i++) {
    hash = Math.imul(hash ^ day.charCodeAt(i), 16777619);
  }
  // Mix the final bits so adjacent dates do not inherit patterns from their shared prefix.
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function MoodStar({ day, logged, celebrating }: {
  day: string; logged: boolean; celebrating: boolean;
}) {
  const variation = dateVariation(day);
  const color = colors[Math.floor(variation / expressions.length) % colors.length];
  const face = logged ? happy : expressions[variation % expressions.length];

  return (
    <svg viewBox="0 0 96 92" preserveAspectRatio="xMidYMin meet" className="mood-star" data-celebrating={celebrating} aria-hidden="true">
      <path className="mood-star-shell" d={starOutline} fill={logged ? color : "none"}
        stroke={logged && !celebrating ? "none" : "currentColor"} strokeWidth="2.8" strokeLinejoin="round" />
      <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
        <path className="mood-star-eyes" d={face.eyes} />
        <path d={face.mouth} />
      </g>
    </svg>
  );
}
