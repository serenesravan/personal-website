import type { Ref } from "react";

export function CalendarCloud({ blue, outlineRef }: { blue: boolean; outlineRef?: Ref<SVGPathElement> }) {
  return (
    <svg className="calendar-cloud" data-blue={blue} viewBox="0 0 104 68" aria-hidden="true">
      <path ref={outlineRef} className="cloud-body" d="M23 62a20 20 0 0 1-2-40C24 10 32 4 44 4c12 0 19 6 24 13a20 20 0 0 1 25 14 16.5 16.5 0 0 1-8 31Z" />
      <g className="cloud-face">
        <g className="cloud-idle-eyes">
          <g className="cloud-eyes">
            <ellipse cx="40" cy="35" rx="3.7" ry="4.3" />
            <ellipse cx="64" cy="35" rx="3.7" ry="4.3" />
            <g className="cloud-eye-glints">
              <circle cx="39" cy="33.5" r="1.25" />
              <circle cx="63" cy="33.5" r="1.25" />
            </g>
          </g>
        </g>
        <path className="cloud-mouth cloud-mouth-neutral" d="M48 45h8" />
        <path className="cloud-mouth cloud-mouth-smile" d="M46 43q6 8 12 0" />
      </g>
    </svg>
  );
}
