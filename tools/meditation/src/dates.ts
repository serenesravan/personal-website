import { countStreaks } from "./practice-streaks";

const storageKey = "meditation.practice-days.v1";
const dateKeyPattern = /^[1-9]\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function isDateKey(value: unknown): value is string {
  return typeof value === "string" && dateKeyPattern.test(value)
    && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value + "T");
}

export function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function monthKey(date: Date) {
  return dateKey(date).slice(0, 7);
}

export function monthStart(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
}

export async function loadDays(month: string, signal: AbortSignal): Promise<string[]> {
  signal.throwIfAborted();
  return readPracticeDays().filter((day) => day.startsWith(`${month}-`));
}

export async function savePracticeDay(day: string) {
  if (!isDateKey(day)) throw new Error("Invalid day.");
  const days = new Set(readPracticeDays());
  days.add(day);
  window.localStorage.setItem(storageKey, JSON.stringify([...days].sort()));
}

export async function loadStreaks(today: string, signal: AbortSignal) {
  signal.throwIfAborted();
  return countStreaks(readPracticeDays(), today);
}

function readPracticeDays(): string[] {
  const stored = window.localStorage.getItem(storageKey);
  if (stored === null) return [];
  const days: unknown = JSON.parse(stored);
  if (!Array.isArray(days) || !days.every(isDateKey)) {
    throw new Error("Could not load meditation days.");
  }
  return [...new Set(days)].sort();
}
