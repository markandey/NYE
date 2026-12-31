import { normalizeFinaleMs } from "./countdown.js?v=2026.12.31.7";

export const STORAGE_KEY = "nye-countdown-settings-v1";

export const DEFAULT_SETTINGS = {
  theme: "flip",
  sound: false,
  volume: 0.7,
  voice: true,
  hour12: false,
  showSeconds: true,
  title: "New Year Countdown",
  message: "",
  celebrationMs: 24 * 60 * 60 * 1000,
  finaleMs: 30 * 1000,
  wakeLock: false,
  motion: "system",
  flicker: true,
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_SETTINGS, ...parsed };
    merged.finaleMs = normalizeFinaleMs(merged.finaleMs);
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function prefersReducedMotion(settings) {
  if (settings.motion === "reduce") return true;
  if (settings.motion === "full") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
