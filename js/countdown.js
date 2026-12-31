/** Pure New Year countdown logic. Uses the runtime's local time zone. */

export const CELEBRATION_FULL_MS = 60 * 60 * 1000;
export const DEFAULT_FINALE_MS = 30 * 1000;
export const FINALE_CHOICES_MS = [10 * 1000, 30 * 1000, 60 * 1000];
export const FINALE_MS = DEFAULT_FINALE_MS;
export const PREVIEW_LEAD_PAD_MS = 5 * 1000;

export function normalizeFinaleMs(value) {
  const ms = Number(value);
  return FINALE_CHOICES_MS.includes(ms) ? ms : DEFAULT_FINALE_MS;
}

export function previewLeadMs(finaleMs = DEFAULT_FINALE_MS) {
  return normalizeFinaleMs(finaleMs) + PREVIEW_LEAD_PAD_MS;
}

export function startOfLocalYear(year) {
  return new Date(year, 0, 1, 0, 0, 0, 0);
}

export function startOfLocalFebruary(year) {
  return new Date(year, 1, 1, 0, 0, 0, 0);
}

export function celebrationIsGentle(nowInput) {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  if (now.getMonth() !== 0) return false;
  return now.getTime() - startOfLocalYear(now.getFullYear()).getTime() >= CELEBRATION_FULL_MS;
}

export function splitRemaining(ms) {
  const totalSeconds = Math.max(0, Math.floor(Number(ms) / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, totalSeconds };
}

export function pad(value, width = 2) {
  return String(Math.max(0, Math.floor(value))).padStart(width, "0");
}

export function detectTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Local time";
  } catch (error) {
    return "Local time";
  }
}

export function formatLocalTime(date, hour12) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: Boolean(hour12),
  }).format(date);
}

export function finaleDigit(remainingMs) {
  if (remainingMs <= 0) return 0;
  return Math.max(1, Math.ceil(remainingMs / 1000));
}

/**
 * @param {Date|number} nowInput
 * @param {{ finaleMs?: number }} [options]
 */
export function getCountdownState(nowInput, options = {}) {
  const finaleMs = normalizeFinaleMs(options.finaleMs != null ? options.finaleMs : DEFAULT_FINALE_MS);
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const t = now.getTime();
  const year = now.getFullYear();
  const nextYearStart = startOfLocalYear(year + 1).getTime();
  const februaryStart = startOfLocalFebruary(year).getTime();

  if (now.getMonth() === 0 && t < februaryStart) {
    return {
      mode: "celebration",
      nowYear: year,
      targetYear: year,
      targetTime: startOfLocalYear(year).getTime(),
      remainingMs: 0,
      celebrationEndsAt: februaryStart,
      parts: splitRemaining(0),
      isDecember: false,
      isNewYearsEve: false,
      finale: false,
      gentle: celebrationIsGentle(now),
    };
  }

  const remainingMs = Math.max(0, nextYearStart - t);
  const parts = splitRemaining(remainingMs);
  const isDecember = now.getMonth() === 11;
  const isNewYearsEve = isDecember && now.getDate() === 31;
  const finale = remainingMs > 0 && remainingMs <= finaleMs;

  let mode = "waiting";
  if (finale) mode = "finale";
  else if (isDecember) mode = "nye";

  return {
    mode,
    nowYear: year,
    targetYear: year + 1,
    targetTime: nextYearStart,
    remainingMs,
    celebrationEndsAt: 0,
    parts,
    isDecember,
    isNewYearsEve,
    finale,
    gentle: false,
  };
}

/** Simulated last-N-seconds preview used by the settings test mode. */
export function getPreviewState(elapsedMs, options = {}) {
  const finaleMs = normalizeFinaleMs(options.finaleMs != null ? options.finaleMs : DEFAULT_FINALE_MS);
  const leadMs = options.leadMs != null ? options.leadMs : previewLeadMs(finaleMs);
  const celebrationMs = options.celebrationMs != null ? options.celebrationMs : 12000;
  const targetYear = options.targetYear != null ? options.targetYear : new Date().getFullYear() + 1;
  const remainingMs = leadMs - elapsedMs;

  if (remainingMs > 0) {
    const finale = remainingMs <= finaleMs;
    return {
      mode: finale ? "finale" : "nye",
      preview: true,
      nowYear: targetYear - 1,
      targetYear,
      targetTime: 0,
      remainingMs,
      celebrationEndsAt: 0,
      parts: splitRemaining(remainingMs),
      isDecember: true,
      isNewYearsEve: true,
      finale,
    };
  }

  const celebElapsed = elapsedMs - leadMs;
  if (celebElapsed < celebrationMs) {
    return {
      mode: "celebration",
      preview: true,
      nowYear: targetYear,
      targetYear,
      targetTime: 0,
      remainingMs: 0,
      celebrationEndsAt: 0,
      parts: splitRemaining(0),
      isDecember: false,
      isNewYearsEve: false,
      finale: false,
    };
  }

  return null;
}
