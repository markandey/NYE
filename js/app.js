import {
  detectTimeZone,
  finaleDigit,
  formatLocalTime,
  getCountdownState,
  getPreviewState,
  normalizeFinaleMs,
  pad,
  previewLeadMs,
} from "./countdown.js?v=2026.12.31.12";
import { loadSettings, prefersReducedMotion, saveSettings } from "./settings.js?v=2026.12.31.12";
import { SoundEngine } from "./audio.js?v=2026.12.31.12";
import { CelebrationFX } from "./celebration.js?v=2026.12.31.12";
import { THEMES, createTheme, themeById } from "./themes.js?v=2026.12.31.12";
import { COCKTAILS, renderCocktailCard } from "./cocktails.js?v=2026.12.31.12";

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
let latestState = null;
let pendingUpdateReload = false;
let updateReloadStarted = false;
let swRegistration = null;
let cocktailIndex = 0;
let cocktailFlipTimer = 0;
let cocktailToastTimer = 0;
let cocktailTouchX = 0;
let cocktailTouchY = 0;
let cocktailHashReady = false;

const APP_VERSION = window.APP_VERSION || "dev";
const APP_BUILD = window.APP_BUILD || APP_VERSION;
const UPDATE_CHECK_MS = 15 * 60 * 1000;
const RELOAD_GUARD_MS = 20000;
const MIDNIGHT_GUARD_MS = 60 * 1000;

function applyQueryOverrides() {
  const params = new URLSearchParams(location.search);
  if (params.get("theme") && THEMES.some((item) => item.id === params.get("theme"))) {
    settings.theme = params.get("theme");
  }
  if (params.get("celebrate") === "1") {
    previewStarted = performance.now() - previewLeadMs(settings.finaleMs) - 200;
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
  fitStage(true);
}

function currentState(nowMs) {
  if (previewStarted) {
    const preview = getPreviewState(nowMs - previewStarted, {
      leadMs: previewLeadMs(settings.finaleMs),
      finaleMs: settings.finaleMs,
      celebrationMs: PREVIEW_CELEB_MS,
      targetYear: new Date().getFullYear() + (new Date().getMonth() === 0 && new Date().getDate() === 1 ? 0 : 1),
    });
    if (!preview) {
      previewStarted = 0;
    } else {
      return preview;
    }
  }
  return getCountdownState(new Date(), {
    finaleMs: settings.finaleMs,
  });
}

function plainLocalTime(now) {
  const hours24 = now.getHours();
  const minutes = pad(now.getMinutes());
  const seconds = pad(now.getSeconds());
  if (!settings.hour12) return `${pad(hours24)}:${minutes}:${seconds}`;
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${minutes}:${seconds} ${suffix}`;
}

function plainCountdownText(state) {
  if (!state) return "";
  if (state.mode === "celebration") return `Happy New Year ${state.targetYear}`;
  if (state.mode === "finale") return String(finaleDigit(state.remainingMs));
  const parts = state.parts || {};
  const bits = [];
  if (parts.days > 0) bits.push(pad(parts.days, parts.days > 99 ? 3 : 2));
  bits.push(pad(parts.hours || 0), pad(parts.minutes || 0));
  if (settings.showSeconds) bits.push(pad(parts.seconds || 0));
  return bits.join(":");
}

function showFallbackClock(state) {
  const fallback = document.getElementById("fallback-clock");
  if (!fallback) return;
  if (els.clock) els.clock.hidden = true;
  fallback.hidden = false;
  if (state) fallback.textContent = plainCountdownText(state);
}

function hideFallbackClock() {
  const fallback = document.getElementById("fallback-clock");
  if (fallback) fallback.hidden = true;
}

function renderChrome(state, now) {
  let zone = "Local time";
  let clock = plainLocalTime(now);
  try {
    zone = detectTimeZone();
  } catch (error) {
    console.warn("Time zone lookup failed", error);
  }
  try {
    clock = formatLocalTime(now, settings.hour12);
  } catch (error) {
    console.warn("Local time format failed", error);
  }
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
    els.kicker.textContent = "";
    els.kicker.hidden = true;
  } else if (state.mode === "finale") {
    els.kicker.hidden = false;
    els.kicker.textContent = state.preview ? "Preview finale" : "Midnight in";
  } else if (!state.isDecember) {
    els.kicker.hidden = false;
    els.kicker.textContent = `Entering ${state.targetYear} in`;
  } else {
    els.kicker.hidden = false;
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
  revealControls();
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
    } catch (error) {
      /* fall through to pseudo fullscreen */
    }
  }
  const videoFs = document.body.webkitEnterFullscreen;
  if (typeof videoFs === "function" && !isIosSafari()) {
    try {
      videoFs.call(document.body);
      return;
    } catch (error) {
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
  if (celebrating || finale) hideFallbackClock();

  if (!celebrating && !finale) {
    try {
      if (!theme) throw new Error("theme missing");
      theme.update({
        parts: state.parts,
        showSeconds: settings.showSeconds,
        reducedMotion: reduced(),
        now,
      });
      hideFallbackClock();
      els.clock.hidden = false;
    } catch (error) {
      console.warn("Theme render failed", error);
      showFallbackClock(state);
    }
  }

  try {
    if (celebrating) {
      els.celebYear.textContent = String(state.targetYear);
      els.celebMsg.textContent = settings.message || `Welcome ${state.targetYear}`;
      if (lastMode !== "celebration") {
        fx.start({ reduced: reduced(), audio, gentle: Boolean(state.gentle) });
        audio.celebrate();
        audio.speak(`Happy New Year ${state.targetYear}`);
      } else {
        fx.setGentle(Boolean(state.gentle));
      }
    } else if (lastMode === "celebration") {
      fx.stop();
    }
  } catch (error) {
    console.warn("Celebration effects failed", error);
  }

  try {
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
  } catch (error) {
    console.warn("Finale render failed", error);
    if (finale) showFallbackClock(state);
  }

  lastMode = state.mode;
}

let lastFitKey = "";

function viewportSize() {
  const doc = document.documentElement;
  return {
    w: window.innerWidth || doc.clientWidth || 960,
    h: window.innerHeight || doc.clientHeight || 540,
  };
}

function stageTargets() {
  const size = viewportSize();
  const portrait = size.h > size.w;
  return {
    w: size.w,
    h: size.h,
    portrait,
    targetW: Math.floor(size.w * (portrait ? 0.94 : 0.88)),
    targetH: Math.floor(size.h * (portrait ? 0.46 : 0.6)),
  };
}

function setBoardScale(el, scale) {
  const value = "scale(" + scale + ")";
  el.style.webkitTransformOrigin = "center center";
  el.style.transformOrigin = "center center";
  el.style.webkitTransform = value;
  el.style.transform = value;
}

function clearBoardScale(el) {
  el.style.webkitTransform = "none";
  el.style.transform = "none";
}

function fitTextBlock(el, targetW, targetH) {
  if (!el) return;
  el.style.fontSize = "100px";
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;
  let size = Math.floor(100 * Math.min(targetW / rect.width, targetH / rect.height));
  if (size < 36) size = 36;
  el.style.fontSize = size + "px";
}

function fitClockBoard() {
  const clock = els.clock;
  if (!clock) return;
  if (clock.hidden) {
    clock.style.minHeight = "";
    return;
  }
  const board = clock.querySelector(".analog-wrap") || clock.querySelector(".clock-board");
  if (!board) return;
  clearBoardScale(board);
  const rect = board.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return;
  const targets = stageTargets();
  let targetW = targets.targetW;
  let targetH = targets.targetH;
  const stage = document.getElementById("stage");
  if (stage) {
    const stageRect = stage.getBoundingClientRect();
    if (stageRect.width > 40) targetW = Math.min(targetW, Math.floor(stageRect.width * 0.98));
    if (stageRect.height > 40) targetH = Math.min(targetH, Math.floor(stageRect.height * 0.96));
  }
  let scale = Math.min(targetW / rect.width, targetH / rect.height);
  if (!isFinite(scale) || scale <= 0) scale = 1;
  setBoardScale(board, scale);
  clock.style.minHeight = Math.ceil(rect.height * scale) + "px";
  clock.setAttribute("data-fit-width", String(Math.round(rect.width * scale)));
  clock.setAttribute("data-fit-height", String(Math.round(rect.height * scale)));
}

function fitStage(force) {
  const targets = stageTargets();
  const board = els.clock && (els.clock.querySelector(".analog-wrap") || els.clock.querySelector(".clock-board"));
  const units = board ? board.querySelectorAll(".unit").length : 0;
  const pieces = board ? board.querySelectorAll(".flip-digit, .nixie-tube, .glyph, .seven").length : 0;
  const key = [
    targets.w,
    targets.h,
    themeId,
    units,
    pieces,
    els.clock && els.clock.hidden ? 1 : 0,
    els.finale && els.finale.hidden ? 1 : 0,
    els.celebrate && els.celebrate.hidden ? 1 : 0,
    fullscreenElement() || pseudoFullscreen ? 1 : 0,
    document.body.classList.contains("controls-idle") ? 1 : 0,
    lastSecondKey,
  ].join("|");
  if (!force && key === lastFitKey) return;
  lastFitKey = key;
  try {
    fitClockBoard();
  } catch (error) {
    console.warn("Clock fit failed", error);
  }
  try {
    if (els.finale && !els.finale.hidden) fitTextBlock(els.finaleNum, targets.targetW, targets.targetH);
    if (els.celebrate && !els.celebrate.hidden) {
      fitTextBlock(els.celebYear, targets.targetW, Math.floor(targets.h * 0.42));
    }
    const fallback = document.getElementById("fallback-clock");
    if (fallback && !fallback.hidden) fitTextBlock(fallback, targets.targetW, targets.targetH);
  } catch (error) {
    console.warn("Stage text fit failed", error);
  }
}

let idleTimer = 0;

function fullscreenActive() {
  return Boolean(fullscreenElement()) || pseudoFullscreen;
}

function scheduleControlsHide() {
  if (idleTimer) window.clearTimeout(idleTimer);
  idleTimer = 0;
  if (!fullscreenActive() || isSettingsOpen() || isCocktailsOpen()) {
    document.body.classList.remove("controls-idle");
    return;
  }
  idleTimer = window.setTimeout(() => {
    if (!fullscreenActive() || isSettingsOpen() || isCocktailsOpen()) return;
    document.body.classList.add("controls-idle");
    fitStage(true);
  }, 3500);
}

function revealControls() {
  document.body.classList.remove("controls-idle");
  scheduleControlsHide();
  fitStage(true);
}

function bindControlReveal() {
  const reveal = () => revealControls();
  document.addEventListener("keydown", reveal);
  document.addEventListener("mousemove", reveal);
  document.addEventListener("mousedown", reveal);
  document.addEventListener("touchstart", reveal);
  document.addEventListener("pointerdown", reveal);
  document.addEventListener("focusin", reveal);
  window.addEventListener("resize", () => {
    fitStage(true);
    scheduleControlsHide();
  });
  window.addEventListener("orientationchange", () => {
    window.setTimeout(() => fitStage(true), 50);
  });
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
    document.fonts.ready.then(() => fitStage(true)).catch(() => {});
  }
}

function onSecondBoundary(state) {
  const key = `${state.mode}:${state.parts.totalSeconds}:${state.targetYear}`;
  if (key === lastSecondKey) return;
  lastSecondKey = key;
  try {
    if (state.mode !== "finale" && state.mode !== "celebration" && settings.theme !== "flip") {
      audio.tick();
    }
    if (settings.theme === "neon" && settings.flicker) audio.neonBuzz();
  } catch (error) {
    console.warn("Tick sound failed", error);
  }
}

function frame(ts) {
  raf = requestAnimationFrame(frame);
  const now = new Date();
  let state = null;
  try {
    state = currentState(previewStarted ? ts : now.getTime());
    latestState = state;
  } catch (error) {
    console.warn("Countdown state failed", error);
    showFallbackClock(latestState);
    return;
  }

  try {
    renderChrome(state, now);
    window.NYE_APP_READY = true;
  } catch (error) {
    console.warn("Header render failed", error);
    try {
      els.now.textContent = plainLocalTime(now);
      window.NYE_APP_READY = true;
    } catch (inner) {
      console.warn("Plain time render failed", inner);
    }
  }

  try {
    renderStage(state, now);
  } catch (error) {
    console.warn("Stage render failed", error);
    showFallbackClock(state);
  }

  try {
    onSecondBoundary(state);
  } catch (error) {
    console.warn("Second boundary failed", error);
  }

  try {
    maybeReturnFromCocktails(state);
  } catch (error) {
    console.warn("Cocktail finale return failed", error);
  }

  try {
    maybeApplyPendingUpdate();
  } catch (error) {
    console.warn("Update check failed", error);
  }

  if (settings.theme === "analog" && els.clock && !els.clock.hidden && theme) {
    try {
      theme.update({
        parts: state.parts,
        showSeconds: settings.showSeconds,
        reducedMotion: reduced(),
        now,
      });
    } catch (error) {
      console.warn("Analog render failed", error);
      showFallbackClock(state);
    }
  }

  try {
    fitStage(false);
  } catch (error) {
    console.warn("Stage fit failed", error);
  }
}

function showAppVersion() {
  const label = APP_BUILD === APP_VERSION ? APP_VERSION : `${APP_VERSION} (${APP_BUILD})`;
  const el = document.getElementById("app-version");
  if (el) el.textContent = label;
}

function fillSettingsForm() {
  showAppVersion();
  document.getElementById("set-sound").checked = settings.sound;
  document.getElementById("set-volume").value = String(Math.round(settings.volume * 100));
  document.getElementById("set-voice").checked = settings.voice;
  document.getElementById("set-hour12").checked = settings.hour12;
  document.getElementById("set-seconds").checked = settings.showSeconds;
  document.getElementById("set-title").value = settings.title;
  document.getElementById("set-message").value = settings.message;
  document.getElementById("set-finale").value = String(normalizeFinaleMs(settings.finaleMs));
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
    settings.finaleMs = normalizeFinaleMs(document.getElementById("set-finale").value);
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
    if (els.settings.hidden) openSettings();
    else closeSettings();
  });
  document.getElementById("btn-close-settings").addEventListener("click", () => {
    closeSettings();
  });
  document.getElementById("btn-preview").addEventListener("click", () => {
    previewStarted = performance.now();
    lastMode = "";
    closeSettings();
    closeCocktails();
  });
  bindCocktails();
  bindRemoteKeys();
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
    revealControls();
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
  } catch (error) {
    /* wake lock denied */
  }
}

function appBaseUrl() {
  const path = location.pathname;
  if (path.endsWith("/")) return path;
  if (path.endsWith(".html")) return path.replace(/\/[^/]*$/, "/");
  return `${path}/`;
}

function updateMustWait() {
  if (previewStarted) return true;
  const state = latestState;
  if (!state) return false;
  if (state.mode === "celebration" || state.mode === "finale") return true;
  const finaleWindowMs = Math.max(MIDNIGHT_GUARD_MS, previewLeadMs(settings.finaleMs));
  if (state.remainingMs > 0 && state.remainingMs <= finaleWindowMs) return true;
  return false;
}

function showUpdateToast(text) {
  const toast = document.getElementById("update-toast");
  if (!toast) return;
  toast.textContent = text;
  toast.hidden = false;
}

function reloadForUpdate() {
  if (updateReloadStarted) return;
  const last = Number(sessionStorage.getItem("nye-sw-reloaded") || 0);
  if (Date.now() - last < RELOAD_GUARD_MS) return;
  updateReloadStarted = true;
  sessionStorage.setItem("nye-sw-reloaded", String(Date.now()));
  showUpdateToast("Updated — reloading");
  window.setTimeout(() => {
    const url = new URL(location.href);
    url.searchParams.set("updated", String(Date.now()));
    location.replace(url.toString());
  }, 400);
}

function stripUpdateParam() {
  const url = new URL(location.href);
  if (!url.searchParams.has("updated")) return;
  url.searchParams.delete("updated");
  const search = url.searchParams.toString();
  history.replaceState(null, "", `${url.pathname}${search ? `?${search}` : ""}${url.hash}`);
}

function scheduleUpdateReload() {
  pendingUpdateReload = true;
  maybeApplyPendingUpdate();
}

function maybeApplyPendingUpdate() {
  if (!pendingUpdateReload || updateReloadStarted) return;
  if (updateMustWait()) {
    showUpdateToast("Update ready — reloads after midnight");
    return;
  }
  reloadForUpdate();
}

async function readRemoteVersion() {
  const base = appBaseUrl();
  const response = await fetch(`${base}js/version.js?fresh=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) return null;
  const text = await response.text();
  const match = text.match(/APP_VERSION\s*=\s*"([^"]+)"/);
  return match ? match[1] : null;
}

async function checkForWorkerUpdate() {
  if (!("serviceWorker" in navigator)) return;
  const base = appBaseUrl();
  try {
    await fetch(`${base}sw.js?fresh=${Date.now()}`, { cache: "no-store" });
  } catch (error) {
    /* offline: keep the installed worker */
  }

  let remoteVersion = null;
  try {
    remoteVersion = await readRemoteVersion();
  } catch (error) {
    remoteVersion = null;
  }

  try {
    if (remoteVersion && remoteVersion !== APP_VERSION) {
      swRegistration = await navigator.serviceWorker.register(
        `${base}sw.js?v=${encodeURIComponent(remoteVersion)}&fresh=${Date.now()}`,
        { scope: base, updateViaCache: "none" }
      );
    } else if (swRegistration) {
      await swRegistration.update();
    }
  } catch (error) {
    /* update check failed */
  }

  if (swRegistration && swRegistration.waiting) {
    swRegistration.waiting.postMessage("SKIP_WAITING");
  }
}

function watchWorkerUpdates(registration) {
  let controlled = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!controlled) {
      controlled = true;
      return;
    }
    scheduleUpdateReload();
  });

  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed" && navigator.serviceWorker.controller) {
        worker.postMessage("SKIP_WAITING");
      }
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkForWorkerUpdate();
  });
  window.addEventListener("pageshow", () => {
    checkForWorkerUpdate();
  });
  window.setInterval(() => {
    checkForWorkerUpdate();
  }, UPDATE_CHECK_MS);
}

async function registerWorker() {
  if (!("serviceWorker" in navigator)) return;
  const base = appBaseUrl();
  try {
    swRegistration = await navigator.serviceWorker.register(
      `${base}sw.js?v=${encodeURIComponent(APP_VERSION)}`,
      { scope: base, updateViaCache: "none" }
    );
    watchWorkerUpdates(swRegistration);
    await checkForWorkerUpdate();
  } catch (error) {
    console.warn("Service worker registration failed", error);
  }
}

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

function isSettingsOpen() {
  return !els.settings.hidden;
}

function isCocktailsOpen() {
  const panel = document.getElementById("cocktails");
  return Boolean(panel && !panel.hidden);
}

function cocktailHashOpen() {
  return location.hash === "#cocktails";
}

function setCocktailHash(open) {
  const base = location.pathname + location.search;
  const next = open ? `${base}#cocktails` : base;
  try {
    if (open && location.hash !== "#cocktails") history.replaceState(null, "", next);
    if (!open && location.hash === "#cocktails") history.replaceState(null, "", next);
  } catch (error) {
    if (open) location.hash = "cocktails";
    else if (location.hash === "#cocktails") location.hash = "";
  }
}

function showCocktailToast(text) {
  const toast = document.getElementById("cocktail-toast");
  if (!toast) return;
  toast.textContent = text;
  toast.hidden = false;
  if (cocktailToastTimer) window.clearTimeout(cocktailToastTimer);
  cocktailToastTimer = window.setTimeout(() => {
    toast.hidden = true;
    cocktailToastTimer = 0;
  }, 3600);
}

function finaleBlocksCocktails(state) {
  if (!state) return false;
  return state.mode === "finale";
}

function paintCocktailDots() {
  const dots = document.getElementById("cocktail-dots");
  if (!dots) return;
  if (!dots.childNodes.length) {
    COCKTAILS.forEach((item, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cocktail-dot";
      btn.setAttribute("aria-label", item.name);
      btn.addEventListener("click", () => {
        showCocktail(index, index > cocktailIndex ? 1 : -1);
      });
      dots.appendChild(btn);
    });
  }
  Array.prototype.forEach.call(dots.children, (btn, index) => {
    const on = index === cocktailIndex;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-current", on ? "true" : "false");
  });
}

function paintCocktailCard() {
  const card = document.getElementById("cocktail-card");
  if (!card) return;
  card.innerHTML = renderCocktailCard(COCKTAILS[cocktailIndex]);
  paintCocktailDots();
}

function showCocktail(index, direction) {
  const count = COCKTAILS.length;
  const next = ((index % count) + count) % count;
  const card = document.getElementById("cocktail-card");
  if (!card) return;
  if (cocktailFlipTimer) {
    window.clearTimeout(cocktailFlipTimer);
    cocktailFlipTimer = 0;
    card.classList.remove("flip-left", "flip-right");
  }
  if (!direction || reduced() || next === cocktailIndex) {
    cocktailIndex = next;
    paintCocktailCard();
    return;
  }
  const klass = direction > 0 ? "flip-right" : "flip-left";
  card.classList.remove("flip-left", "flip-right");
  void card.offsetWidth;
  card.classList.add(klass);
  cocktailFlipTimer = window.setTimeout(() => {
    cocktailIndex = next;
    paintCocktailCard();
    cocktailFlipTimer = window.setTimeout(() => {
      card.classList.remove("flip-left", "flip-right");
      cocktailFlipTimer = 0;
    }, 220);
  }, 180);
}

function openCocktails(fromHash) {
  if (finaleBlocksCocktails(latestState)) {
    showCocktailToast("Final countdown — recipes wait until after midnight");
    if (cocktailHashOpen()) setCocktailHash(false);
    return;
  }
  closeSettings();
  const panel = document.getElementById("cocktails");
  if (!panel) return;
  panel.hidden = false;
  document.body.classList.add("cocktails-open");
  paintCocktailCard();
  setCocktailHash(true);
  const close = document.getElementById("btn-close-cocktails");
  if (close) {
    close.focus();
    scrollFocusedIntoView(close);
  }
  revealControls();
}

function closeCocktails(fromHash) {
  const panel = document.getElementById("cocktails");
  if (!panel || panel.hidden) {
    if (!fromHash) setCocktailHash(false);
    return;
  }
  panel.hidden = true;
  document.body.classList.remove("cocktails-open");
  if (!fromHash) setCocktailHash(false);
  const opener = document.getElementById("btn-cocktails");
  if (opener) opener.focus();
}

function maybeReturnFromCocktails(state) {
  if (!cocktailHashReady) {
    cocktailHashReady = true;
    if (cocktailHashOpen()) openCocktails(true);
  }
  if (!isCocktailsOpen()) return;
  if (!state) return;
  if (state.mode !== "finale" && !(state.preview && state.mode === "celebration")) return;
  closeCocktails();
  showCocktailToast("Final countdown — back to the clock");
}

function bindCocktails() {
  const openBtn = document.getElementById("btn-cocktails");
  const closeBtn = document.getElementById("btn-close-cocktails");
  const prevBtn = document.getElementById("btn-cocktail-prev");
  const nextBtn = document.getElementById("btn-cocktail-next");
  const stage = document.getElementById("cocktail-stage");
  if (openBtn) {
    openBtn.addEventListener("click", () => {
      if (isCocktailsOpen()) closeCocktails();
      else openCocktails();
    });
  }
  if (closeBtn) closeBtn.addEventListener("click", () => closeCocktails());
  if (prevBtn) prevBtn.addEventListener("click", () => showCocktail(cocktailIndex - 1, -1));
  if (nextBtn) nextBtn.addEventListener("click", () => showCocktail(cocktailIndex + 1, 1));
  if (stage) {
    stage.addEventListener(
      "touchstart",
      (event) => {
        const touch = event.changedTouches && event.changedTouches[0];
        if (!touch) return;
        cocktailTouchX = touch.clientX;
        cocktailTouchY = touch.clientY;
      },
      false
    );
    stage.addEventListener(
      "touchend",
      (event) => {
        const touch = event.changedTouches && event.changedTouches[0];
        if (!touch) return;
        const dx = touch.clientX - cocktailTouchX;
        const dy = touch.clientY - cocktailTouchY;
        if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy)) return;
        if (dx < 0) showCocktail(cocktailIndex + 1, 1);
        else showCocktail(cocktailIndex - 1, -1);
      },
      false
    );
  }
  window.addEventListener("hashchange", () => {
    if (cocktailHashOpen()) openCocktails(true);
    else if (isCocktailsOpen()) closeCocktails(true);
  });
  paintCocktailDots();
}

function focusableIn(root) {
  return Array.prototype.filter.call(root.querySelectorAll(FOCUSABLE), (el) => {
    if (el.closest("[hidden]")) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

function scrollFocusedIntoView(el) {
  if (!el) return;
  try {
    if (typeof el.scrollIntoView === "function") el.scrollIntoView(false);
  } catch (error) {
    /* old WebView */
  }
  const card = document.getElementById("settings-card");
  if (!card || !card.contains(el)) return;
  const er = el.getBoundingClientRect();
  const cr = card.getBoundingClientRect();
  if (er.top < cr.top + 8) card.scrollTop -= cr.top + 8 - er.top;
  else if (er.bottom > cr.bottom - 8) card.scrollTop += er.bottom - (cr.bottom - 8);
}

function fitSettingsPanel() {
  const card = document.getElementById("settings-card");
  if (!card || els.settings.hidden) return;
  let height = window.innerHeight - 40;
  if (height < 160) height = 160;
  card.style.top = "20px";
  card.style.bottom = "auto";
  card.style.maxHeight = height + "px";
  card.style.height = height + "px";
  card.scrollTop = 0;
}

function openSettings() {
  closeCocktails();
  els.settings.hidden = false;
  fitSettingsPanel();
  const close = document.getElementById("btn-close-settings");
  close.focus();
  scrollFocusedIntoView(close);
}

function closeSettings() {
  if (els.settings.hidden) return;
  els.settings.hidden = true;
  const opener = document.getElementById("btn-settings");
  if (opener) opener.focus();
}

function moveFocusSpatial(direction) {
  const root = isCocktailsOpen()
    ? document.getElementById("cocktails")
    : isSettingsOpen()
      ? els.settings
      : document.getElementById("app");
  const items = focusableIn(root);
  if (!items.length) return;
  const active = document.activeElement;
  const current = items.indexOf(active) >= 0 ? active : items[0];
  if (items.indexOf(active) < 0) {
    current.focus();
    scrollFocusedIntoView(current);
    return;
  }
  const from = current.getBoundingClientRect();
  const fromX = from.left + from.width / 2;
  const fromY = from.top + from.height / 2;
  let best = null;
  let bestScore = Infinity;
  items.forEach((el) => {
    if (el === current) return;
    const box = el.getBoundingClientRect();
    const dx = box.left + box.width / 2 - fromX;
    const dy = box.top + box.height / 2 - fromY;
    if (direction === "left" && dx >= -4) return;
    if (direction === "right" && dx <= 4) return;
    if (direction === "up" && dy >= -4) return;
    if (direction === "down" && dy <= 4) return;
    const primary = direction === "left" || direction === "right" ? Math.abs(dx) : Math.abs(dy);
    const secondary = direction === "left" || direction === "right" ? Math.abs(dy) : Math.abs(dx);
    const score = primary + secondary * 2;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  });
  if (!best) return;
  best.focus();
  scrollFocusedIntoView(best);
}

function trapSettingsFocus(event) {
  if (!isSettingsOpen() || event.key !== "Tab") return;
  const items = focusableIn(els.settings);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
    scrollFocusedIntoView(last);
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
    scrollFocusedIntoView(first);
  } else if (!els.settings.contains(document.activeElement)) {
    event.preventDefault();
    first.focus();
  }
}

function isBackKey(event) {
  return (
    event.key === "Escape" ||
    event.key === "Esc" ||
    event.key === "GoBack" ||
    event.key === "BrowserBack" ||
    event.keyCode === 4 ||
    event.keyCode === 461
  );
}

function trapCocktailsFocus(event) {
  if (!isCocktailsOpen() || event.key !== "Tab") return;
  const panel = document.getElementById("cocktails");
  const items = focusableIn(panel);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
    scrollFocusedIntoView(last);
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
    scrollFocusedIntoView(first);
  } else if (!panel.contains(document.activeElement)) {
    event.preventDefault();
    first.focus();
  }
}

function bindRemoteKeys() {
  document.addEventListener("keydown", (event) => {
    if (isBackKey(event) && isCocktailsOpen()) {
      event.preventDefault();
      closeCocktails();
      return;
    }
    if (isBackKey(event) && isSettingsOpen()) {
      event.preventDefault();
      closeSettings();
      return;
    }
    trapSettingsFocus(event);
    trapCocktailsFocus(event);

    const active = document.activeElement;
    const tag = active && active.tagName;
    const type = active && active.type;
    const arrow = event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "ArrowLeft" || event.key === "ArrowRight";
    if (arrow) {
      if (isCocktailsOpen() && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        if (event.key === "ArrowLeft") showCocktail(cocktailIndex - 1, -1);
        else showCocktail(cocktailIndex + 1, 1);
        return;
      }
      if (type === "range" && (event.key === "ArrowLeft" || event.key === "ArrowRight")) return;
      if ((type === "text" || type === "search" || tag === "TEXTAREA") && (event.key === "ArrowLeft" || event.key === "ArrowRight")) return;
      if (tag === "SELECT" && (event.key === "ArrowUp" || event.key === "ArrowDown")) return;
      event.preventDefault();
      const direction = event.key.replace("Arrow", "").toLowerCase();
      moveFocusSpatial(direction);
      return;
    }

    if (event.key === "Enter" && active && type === "checkbox") {
      event.preventDefault();
      active.checked = !active.checked;
      active.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });

  document.addEventListener("focusin", (event) => {
    if (isCocktailsOpen()) {
      const panel = document.getElementById("cocktails");
      if (panel && !panel.contains(event.target)) {
        const close = document.getElementById("btn-close-cocktails");
        if (close) close.focus();
      }
      return;
    }
    if (!isSettingsOpen()) return;
    if (!els.settings.contains(event.target)) {
      const close = document.getElementById("btn-close-settings");
      close.focus();
      return;
    }
    scrollFocusedIntoView(event.target);
  });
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

function safeBootStep(label, fn) {
  try {
    return fn();
  } catch (error) {
    console.warn(label, error);
    return undefined;
  }
}

async function boot() {
  safeBootStep("strip update param", stripUpdateParam);
  safeBootStep("query overrides", applyQueryOverrides);
  safeBootStep("audio setup", () => {
    audio.setVolume(settings.volume);
    audio.setVoice(settings.voice);
    audio.setEnabled(false);
  });
  safeBootStep("version label", showAppVersion);
  safeBootStep("settings form", fillSettingsForm);
  safeBootStep("sound button", syncSoundButton);
  safeBootStep("settings bindings", bindSettings);
  safeBootStep("install bindings", bindInstall);
  safeBootStep("network bindings", bindNetwork);
  safeBootStep("theme mount", () => {
    setTheme(themeById(settings.theme).id);
    const themeName = document.getElementById("theme-name");
    if (themeName) themeName.textContent = themeById(settings.theme).name;
  });
  try {
    await applyWakeLock();
  } catch (error) {
    console.warn("Wake lock failed", error);
  }
  safeBootStep("wake lock visibility", () => {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") applyWakeLock();
    });
  });
  safeBootStep("audio unlock gesture", () => {
    document.addEventListener(
      "pointerdown",
      () => {
        try {
          audio.unlock();
        } catch (error) {
          console.warn("Audio unlock failed", error);
        }
      },
      { once: true }
    );
  });
  safeBootStep("settings resize", () => {
    window.addEventListener("resize", fitSettingsPanel);
  });
  safeBootStep("clock fit", () => {
    bindControlReveal();
    fitStage(true);
  });
  safeBootStep("service worker", () => {
    registerWorker();
  });
  raf = requestAnimationFrame(frame);
}

window.addEventListener("error", () => {
  if (!window.NYE_APP_READY && typeof window.NYE_SHOW_FALLBACK === "function") {
    window.NYE_SHOW_FALLBACK();
  }
});

boot().catch((error) => {
  console.warn("Boot failed", error);
  if (typeof window.NYE_SHOW_FALLBACK === "function") window.NYE_SHOW_FALLBACK();
  raf = requestAnimationFrame(frame);
});
