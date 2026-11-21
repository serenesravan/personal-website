"use client";

import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { dateKey, loadDays, loadStreaks, monthKey, monthStart, savePracticeDay } from "../dates";

import { MoodStar } from "./mood-star";
import { CalendarMoon } from "./moon";
import { StreakSummary } from "./streak-summary";
import type { PracticeStreaks } from "../practice-streaks";

const dateLabel = new Intl.DateTimeFormat("en", { dateStyle: "full" });
const monthLabel = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const daysInWeek = weekdays.length;
const doubleTapMs = 420;

type LogChange = "saving" | "celebrating" | "logged" | "failed";

function Arrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="11" height="16" viewBox="0 0 16 24" fill="currentColor" aria-hidden="true">
      <path
        d="M13.5 1C8.4.8 1 6.5 1 12s7.4 11.2 12.5 11c1.8-.1 2.1-1.2 1.2-2.4-2.4-3.1-4.6-5.7-5.7-8-.2-.4-.2-.8 0-1.2 1.1-2.3 3.3-4.9 5.7-8 .9-1.2.6-2.3-1.2-2.4Z"
        transform={direction === "right" ? "translate(16 0) scale(-1 1)" : undefined}
      />
    </svg>
  );
}

export default function Calendar() {
  const [today, setToday] = useState<Date | null>(null);
  const [month, setMonth] = useState<Date | null>(null);
  const [results, setResults] = useState<Partial<Record<string, string[] | null>>>({});
  const [refresh, setRefresh] = useState(0);
  const [logChanges, setLogChanges] = useState<Partial<Record<string, LogChange>>>({});
  const [announcement, setAnnouncement] = useState("");
  const lastTap = useRef<{ day: string; timestamp: number } | null>(null);
  const pendingDays = useRef(new Set<string>());
  const [streakResult, setStreakResult] = useState<{ day: string; streaks: PracticeStreaks | null }>();
  const todayKey = today ? dateKey(today) : "";
  const shownMonth = month ?? today;
  const key = shownMonth ? monthKey(shownMonth) : null;
  const currentMonth = today ? monthKey(today) : null;

  useEffect(() => {
    setToday(new Date());

    function updateDay() {
      const now = new Date();
      setToday((previous) => previous && dateKey(previous) === dateKey(now) ? previous : now);
    }
    function onShow() {
      if (document.hidden) return;
      updateDay();
      setRefresh((value) => value + 1);
    }

    const interval = window.setInterval(updateDay, 15000);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, []);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    loadDays(key, controller.signal).then((days) => {
      if (!controller.signal.aborted) setResults((previous) => ({ ...previous, [key]: days }));
    }).catch(() => {
      if (!controller.signal.aborted) setResults((previous) => ({ ...previous, [key]: null }));
    });
    return () => controller.abort();
  }, [key, refresh]);

  useEffect(() => {
    if (!todayKey) return;
    const controller = new AbortController();
    loadStreaks(todayKey, controller.signal)
      .then((streaks) => {
        if (!controller.signal.aborted) setStreakResult({ day: todayKey, streaks });
      }).catch(() => {
        if (!controller.signal.aborted) setStreakResult({ day: todayKey, streaks: null });
      });
    return () => controller.abort();
  }, [todayKey, refresh]);

  async function logDay(day: string, label: string) {
    if (day > dateKey(new Date()) || pendingDays.current.has(day)) return;
    pendingDays.current.add(day);
    setLogChanges((changes) => ({ ...changes, [day]: "saving" }));
    setAnnouncement("");
    try {
      await savePracticeDay(day);
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setLogChanges((changes) => ({ ...changes, [day]: reduceMotion ? "logged" : "celebrating" }));
      setAnnouncement(`Meditation logged for ${label}.`);
      setRefresh((value) => value + 1);
    } catch {
      setLogChanges((changes) => ({ ...changes, [day]: "failed" }));
      setAnnouncement(`Could not log meditation for ${label}. Try again.`);
    } finally {
      pendingDays.current.delete(day);
    }
  }

  function activateStar(event: MouseEvent<HTMLButtonElement>, day: string, label: string) {
    const previous = lastTap.current;
    // Keyboard and assistive activation use the button's normal single-click behavior.
    if (event.detail === 0 || (previous?.day === day && event.timeStamp - previous.timestamp <= doubleTapMs)) {
      lastTap.current = null;
      void logDay(day, label);
    } else {
      lastTap.current = { day, timestamp: event.timeStamp };
    }
  }

  const first = shownMonth ? monthStart(shownMonth) : null;
  const year = first?.getFullYear() ?? 0;
  const monthIndex = first?.getMonth() ?? 0;
  const daysInMonth = first ? new Date(year, monthIndex + 1, 0).getDate() : 0;
  const offset = first ? (first.getDay() + daysInWeek - 1) % daysInWeek : 0;
  const activeDays = key ? results[key] : undefined;
  const loggedDays = new Set(activeDays);
  const canGoForward = Boolean(key && currentMonth && key < currentMonth);
  const streaks = streakResult?.day === todayKey ? streakResult.streaks : undefined;
  const hasLoadError = activeDays === null || streaks === null;

  return (
    <main className="calendar-page">
      <div className="calendar-content">
        <section className="calendar-panel" aria-labelledby="calendar-title">
          <header className="calendar-header">
            <a href="#today" className="back-link" aria-label="Back to today">
              <CalendarMoon />
            </a>
            <button className="month-arrow" type="button" aria-label="Previous month"
              disabled={!first} onClick={() => first && setMonth(monthStart(first, -1))}>
              <Arrow direction="left" />
            </button>
            <h1 id="calendar-title" aria-live="polite">
              {first ? monthLabel.format(first) : "Meditation calendar"}
            </h1>
            <button className="month-arrow" type="button" aria-label="Next month"
              disabled={!canGoForward} onClick={() => first && setMonth(monthStart(first, 1))}>
              <Arrow direction="right" />
            </button>
            {hasLoadError && (
              <button type="button" className="calendar-retry" aria-label="Calendar or streaks could not load. Retry"
                onClick={() => {
                  if (key && activeDays === null) setResults((previous) => ({ ...previous, [key]: undefined }));
                  if (streaks === null) setStreakResult(undefined);
                  setRefresh((value) => value + 1);
                }}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M20 10a8 8 0 1 0-1.9 7.3M20 5v5h-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </header>
          <div className="calendar-weekdays" aria-hidden="true">
            {weekdays.map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="calendar-grid" aria-busy={activeDays === undefined}>
            {Array.from({ length: offset + daysInMonth }, (_, index) => {
              const number = index - offset + 1;
              if (number < 1) return <div key={index} aria-hidden="true" />;
              const date = new Date(year, monthIndex, number);
              const day = dateKey(date);
              const change = logChanges[day];
              const celebrating = change === "celebrating";
              const logged = loggedDays.has(day) || change === "logged" || celebrating;
              const saving = change === "saving";
              const label = dateLabel.format(date);
              const future = day > todayKey;
              const showFace = logged || (!future && Boolean(activeDays));

              return (
                <div className="day-cell" key={day} data-future={future}>
                  <time dateTime={day} aria-current={day === todayKey ? "date" : undefined}>
                    <span className="day-number" aria-hidden="true">{number}</span>
                    <span className="day-mood">
                      {showFace ? (
                        <button
                          type="button"
                          className="day-star-button"
                          aria-label={logged ? `${label}, meditation logged` : `Log meditation for ${label}`}
                          aria-describedby={logged ? undefined : "calendar-log-instructions"}
                          aria-disabled={logged || saving}
                          aria-busy={saving}
                          tabIndex={logged ? -1 : undefined}
                          data-log-state={change}
                          onClick={(event) => {
                            if (!logged && !saving && !future) activateStar(event, day, label);
                          }}
                          onAnimationEnd={(event) => {
                            if (event.animationName === "star-blink") {
                              setLogChanges((changes) => ({ ...changes, [day]: "logged" }));
                            }
                          }}
                        >
                          <MoodStar day={day} logged={logged} celebrating={celebrating} />
                        </button>
                      ) : <span className="day-placeholder" aria-hidden="true" />}
                    </span>
                    {!showFace && <span className="sr-only">{label}, {future ? "Upcoming" : "Status unavailable"}</span>}
                  </time>
                </div>
              );
            })}
          </div>
        </section>
        <StreakSummary streaks={streaks} />
        <span id="calendar-log-instructions" className="sr-only">Double-tap this star or press Enter to log the day.</span>
        <span className="sr-only" role="status">{announcement}</span>
      </div>
    </main>
  );
}
