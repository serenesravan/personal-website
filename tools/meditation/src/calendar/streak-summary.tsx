import { useId, useState } from "react";
import type { PracticeStreaks } from "../practice-streaks";

// The rounded cap follows the head's 75 × 72 ellipse at its resting position.
const cometTail = "c28-19 60-40 94-52C55 170 18 212 3 253C68 193 151 166 252.5934 145.4266";
const cometTrail = `M207.6952 8.7237C136.6 37.7 49 99 4 185${cometTail}A75 72 0 1 0 207.6952 8.7237Z`;

function Comet({ playing }: { playing: boolean }) {
  const highlightId = useId();

  return (
    <svg className="streak-art streak-comet" data-playing={playing} viewBox="0 0 316 256" aria-hidden="true">
      <defs>
        <linearGradient id={highlightId} gradientUnits="userSpaceOnUse" x1="0" x2="242" y1="0" y2="0">
          <stop offset="55%" stopColor="#fba8d4" />
          <stop offset="100%" stopColor="#fba8d4" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill="#f997cd" d={cometTrail} />
      <path fill={`url(#${highlightId})`} d={`M4 185${cometTail}C238 103 126 118 4 185Z`} />
      <g transform="translate(237 75)">
        <g className="streak-comet-head">
          <ellipse rx="75" ry="72" fill="#f570b7" />
          <path d="M-40-13q13 18 27 0m29 0q14 18 27 0m-57 33q16 19 33 0"
            fill="none" stroke="#111" strokeWidth="6.5" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

const frontOrbit = "M1 122A179 43 0 0 0 359 122";
const ringOrbit = frontOrbit + "A179 43 0 0 0 1 122Z";
const ringTilt = "rotate(-17 180 122)";

function Planet({ playing }: { playing: boolean }) {
  const surfaceId = useId();
  const frontId = useId();

  return (
    <svg className="streak-art streak-planet" data-playing={playing} viewBox="0 0 360 256" aria-hidden="true">
      <defs>
        <clipPath id={surfaceId}>
          <ellipse cx="178" cy="117" rx="103" ry="101" />
        </clipPath>
        <clipPath id={frontId}>
          <rect x="-10" y="122" width="380" height="60" />
        </clipPath>
      </defs>
      <g transform={ringTilt}>
        <path d={ringOrbit} fill="none" stroke="#c6997d" strokeWidth="14" />
        <path className="streak-ring-motion" d={ringOrbit} pathLength="100"
          fill="none" stroke="#fff0de" strokeWidth="8" strokeLinecap="round" />
      </g>
      <ellipse cx="178" cy="117" rx="103" ry="101" fill="#a46a49" />
      <g clipPath={`url(#${surfaceId})`}>
        <g transform={ringTilt}>
          <path d={frontOrbit} fill="none" stroke="#fff3e9" strokeWidth="13" />
          <path className="streak-ring-motion" d={ringOrbit} pathLength="100" clipPath={`url(#${frontId})`}
            fill="none" stroke="#d29b71" strokeWidth="8" strokeLinecap="round" />
        </g>
      </g>
      <path d="M136 87q14 18 29 0m27 0q14 18 29 0m-60 32q17 19 34 0"
        fill="none" stroke="#111" strokeWidth="6.5" strokeLinecap="round" />
    </svg>
  );
}

function formatWeeks(weeks: number | undefined) {
  if (weeks === undefined) return "—";
  return `${weeks} ${weeks === 1 ? "week" : "weeks"}`;
}

export function StreakSummary({ streaks }: { streaks: PracticeStreaks | null | undefined }) {
  const [cometPlay, setCometPlay] = useState(0);
  const [planetPlay, setPlanetPlay] = useState(0);

  return (
    <section aria-label="Meditation streaks" aria-busy={streaks === undefined}>
      <div className="streaks">
        <div className="streak-stat">
          <button type="button" className="streak-art-button" aria-label="Animate current streak comet"
            onClick={() => setCometPlay((play) => play + 1)}>
            <Comet key={cometPlay} playing={cometPlay > 0} />
          </button>
          <dl className="streak-copy">
            <dt>Current streak</dt>
            <dd>{formatWeeks(streaks?.current)}</dd>
          </dl>
        </div>
        <div className="streak-stat">
          <button type="button" className="streak-art-button" aria-label="Rotate longest streak planet ring"
            onClick={() => setPlanetPlay((play) => play + 1)}>
            <Planet key={planetPlay} playing={planetPlay > 0} />
          </button>
          <dl className="streak-copy">
            <dt>Longest streak</dt>
            <dd>{formatWeeks(streaks?.longest)}</dd>
          </dl>
        </div>
      </div>
    </section>
  );
}
