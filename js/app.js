import {
  detectTimeZone,
  finaleDigit,
  formatLocalTime,
  getCountdownState,
  getPreviewState,
} from "./countdown.js";
import { loadSettings, prefersReducedMotion, saveSettings } from "./settings.js";
import { SoundEngine } from "./audio.js";
import { CelebrationFX } from "./celebration.js";
import { THEMES, createTheme, themeById } from "./themes.js";

const PREVIEW_LEAD_MS = 15000;
const PREVIEW_CELEB_MS = 12000;

const els = {
  body: document.body,
  kicker: document.getElementById("kicker"),
  message: document.getElementById("message"),
  tz: document.getElementById("tz"),
  now: document.getElementById("now"),
  clock: document.getElementById("clock"),
  finale: document.getElementById("finale"),
  finaleNum: document.getElementById("finale-num"),
  celebrate: document.getElementById("celebrate"),
  celebYear: document.getElementById("celeb-year"),
  celebMsg: document.getElementById("celeb-msg"),
  status: document.getElementById("status"),
  settings: document.getElementById("settings"),
  themeGrid: document.getElementById("theme-grid"),
  fx: document.getElementById("fx"),
  install: document.getElementById("btn-install"),
  offline: document.getElementById("offline-badge"),
};

const settings = loadSettings();
const audio = new SoundEngine();
const fx = new CelebrationFX(els.fx);
let theme = null;
let themeId = "";
let lastSecondKey = "";
let lastFinale = null;
let lastMode = "";
let previewStarted = 0;
let deferredInstall = null;
let wakeLock = null;
let raf = 0;
let pseudoFullscreen = false;

function applyQueryOverrides() {
  const params = new URLSearchParams(location.search);
  if (params.get("theme") && THEMES.some((item) => item.id === params.get("theme"))) {
    settings.theme = params.get("theme");
  }
  if (params.get("celebrate") === "1") {
    previewStarted = performance.now() - PREVIEW_LEAD_MS - 200;
  }
  if (params.get("preview") === "1") {
    previewStarted = performance.now();
  }
}

function reduced() {
  return prefersReducedMotion(settings);
}

function persist() {
  saveSettings(settings);
}

function setTheme(id) {
  if (theme && themeId === id) return;
  if (theme) theme.unmount();
  themeId = id;
  theme = createTheme(id);
  theme.mount(els.clock, { audio });
  els.body.dataset.theme = id;
  const name = document.getElementById("theme-name");
  if (name) name.textContent = themeById(id).name;
  document.querySelectorAll(".theme-card").forEach((card) => {
    card.classList.toggle("active", card.dataset.theme === id);
  });
}

function currentState(nowMs) {
  if (previewStarted) {
    const preview = getPreviewState(nowMs - previewStarted, {
      leadMs: PREVIEW_LEAD_MS,
      celebrationMs: PREVIEW_CELEB_MS,
      targetYear: new Date().getFullYear() + (new Date().getMonth() === 0 && new Date().getDate() === 1 ? 0 : 1),
    });
    if (!preview) {
      previewStarted = 0;
    } else {
      return preview;
    }
  }
  return getCountdownState(new Date(), { celebrationMs: settings.celebrationMs });
}

function renderChrome(state, now) {
  const zone = detectTimeZone();
  const clock = formatLocalTime(now, settings.hour12);
  els.message.textContent = settings.message || "";
  els.message.hidden = !settings.message;
  els.tz.textContent = zone;
  els.now.textContent = clock;
  const setTz = document.getElementById("set-tz");
  const setNow = document.getElementById("set-now");
  if (setTz) setTz.textContent = zone;
  if (setNow) setNow.textContent = clock;
  els.body.dataset.mode = state.mode;
  els.body.classList.toggle("reduced-motion", reduced());
  els.body.classList.toggle("flicker", Boolean(settings.flicker) && !reduced());
  els.body.classList.toggle("hide-seconds", !settings.showSeconds);

  if (state.mode === "celebration") {
    els.kicker.textContent = `Happy New Year ${state.targetYear}`;
  } else if (state.mode === "finale") {
    els.kicker.textContent = state.preview ? "Preview finale" : "Midnight in";
  } else if (!state.isDecember) {
    els.kicker.textContent = `Entering ${state.targetYear} in`;
  } else {
    els.kicker.textContent = settings.title && settings.title !== "New Year Countdown"
      ? settings.title
      : `Entering ${state.targetYear} in`;
  }
}

function syncSoundButton() {
  const btn = document.getElementById("btn-sound");
  btn.textContent = settings.sound ? "Sound on" : "Sound off";
  btn.setAttribute("aria-pressed", settings.sound ? "true" : "false");
  btn.classList.toggle("sound-on", settings.sound);
  btn.classList.toggle("sound-off", !settings.sound);
}

function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function isIosSafari() {
  const ua = navigator.userAgent || "";
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return iOS;
}

function setPseudoFullscreen(on) {
  pseudoFullscreen = on;
  document.body.classList.toggle("pseudo-fullscreen", on);
  const exitBtn = document.getElementById("btn-exit-fs");
  const hint = document.getElementById("fs-hint");
  exitBtn.hidden = !on;
  hint.hidden = !(on && isIosSafari());
  document.getElementById("btn-fullscreen").textContent = on || fullscreenElement() ? "Exit full screen" : "Full screen";
}

async function toggleFullscreen() {
  if (pseudoFullscreen) {
    setPseudoFullscreen(false);
    return;
  }
  if (fullscreenElement()) {
    const exit = document.exitFullscreen || document.webkitExitFullscreen || document.webkitCancelFullScreen;
    if (exit) await exit.call(document);
    setPseudoFullscreen(false);
    return;
  }
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen || root.webkitRequestFullScreen;
  if (request) {
    try {
      await request.call(root);
      document.getElementById("btn-fullscreen").textContent = "Exit full screen";
      return;
    } catch {
      /* fall through to pseudo fullscreen */
    }
  }
  const videoFs = document.body.webkitEnterFullscreen;
  if (typeof videoFs === "function" && !isIosSafari()) {
    try {
      videoFs.call(document.body);
      return;
    } catch {
      /* fall through */
    }
  }
  setPseudoFullscreen(true);
}

function renderStage(state, now) {
  const celebrating = state.mode === "celebration";
  const finale = state.mode === "finale";
  els.celebrate.hidden = !celebrating;
  els.finale.hidden = !finale;
  els.clock.hidden = celebrating || finale;

  if (celebrating) {
    els.celebYear.textContent = String(state.targetYear);
    els.celebMsg.textContent = settings.message || `Welcome ${state.targetYear}`;
    if (lastMode !== "celebration") {
      fx.start({ reduced: reduced(), audio });
      audio.celebrate();
      audio.speak(`Happy New Year ${state.targetYear}`);
    }
  } else if (lastMode === "celebration") {
    fx.stop();
  }

  if (finale) {
    const digit = finaleDigit(state.remainingMs);
    els.finaleNum.textContent = String(digit);
    if (digit !== lastFinale) {
      lastFinale = digit;
      audio.beep(digit === 1);
      audio.speak(String(digit));
    }
  } else {
    lastFinale = null;
  }

  if (!celebrating && !finale) {
    theme.update({
      parts: state.parts,
      showSeconds: settings.showSeconds,
      reducedMotion: reduced(),
      now,
    });
  }

  lastMode = state.mode;
}

function onSecondBoundary(state) {
  const key = `${state.mode}:${state.parts.totalSeconds}:${state.targetYear}`;
  if (key === lastSecondKey) return;
  lastSecondKey = key;
  if (state.mode !== "finale" && state.mode !== "celebration" && settings.theme !== "flip") {
    audio.tick();
  }
  if (settings.theme === "neon" && settings.flicker) audio.neonBuzz();
}

function frame(ts) {
  raf = requestAnimationFrame(frame);
  const now = new Date();
  const state = currentState(previewStarted ? ts : now.getTime());
  renderChrome(state, now);
  renderStage(state, now);
  onSecondBoundary(state);

  if (settings.theme === "analog" && !els.clock.hidden) {
    theme.update({
      parts: state.parts,
      showSeconds: settings.showSeconds,
      reducedMotion: reduced(),
      now,
    });
  }
}

function fillSettingsForm() {
  document.getElementById("set-sound").checked = settings.sound;
  document.getElementById("set-volume").value = String(Math.round(settings.volume * 100));
  document.getElementById("set-voice").checked = settings.voice;
  document.getElementById("set-hour12").checked = settings.hour12;
  document.getElementById("set-seconds").checked = settings.showSeconds;
  document.getElementById("set-title").value = settings.title;
  document.getElementById("set-message").value = settings.message;
  document.getElementById("set-celeb").value = String(settings.celebrationMs);
  document.getElementById("set-wake").checked = settings.wakeLock;
  document.getElementById("set-motion").value = settings.motion;
  document.getElementById("set-flicker").checked = settings.flicker;
}

function bindSettings() {
  els.themeGrid.innerHTML = THEMES.map(
    (item) => `<button type="button" class="theme-card" data-theme="${item.id}">
      <strong>${item.name}</strong>
      <span>${item.blurb}</span>
    </button>`
  ).join("");

  els.themeGrid.addEventListener("click", (event) => {
    const card = event.target.closest(".theme-card");
    if (!card) return;
    settings.theme = card.dataset.theme;
    persist();
    setTheme(settings.theme);
  });

  const sync = async () => {
    settings.sound = document.getElementById("set-sound").checked;
    settings.volume = Number(document.getElementById("set-volume").value) / 100;
    settings.voice = document.getElementById("set-voice").checked;
    settings.hour12 = document.getElementById("set-hour12").checked;
    settings.showSeconds = document.getElementById("set-seconds").checked;
    settings.title = document.getElementById("set-title").value.trim() || "New Year Countdown";
    settings.message = document.getElementById("set-message").value.trim();
    settings.celebrationMs = Number(document.getElementById("set-celeb").value);
    settings.wakeLock = document.getElementById("set-wake").checked;
    settings.motion = document.getElementById("set-motion").value;
    settings.flicker = document.getElementById("set-flicker").checked;
    persist();
    audio.setVolume(settings.volume);
    audio.setVoice(settings.voice);
    if (settings.sound) {
      await audio.unlock();
      audio.setEnabled(true);
    } else {
      audio.setEnabled(false);
    }
    syncSoundButton();
    await applyWakeLock();
  };

  els.settings.addEventListener("change", sync);
  els.settings.addEventListener("input", sync);

  document.getElementById("btn-settings").addEventListener("click", () => {
    els.settings.hidden = !els.settings.hidden;
  });
  document.getElementById("btn-close-settings").addEventListener("click", () => {
    els.settings.hidden = true;
  });
  document.getElementById("btn-preview").addEventListener("click", () => {
    previewStarted = performance.now();
    lastMode = "";
    els.settings.hidden = true;
  });
  document.getElementById("btn-fullscreen").addEventListener("click", () => {
    toggleFullscreen();
  });
  document.getElementById("btn-exit-fs").addEventListener("click", () => {
    toggleFullscreen();
  });
  const syncFs = () => {
    const on = Boolean(fullscreenElement());
    document.getElementById("btn-fullscreen").textContent = on ? "Exit full screen" : "Full screen";
    document.getElementById("btn-exit-fs").hidden = !(on || pseudoFullscreen);
  };
  document.addEventListener("fullscreenchange", syncFs);
  document.addEventListener("webkitfullscreenchange", syncFs);
  document.getElementById("btn-sound").addEventListener("click", async () => {
    settings.sound = !settings.sound;
    persist();
    fillSettingsForm();
    syncSoundButton();
    if (settings.sound) {
      await audio.unlock();
      audio.setEnabled(true);
      audio.tick();
    } else {
      audio.setEnabled(false);
    }
  });
}

async function applyWakeLock() {
  if (!("wakeLock" in navigator)) return;
  try {
    if (settings.wakeLock) {
      wakeLock = await navigator.wakeLock.request("screen");
    } else if (wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    /* wake lock denied */
  }
}

function appBaseUrl() {
  const path = location.pathname;
  if (path.endsWith("/")) return path;
  if (path.endsWith(".html")) return path.replace(/\/[^/]*$/, "/");
  return `${path}/`;
}

async function registerWorker() {
  if (!("serviceWorker" in navigator)) return;
  const base = appBaseUrl();
  try {
    await navigator.serviceWorker.register(`${base}sw.js`, { scope: base });
  } catch (error) {
    console.warn("Service worker registration failed", error);
  }
}

function bindInstall() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstall = event;
    els.install.hidden = false;
  });
  els.install.addEventListener("click", async () => {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    await deferredInstall.userChoice;
    deferredInstall = null;
    els.install.hidden = true;
  });
}

function bindNetwork() {
  const sync = () => {
    els.offline.hidden = navigator.onLine;
  };
  window.addEventListener("online", sync);
  window.addEventListener("offline", sync);
  sync();
}

async function boot() {
  applyQueryOverrides();
  audio.setVolume(settings.volume);
  audio.setVoice(settings.voice);
  audio.setEnabled(false);
  fillSettingsForm();
  syncSoundButton();
  bindSettings();
  bindInstall();
  bindNetwork();
  setTheme(themeById(settings.theme).id);
  document.getElementById("theme-name").textContent = themeById(settings.theme).name;
  await applyWakeLock();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") applyWakeLock();
  });
  document.addEventListener(
    "pointerdown",
    () => {
      audio.unlock();
    },
    { once: true }
  );
  registerWorker();
  raf = requestAnimationFrame(frame);
}

boot();
