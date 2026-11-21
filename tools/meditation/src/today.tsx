"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { CalendarCloud } from "./calendar-cloud";
import { dateKey, loadDays, monthKey, savePracticeDay } from "./dates";
import { startLava } from "./lava-flow";

const holdMs = 5000;
const touchPulseMs = 18;
const activationKeys = [" ", "Enter"];

export default function Today() {
  const [loggedDay, setLoggedDay] = useState("");
  const [today, setToday] = useState("");
  const [celebrationDay, setCelebrationDay] = useState("");
  const sun = useRef<HTMLDivElement>(null);
  const cloud = useRef<SVGPathElement>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const lava = useRef<SVGSVGElement>(null);
  const flow = useRef<ReturnType<typeof startLava> | null>(null);
  const input = useRef<number | "keyboard" | null>(null);
  const pulseOnRelease = useRef(false);
  const writing = useRef(false);
  const saved = useRef("");

  useEffect(() => {
    let controller: AbortController | undefined;
    let knownDay = "";

    function refresh(force = false) {
      const now = new Date();
      const day = dateKey(now);
      if (!force && day === knownDay) return;
      if (knownDay && day !== knownDay) {
        flow.current?.stop();
        flow.current = null;
        input.current = null;
        pulseOnRelease.current = false;
      }
      knownDay = day;
      setToday(day);
      controller?.abort();
      controller = new AbortController();
      loadDays(monthKey(now), controller.signal).then((days) => {
        if (days.includes(day)) {
          saved.current = day;
          setLoggedDay(day);
        }
      }).catch(() => {});
    }

    const visible = () => { if (!document.hidden) refresh(true); };
    refresh();
    const interval = window.setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", visible);
    return () => {
      controller?.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);

  useEffect(() => {
    function interrupt() {
      input.current = null;
      pulseOnRelease.current = false;
      flow.current?.stop();
    }
    const onVisibility = () => { if (document.hidden) interrupt(); };

    window.addEventListener("blur", interrupt);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", interrupt);
      document.removeEventListener("visibilitychange", onVisibility);
      flow.current?.stop();
    };
  }, []);

  async function logToday() {
    const day = dateKey(new Date());
    setToday(day);
    if (saved.current === day || writing.current) return;

    writing.current = true;
    setSaving(true);
    setCelebrationDay(day);
    setSaveError(false);
    try {
      await savePracticeDay(day);
      saved.current = day;
      setLoggedDay(day);
    } catch {
      setCelebrationDay("");
      setSaveError(true);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  function begin(source: number | "keyboard") {
    if (input.current !== null) return;
    input.current = source;
    setSaveError(false);
    const day = dateKey(new Date());
    const alreadyLogged = saved.current === day;
    if (alreadyLogged && flow.current?.resume()) return;
    if (alreadyLogged) setCelebrationDay("");
    flow.current?.stop();
    if (lava.current && sun.current && cloud.current) {
      flow.current = startLava(lava.current, sun.current, cloud.current, holdMs, alreadyLogged, () => {
        if (dateKey(new Date()) !== day) return;
        if (saved.current === day) setCelebrationDay(day);
        else void logToday();
      });
    }
  }

  function release(source: number | "keyboard", allowPause = false) {
    if (input.current !== source) return;
    input.current = null;
    pulseOnRelease.current = false;
    flow.current?.release(allowPause && saved.current === dateKey(new Date()));
  }

  function press(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || input.current !== null) return;

    // Keep the native switch as the real tap target so WebKit can toggle it.
    if (!(event.target instanceof HTMLInputElement)) {
      (event.target as Element).setPointerCapture(event.pointerId);
    }
    begin(event.pointerId);

    if (event.pointerType !== "touch" || typeof navigator.vibrate !== "function") return;
    // A first touch activates Chrome on pointerup, so defer that pulse.
    pulseOnRelease.current = navigator.userActivation?.hasBeenActive === false
      || !navigator.vibrate(touchPulseMs);
  }

  function lift(event: PointerEvent<HTMLDivElement>) {
    if (input.current === event.pointerId && pulseOnRelease.current) {
      navigator.vibrate?.(touchPulseMs);
    }
    release(event.pointerId, true);
  }

  function keyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape") { release("keyboard"); return; }
    if (!activationKeys.includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) begin("keyboard");
  }

  const logged = today !== "" && loggedDay === today;
  const celebrating = today !== "" && celebrationDay === today;
  const cloudIsBlue = logged || (saving && celebrating);

  return (
    <main className="home">
      <h1 className="sr-only">Meditation</h1>
      <a
        className="calendar-link"
        href="#calendar"
        aria-label={logged ? "Open meditation calendar. Today is logged." : "Open meditation calendar"}
        data-celebrating={celebrating}
      >
        <CalendarCloud blue={cloudIsBlue} outlineRef={cloud} />
      </a>
      <svg ref={lava} className="lava-flow" aria-hidden="true">
        <defs>
          <clipPath id="lava-edge"><path /></clipPath>
        </defs>
        <g opacity="0">
          <path fill="#fce26f" />
          <g clipPath="url(#lava-edge)">
            <path fill="#fdc824" />
            <path fill="#fd9d38" />
          </g>
        </g>
      </svg>
      <div
        className="sun"
        ref={sun}
        data-error={saveError}
        onPointerDown={press}
        onPointerUp={lift}
        onPointerCancel={(event) => release(event.pointerId)}
        onLostPointerCapture={(event) => release(event.pointerId)}
        onContextMenu={(event) => event.preventDefault()}
      >
        <button
          type="button"
          className="sun-button"
          aria-label={logged ? "Replay lava flow" : "Log today's meditation"}
          aria-describedby="gesture"
          onKeyDown={keyDown}
          onKeyUp={(event) => {
            if (!activationKeys.includes(event.key)) return;
            event.preventDefault();
            release("keyboard", true);
          }}
          onBlur={() => release("keyboard")}
          onClick={(event) => {
            if (event.detail !== 0 || input.current !== null) return;
            if (logged) {
              begin("keyboard");
              release("keyboard", true);
            } else void logToday();
          }}
        >
          <span className="sun-surface" />
          <svg className="sun-symbol" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path className="error-mark" d="M24 15v11m0 6v.4" />
          </svg>
        </button>
        <input type="checkbox" {...{ switch: "" }} className="sun-haptic-switch"
          aria-hidden="true" tabIndex={-1} />
      </div>
      <span className="sr-only" id="gesture">{logged ? "Press to replay." : "Hold for five seconds."}</span>
      <span className="sr-only" role="status">
        {saveError ? "Could not save. Hold to retry." : saving ? "Saving." : logged ? "Meditation logged for today." : ""}
      </span>
    </main>
  );
}
