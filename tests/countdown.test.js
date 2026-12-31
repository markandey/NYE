import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  celebrationIsGentle,
  finaleDigit,
  getCountdownState,
  getPreviewState,
  splitRemaining,
  startOfLocalYear,
} from "../js/countdown.js";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

test("start of local year is January 1 midnight", () => {
  const d = startOfLocalYear(2027);
  assert.equal(d.getFullYear(), 2027);
  assert.equal(d.getMonth(), 0);
  assert.equal(d.getDate(), 1);
  assert.equal(d.getHours(), 0);
  assert.equal(d.getMinutes(), 0);
  assert.equal(d.getSeconds(), 0);
});

test("splitRemaining breaks a duration into clock parts", () => {
  const parts = splitRemaining(((1 * 86400) + (2 * 3600) + (3 * 60) + 4) * 1000 + 250);
  assert.deepEqual(parts, {
    days: 1,
    hours: 2,
    minutes: 3,
    seconds: 4,
    totalSeconds: 93784,
  });
});

test("December 31 evening counts down to the next January 1", () => {
  const now = new Date(2026, 11, 31, 22, 15, 0);
  const state = getCountdownState(now);
  assert.equal(state.mode, "nye");
  assert.equal(state.targetYear, 2027);
  assert.equal(state.isDecember, true);
  assert.equal(state.isNewYearsEve, true);
  assert.equal(state.parts.hours, 1);
  assert.equal(state.parts.minutes, 45);
  assert.equal(state.parts.seconds, 0);
  assert.equal(state.targetTime, startOfLocalYear(2027).getTime());
});

test("default finale starts 30 seconds before midnight", () => {
  const before = getCountdownState(new Date(2026, 11, 31, 23, 59, 29, 0));
  assert.equal(before.mode, "nye");
  assert.equal(before.finale, false);

  const start = getCountdownState(new Date(2026, 11, 31, 23, 59, 30, 0));
  assert.equal(start.mode, "finale");
  assert.equal(start.finale, true);
  assert.equal(finaleDigit(start.remainingMs), 30);

  const late = getCountdownState(new Date(2026, 11, 31, 23, 59, 51, 200));
  assert.equal(late.mode, "finale");
  assert.equal(finaleDigit(late.remainingMs), 9);
});

test("finale length can be 10, 30, or 60 seconds", () => {
  const at20 = new Date(2026, 11, 31, 23, 59, 40, 0);
  assert.equal(getCountdownState(at20, { finaleMs: 10000 }).mode, "nye");
  assert.equal(getCountdownState(at20, { finaleMs: 30000 }).mode, "finale");
  assert.equal(getCountdownState(new Date(2026, 11, 31, 23, 59, 0, 0), { finaleMs: 60000 }).mode, "finale");
  assert.equal(getCountdownState(new Date(2026, 11, 31, 23, 58, 59, 0), { finaleMs: 60000 }).mode, "nye");
});

test("exactly midnight on January 1 starts the celebration", () => {
  const now = new Date(2027, 0, 1, 0, 0, 0, 0);
  const state = getCountdownState(now);
  assert.equal(state.mode, "celebration");
  assert.equal(state.targetYear, 2027);
  assert.equal(state.remainingMs, 0);
});

test("January 1 afternoon still celebrates", () => {
  const now = new Date(2027, 0, 1, 15, 0, 0);
  const state = getCountdownState(now);
  assert.equal(state.mode, "celebration");
  assert.equal(state.targetYear, 2027);
  assert.equal(state.gentle, true);
});

test("January 31 23:59:59 still celebrates the new year", () => {
  const state = getCountdownState(new Date(2027, 0, 31, 23, 59, 59));
  assert.equal(state.mode, "celebration");
  assert.equal(state.targetYear, 2027);
});

test("February 1 00:00 returns to counting toward the next New Year", () => {
  const state = getCountdownState(new Date(2027, 1, 1, 0, 0, 0));
  assert.equal(state.mode, "waiting");
  assert.equal(state.targetYear, 2028);
  assert.equal(state.isDecember, false);
  assert.ok(state.remainingMs > 300 * DAY);
});

test("December 31 before midnight still counts down, then January begins celebration", () => {
  const eve = getCountdownState(new Date(2026, 11, 31, 23, 59, 59));
  assert.equal(eve.mode, "finale");
  assert.equal(eve.targetYear, 2027);
  const midnight = getCountdownState(new Date(2027, 0, 1, 0, 0, 0));
  assert.equal(midnight.mode, "celebration");
  assert.equal(midnight.gentle, false);
  assert.equal(celebrationIsGentle(new Date(2027, 0, 1, 0, 59, 59)), false);
  assert.equal(celebrationIsGentle(new Date(2027, 0, 1, 1, 0, 0)), true);
});

test("June uses the calm waiting mode and still targets next New Year", () => {
  const now = new Date(2027, 5, 15, 12, 0, 0);
  const state = getCountdownState(now);
  assert.equal(state.mode, "waiting");
  assert.equal(state.targetYear, 2028);
  assert.equal(state.isDecember, false);
});

test("December 1 is NYE season without being New Year's Eve", () => {
  const now = new Date(2029, 11, 1, 9, 0, 0);
  const state = getCountdownState(now);
  assert.equal(state.mode, "nye");
  assert.equal(state.targetYear, 2030);
  assert.equal(state.isDecember, true);
  assert.equal(state.isNewYearsEve, false);
});

test("year is computed from the current date, including later decades", () => {
  const now = new Date(2040, 11, 31, 23, 0, 0);
  const state = getCountdownState(now);
  assert.equal(state.targetYear, 2041);
  assert.equal(state.targetTime, startOfLocalYear(2041).getTime());
});

test("cocktail viewer lists four vodka and rum classics", async () => {
  const { COCKTAILS, renderCocktailCard } = await import("../js/cocktails.js");
  assert.equal(COCKTAILS.length, 4);
  assert.deepEqual(
    COCKTAILS.map((item) => item.name),
    ["Mojito", "Vodka Martini", "Cosmopolitan", "Daiquiri"]
  );
  assert.deepEqual(
    COCKTAILS.map((item) => item.spirit),
    ["White rum", "Vodka", "Vodka", "White rum"]
  );
  COCKTAILS.forEach((item) => {
    assert.ok(item.glass);
    assert.ok(item.garnish);
    assert.ok(item.ingredients.length >= 2);
    assert.ok(item.steps.length >= 3);
    item.ingredients.forEach((row) => {
      assert.ok(row.oz);
      assert.ok(row.ml);
    });
    const html = renderCocktailCard(item);
    assert.match(html, /drink-art/);
    assert.match(html, new RegExp(item.name));
    assert.match(html, /Garnish:/);
  });
  const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(page, /id="btn-cocktails"/);
  assert.match(page, /id="cocktails"/);
  assert.match(page, /id="btn-cocktail-prev"/);
  assert.match(page, /id="btn-cocktail-next"/);
  assert.match(page, /id="cocktail-dots"/);
});

test("release version is shared by the page, settings, and service worker", () => {
  const versionSrc = readFileSync(new URL("../js/version.js", import.meta.url), "utf8");
  const match = versionSrc.match(/APP_VERSION\s*=\s*"([^"]+)"/);
  assert.ok(match, "version.js must declare APP_VERSION");
  const version = match[1];
  const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(sw, /importScripts\("\.\/js\/version\.js"\)/);
  assert.match(sw, /nye-countdown-\$\{VERSION\}/);
  assert.match(sw, /request\.mode === "navigate"/);
  assert.match(sw, /cache: "no-store"/);
  assert.match(html, new RegExp(`js/version\\.js\\?v=${version}`));
  assert.match(html, new RegExp(`js/app\\.bundle\\.js\\?v=${version}`));
  assert.match(html, /id="app-version"/);
  assert.match(html, /id="fallback-clock"/);
  assert.doesNotMatch(html, /type="module"/);
  assert.match(app, /updateViaCache:\s*"none"/);
  assert.match(app, /registration\.update\(\)|swRegistration\.update\(\)/);
  const bundle = readFileSync(new URL("../js/app.bundle.js", import.meta.url), "utf8");
  assert.match(bundle, /NYE_APP_READY/);
  assert.doesNotMatch(bundle, /\bcatch\s*\{/);
});

test("day group is omitted only when fewer than 24 hours remain", async () => {
  const { groupsFromParts } = await import("../js/themes.js");
  const withDays = groupsFromParts({ days: 1, hours: 2, minutes: 3, seconds: 4 }, true);
  assert.deepEqual(withDays.map((g) => g.key), ["days", "hours", "minutes", "seconds"]);
  const lastDay = groupsFromParts({ days: 0, hours: 11, minutes: 5, seconds: 6 }, true);
  assert.deepEqual(lastDay.map((g) => g.key), ["hours", "minutes", "seconds"]);
  const noSeconds = groupsFromParts({ days: 0, hours: 0, minutes: 9, seconds: 8 }, false);
  assert.deepEqual(noSeconds.map((g) => g.key), ["hours", "minutes"]);
});

test("preview mode starts before the finale, then celebration, then ends", () => {
  const early = getPreviewState(1000, { targetYear: 2027 });
  assert.equal(early.mode, "nye");
  assert.equal(early.preview, true);
  assert.equal(early.parts.seconds, 34);

  const finale = getPreviewState(6000, { targetYear: 2027 });
  assert.equal(finale.mode, "finale");
  assert.equal(finaleDigit(finale.remainingMs), 29);

  const party = getPreviewState(36000, { targetYear: 2027, celebrationMs: 12000 });
  assert.equal(party.mode, "celebration");
  assert.equal(party.targetYear, 2027);

  const done = getPreviewState(48000, { targetYear: 2027, celebrationMs: 12000 });
  assert.equal(done, null);
});
