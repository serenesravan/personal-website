export type PracticeStreaks = { current: number; longest: number };

const dayMs = 86_400_000;
const weekMs = 7 * dayMs;
const daysToQualify = 4;

function weekStart(day: string) {
  // The browser supplies local date keys. Use UTC arithmetic on those dates to avoid DST shifts.
  const date = new Date(`${day}T00:00:00Z`);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  return date.getTime() - daysSinceMonday * dayMs;
}

export function countStreaks(orderedDays: Iterable<string>, today: string): PracticeStreaks {
  const thisWeek = weekStart(today);
  let week = -Infinity;
  let loggedDays = 0;
  let lastQualified = -Infinity;
  let run = 0;
  let longest = 0;

  for (const day of orderedDays) {
    if (day > today) break;
    const start = weekStart(day);
    if (start !== week) {
      week = start;
      loggedDays = 0;
    }
    if (++loggedDays !== daysToQualify) continue;

    run = week - lastQualified === weekMs ? run + 1 : 1;
    longest = Math.max(longest, run);
    lastQualified = week;
  }

  // An in-progress week has until Sunday to qualify.
  return { current: thisWeek - lastQualified <= weekMs ? run : 0, longest };
}
