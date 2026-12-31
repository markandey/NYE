import {
  detectTimeZone,
  finaleDigit,
  formatLocalTime,
  getCountdownState,
  getPreviewState,
  normalizeFinaleMs,
  previewLeadMs,
} from "./countdown.js?v=2026.12.31.7";
import { loadSettings, prefersReducedMotion, saveSettings } from "./settings.js?v=2026.12.31.7";
import { SoundEngine } from "./audio.js?v=2026.12.31.7";
import { CelebrationFX } from "./celebration.js?v=2026.12.31.7";
import { THEMES, createTheme, themeById } from "./themes.js?v=2026.12.31.7";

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
    celebrationMs: settings.celebrationMs,
    finaleMs: settings.finaleMs,
  });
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
  latestState = state;
  renderChrome(state, now);
  renderStage(state, now);
  onSecondBoundary(state);
  maybeApplyPendingUpdate();

  if (settings.theme === "analog" && !els.clock.hidden) {
    theme.update({
      parts: state.parts,
      showSeconds: settings.showSeconds,
      reducedMotion: reduced(),
      now,
    });
  }
}

function showAppVersion() {
  const label = APP_BUILD === APP_VERSION ? APP_VERSION : `${APP_VERSION} (${APP_BUILD})`;
  const el = document.getElementById("app-version");
  if (el) el.textContent = label;
  const build = document.getElementById("build-id");
  if (build) build.textContent = "v" + APP_VERSION;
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
  document.getElementById("set-celeb").value = String(settings.celebrationMs);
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
    settings.celebrationMs = Number(document.getElementById("set-celeb").value);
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
  });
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
  } catch {
    /* offline: keep the installed worker */
  }

  let remoteVersion = null;
  try {
    remoteVersion = await readRemoteVersion();
  } catch {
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
  } catch {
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
  const root = isSettingsOpen() ? els.settings : document.getElementById("app");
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

function bindRemoteKeys() {
  document.addEventListener("keydown", (event) => {
    if (isBackKey(event) && isSettingsOpen()) {
      event.preventDefault();
      closeSettings();
      return;
    }
    trapSettingsFocus(event);

    const active = document.activeElement;
    const tag = active && active.tagName;
    const type = active && active.type;
    const arrow = event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "ArrowLeft" || event.key === "ArrowRight";
    if (arrow) {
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

async function boot() {
  stripUpdateParam();
  applyQueryOverrides();
  audio.setVolume(settings.volume);
  audio.setVoice(settings.voice);
  audio.setEnabled(false);
  showAppVersion();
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
  window.addEventListener("resize", fitSettingsPanel);
  registerWorker();
  raf = requestAnimationFrame(frame);
}

boot();
