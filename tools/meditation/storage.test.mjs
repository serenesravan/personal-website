import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

const compiled = await build({ entryPoints: ["src/dates.ts"], bundle: true, format: "esm", write: false });
const moduleUrl = `data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString("base64")}`;
const { loadDays, loadStreaks, savePracticeDay } = await import(moduleUrl);
const storageKey = "meditation.practice-days.v1";
const signal = () => new AbortController().signal;

function browser() {
  const values = new Map([["other-page", "untouched"]]);
  globalThis.window = { localStorage: {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  } };
  return values;
}

test("days persist across reloads, deduplicate, and stay isolated from other pages", async () => {
  const values = browser();
  assert.deepEqual(await loadDays("2026-11", signal()), []);
  await savePracticeDay("2026-11-20");
  await savePracticeDay("2026-10-31");
  await savePracticeDay("2026-11-20");
  // Re-import the module to simulate fresh application state after a reload.
  const reloaded = await import(`${moduleUrl}#reload`);
  assert.deepEqual(await reloaded.loadDays("2026-11", signal()), ["2026-11-20"]);
  assert.deepEqual(await reloaded.loadDays("2026-10", signal()), ["2026-10-31"]);
  assert.equal(values.get("other-page"), "untouched");
  assert.deepEqual(JSON.parse(values.get(storageKey)), ["2026-10-31", "2026-11-20"]);
  await assert.rejects(savePracticeDay("2026-02-30"), /Invalid day/);
});

test("local streaks preserve four-days-per-week rules across a year boundary", async () => {
  browser();
  for (const day of ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24",
    "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-20"]) {
    await savePracticeDay(day);
  }
  assert.deepEqual(await loadStreaks("2027-01-03", signal()), { current: 2, longest: 2 });
  assert.deepEqual(await loadStreaks("2027-01-10", signal()), { current: 2, longest: 2 });
  assert.deepEqual(await loadStreaks("2027-01-11", signal()), { current: 0, longest: 2 });
});

test("storage failures and cancelled reads preserve the existing error paths", async () => {
  const values = browser();
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(loadDays("2026-11", controller.signal), { name: "AbortError" });
  values.set(storageKey, "corrupted");
  await assert.rejects(savePracticeDay("2026-11-20"));
  assert.equal(values.get(storageKey), "corrupted");
  window.localStorage.setItem = () => { throw new DOMException("Storage full", "QuotaExceededError"); };
  values.delete(storageKey);
  await assert.rejects(savePracticeDay("2026-11-20"), { name: "QuotaExceededError" });
});
