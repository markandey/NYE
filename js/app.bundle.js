(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = (value) => {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      };
      var rejected = (value) => {
        try {
          step(generator.throw(value));
        } catch (e) {
          reject(e);
        }
      };
      var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };

  // js/countdown.js
  var CELEBRATION_FULL_MS = 60 * 60 * 1e3;
  var DEFAULT_FINALE_MS = 30 * 1e3;
  var FINALE_CHOICES_MS = [10 * 1e3, 30 * 1e3, 60 * 1e3];
  var PREVIEW_LEAD_PAD_MS = 5 * 1e3;
  function normalizeFinaleMs(value) {
    const ms = Number(value);
    return FINALE_CHOICES_MS.includes(ms) ? ms : DEFAULT_FINALE_MS;
  }
  function previewLeadMs(finaleMs = DEFAULT_FINALE_MS) {
    return normalizeFinaleMs(finaleMs) + PREVIEW_LEAD_PAD_MS;
  }
  function startOfLocalYear(year) {
    return new Date(year, 0, 1, 0, 0, 0, 0);
  }
  function startOfLocalFebruary(year) {
    return new Date(year, 1, 1, 0, 0, 0, 0);
  }
  function celebrationIsGentle(nowInput) {
    const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
    if (now.getMonth() !== 0) return false;
    return now.getTime() - startOfLocalYear(now.getFullYear()).getTime() >= CELEBRATION_FULL_MS;
  }
  function splitRemaining(ms) {
    const totalSeconds = Math.max(0, Math.floor(Number(ms) / 1e3));
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor(totalSeconds % 86400 / 3600);
    const minutes = Math.floor(totalSeconds % 3600 / 60);
    const seconds = totalSeconds % 60;
    return { days, hours, minutes, seconds, totalSeconds };
  }
  function pad(value, width = 2) {
    return String(Math.max(0, Math.floor(value))).padStart(width, "0");
  }
  function detectTimeZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "Local time";
    } catch (error) {
      return "Local time";
    }
  }
  function formatLocalTime(date, hour12) {
    return new Intl.DateTimeFormat(void 0, {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: Boolean(hour12)
    }).format(date);
  }
  function finaleDigit(remainingMs) {
    if (remainingMs <= 0) return 0;
    return Math.max(1, Math.ceil(remainingMs / 1e3));
  }
  function getCountdownState(nowInput, options = {}) {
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
        gentle: celebrationIsGentle(now)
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
      gentle: false
    };
  }
  function getPreviewState(elapsedMs, options = {}) {
    const finaleMs = normalizeFinaleMs(options.finaleMs != null ? options.finaleMs : DEFAULT_FINALE_MS);
    const leadMs = options.leadMs != null ? options.leadMs : previewLeadMs(finaleMs);
    const celebrationMs = options.celebrationMs != null ? options.celebrationMs : 12e3;
    const targetYear = options.targetYear != null ? options.targetYear : (/* @__PURE__ */ new Date()).getFullYear() + 1;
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
        finale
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
        finale: false
      };
    }
    return null;
  }

  // js/settings.js
  var STORAGE_KEY = "nye-countdown-settings-v1";
  var DEFAULT_SETTINGS = {
    theme: "flip",
    sound: false,
    volume: 0.7,
    voice: true,
    hour12: false,
    showSeconds: true,
    title: "New Year Countdown",
    message: "",
    finaleMs: 30 * 1e3,
    wakeLock: false,
    motion: "system",
    flicker: true
  };
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return __spreadValues({}, DEFAULT_SETTINGS);
      const parsed = JSON.parse(raw);
      const merged = __spreadValues(__spreadValues({}, DEFAULT_SETTINGS), parsed);
      merged.finaleMs = normalizeFinaleMs(merged.finaleMs);
      return merged;
    } catch (error) {
      return __spreadValues({}, DEFAULT_SETTINGS);
    }
  }
  function saveSettings(settings2) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings2));
  }
  function prefersReducedMotion(settings2) {
    if (settings2.motion === "reduce") return true;
    if (settings2.motion === "full") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  // js/audio.js
  var SoundEngine = class {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.enabled = false;
      this.volume = 0.7;
      this.voice = true;
      this.unlocked = false;
    }
    unlock() {
      return __async(this, null, function* () {
        if (!this.ctx) {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          this.ctx = new Ctx();
          this.master = this.ctx.createGain();
          this.master.gain.value = this.enabled ? this.volume : 0;
          this.master.connect(this.ctx.destination);
        }
        if (this.ctx.state === "suspended") {
          try {
            yield this.ctx.resume();
          } catch (error) {
          }
        }
        this.unlocked = this.ctx.state === "running";
      });
    }
    setEnabled(on) {
      this.enabled = Boolean(on);
      if (this.master) this.master.gain.value = this.enabled ? this.volume : 0;
    }
    setVolume(value) {
      this.volume = Math.min(1, Math.max(0, Number(value) || 0));
      if (this.master && this.enabled) this.master.gain.value = this.volume;
    }
    setVoice(on) {
      this.voice = Boolean(on);
    }
    ready() {
      return this.enabled && this.unlocked && this.ctx && this.master;
    }
    tone({ freq = 880, dur = 0.12, type = "sine", gain = 0.18, slide = 0 }) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
      g.gain.setValueAtTime(1e-4, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
      g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
    noise({ dur = 0.05, gain = 0.12, hp = 800 }) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = hp;
      const g = this.ctx.createGain();
      g.gain.value = gain;
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(t);
    }
    flip() {
      this.noise({ dur: 0.035, gain: 0.2, hp: 900 });
      this.tone({ freq: 140, dur: 0.07, type: "triangle", gain: 0.12, slide: -70 });
      this.tone({ freq: 920, dur: 0.03, type: "square", gain: 0.035 });
    }
    tick() {
      this.tone({ freq: 880, dur: 0.045, type: "triangle", gain: 0.045 });
      this.noise({ dur: 0.02, gain: 0.04, hp: 1800 });
    }
    fireworkWhistle() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(1400, t + 0.55);
      g.gain.setValueAtTime(1e-4, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.08);
      g.gain.exponentialRampToValueAtTime(1e-4, t + 0.6);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.62);
    }
    fireworkBoom() {
      if (!this.ready()) return;
      this.noise({ dur: 0.28, gain: 0.22, hp: 80 });
      this.tone({ freq: 90, dur: 0.32, type: "sine", gain: 0.2, slide: -50 });
      this.tone({ freq: 180, dur: 0.18, type: "triangle", gain: 0.08, slide: -80 });
    }
    fireworkCrackle() {
      if (!this.ready()) return;
      for (let i = 0; i < 7; i += 1) {
        setTimeout(() => this.noise({ dur: 0.04, gain: 0.07, hp: 1400 + Math.random() * 1800 }), 80 + i * 55);
      }
    }
    beep(finalBeat = false) {
      this.tone({
        freq: finalBeat ? 1320 : 880,
        dur: finalBeat ? 0.28 : 0.14,
        type: "sine",
        gain: finalBeat ? 0.22 : 0.16
      });
    }
    neonBuzz() {
      this.tone({ freq: 90, dur: 0.08, type: "sawtooth", gain: 0.03 });
    }
    celebrate() {
      if (!this.ready()) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        setTimeout(() => this.tone({ freq, dur: 0.35, type: "triangle", gain: 0.14 }), i * 140);
      });
      this.noise({ dur: 0.4, gain: 0.08, hp: 400 });
    }
    speak(text) {
      if (!this.enabled || !this.voice || !window.speechSynthesis) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(String(text));
        utter.rate = 1;
        utter.pitch = 1;
        utter.volume = this.volume;
        window.speechSynthesis.speak(utter);
      } catch (error) {
      }
    }
  };

  // js/celebration.js
  var SHELLS = ["peony", "willow", "crossette", "glitter"];
  var CelebrationFX = class {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.particles = [];
      this.rockets = [];
      this.running = false;
      this.raf = 0;
      this.reduced = false;
      this.gentle = false;
      this.lastLaunch = 0;
      this.audio = null;
      this.resize = this.resize.bind(this);
      this.frame = this.frame.bind(this);
    }
    start({ reduced: reduced2 = false, audio: audio2 = null, gentle = false } = {}) {
      this.reduced = reduced2;
      this.gentle = Boolean(gentle);
      this.audio = audio2;
      this.running = true;
      this.particles = [];
      this.rockets = [];
      this.resize();
      window.addEventListener("resize", this.resize);
      this.lastLaunch = 0;
      if (this.reduced) {
        this.burst(this.w * 0.5, this.h * 0.28, 38, "peony");
      } else {
        this.launch();
        this.launch();
      }
      if (!this.raf) this.raf = requestAnimationFrame(this.frame);
    }
    setGentle(gentle) {
      this.gentle = Boolean(gentle);
    }
    stop() {
      this.running = false;
      window.removeEventListener("resize", this.resize);
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.particles = [];
      this.rockets = [];
      if (this.ctx) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.canvas.style.width = "".concat(w, "px");
      this.canvas.style.height = "".concat(h, "px");
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.w = w;
      this.h = h;
    }
    launch() {
      const x = this.w * (0.12 + Math.random() * 0.76);
      const hue = Math.random() * 360;
      const shell = SHELLS[Math.floor(Math.random() * SHELLS.length)];
      this.rockets.push({
        x,
        y: this.h + 10,
        vx: (Math.random() - 0.5) * 1.1,
        vy: -(7.2 + Math.random() * 3.4),
        hue,
        shell,
        trail: []
      });
      if (this.audio) this.audio.fireworkWhistle();
    }
    burst(x, y, hue, shell = "peony") {
      if (this.audio) this.audio.fireworkBoom();
      if (shell === "willow") this.willow(x, y, hue);
      else if (shell === "crossette") this.crossette(x, y, hue);
      else if (shell === "glitter") this.glitter(x, y, hue);
      else this.peony(x, y, hue);
      if ((shell === "glitter" || shell === "willow") && this.audio) this.audio.fireworkCrackle();
    }
    peony(x, y, hue) {
      const count = this.reduced ? 22 : 78;
      for (let i = 0; i < count; i += 1) {
        const angle = Math.PI * 2 * i / count + Math.random() * 0.15;
        const speed = 1.6 + Math.random() * 3.4;
        this.particles.push(this.spark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, hue, {
          gravity: 0.028,
          decay: 0.01 + Math.random() * 8e-3,
          size: 1.6 + Math.random() * 1.8,
          trail: 5
        }));
      }
    }
    willow(x, y, hue) {
      const count = this.reduced ? 16 : 48;
      for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
        const speed = 1.4 + Math.random() * 2.6;
        this.particles.push(this.spark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, hue + 18, {
          gravity: 0.045,
          decay: 6e-3,
          size: 1.4 + Math.random() * 1.2,
          trail: 14,
          drag: 0.988
        }));
      }
    }
    crossette(x, y, hue) {
      const count = this.reduced ? 8 : 14;
      for (let i = 0; i < count; i += 1) {
        const angle = Math.PI * 2 * i / count;
        const speed = 2.2 + Math.random() * 1.4;
        const p = this.spark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, hue, {
          gravity: 0.02,
          decay: 0.012,
          size: 2.2,
          trail: 4
        });
        p.split = 0.42 + Math.random() * 0.12;
        p.hue2 = (hue + 40 + Math.random() * 50) % 360;
        this.particles.push(p);
      }
    }
    glitter(x, y, hue) {
      const count = this.reduced ? 18 : 64;
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.6 + Math.random() * 3.6;
        this.particles.push(this.spark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, hue + Math.random() * 40, {
          gravity: 0.018,
          decay: 8e-3 + Math.random() * 0.01,
          size: 1.1 + Math.random() * 1.4,
          trail: 3,
          glitter: true
        }));
      }
    }
    spark(x, y, vx, vy, hue, opts) {
      return {
        x,
        y,
        vx,
        vy,
        hue,
        life: 1,
        gravity: opts.gravity,
        decay: opts.decay,
        size: opts.size,
        trailMax: opts.trail,
        trail: [],
        drag: opts.drag || 0.992,
        glitter: Boolean(opts.glitter),
        split: 0,
        hue2: hue
      };
    }
    splitCrossette(p) {
      for (let i = 0; i < 4; i += 1) {
        const angle = Math.PI * 2 * i / 4 + Math.random() * 0.4;
        const speed = 1.3 + Math.random() * 1.2;
        this.particles.push(this.spark(p.x, p.y, Math.cos(angle) * speed, Math.sin(angle) * speed, p.hue2, {
          gravity: 0.03,
          decay: 0.02,
          size: 1.5,
          trail: 3
        }));
      }
    }
    frame(now) {
      if (!this.running) return;
      this.raf = requestAnimationFrame(this.frame);
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      const gap = this.reduced ? 1100 : this.gentle ? 2600 : 520;
      if (now - this.lastLaunch > gap) {
        this.lastLaunch = now;
        if (this.reduced) {
          this.burst(this.w * (0.28 + Math.random() * 0.44), this.h * (0.22 + Math.random() * 0.18), Math.random() * 360, "peony");
        } else {
          this.launch();
          if (!this.gentle && Math.random() > 0.4) this.launch();
        }
      }
      for (let i = this.rockets.length - 1; i >= 0; i -= 1) {
        const r = this.rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 10) r.trail.shift();
        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.055;
        this.drawTrail(r.trail, r.hue, 0.85);
        ctx.fillStyle = "hsla(".concat(r.hue, ", 90%, 78%, 0.95)");
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.1, 0, Math.PI * 2);
        ctx.fill();
        if (r.vy >= -1.4 || r.y < this.h * 0.16) {
          this.burst(r.x, r.y, r.hue, r.shell);
          this.rockets.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > p.trailMax) p.trail.shift();
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= p.drag;
        p.life -= p.decay;
        if (p.split && p.life <= p.split) {
          p.split = 0;
          this.splitCrossette(p);
          p.life = 0;
        }
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        this.drawTrail(p.trail, p.hue, p.life * 0.7);
        const flicker = p.glitter ? 0.45 + Math.random() * 0.55 : 1;
        ctx.globalAlpha = Math.max(0, p.life) * flicker;
        ctx.fillStyle = "hsl(".concat(p.hue, ", 95%, ").concat(p.glitter ? 78 : 64, "%)");
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    drawTrail(trail, hue, alpha) {
      if (trail.length < 2) return;
      const ctx = this.ctx;
      ctx.strokeStyle = "hsla(".concat(hue, ", 90%, 70%, ").concat(Math.max(0, alpha), ")");
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(trail[0].x, trail[0].y);
      for (let i = 1; i < trail.length; i += 1) ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
    }
  };

  // js/themes.js
  var THEMES = [
    { id: "flip", name: "Split-flap", blurb: "Airport board with mechanical flips" },
    { id: "nixie", name: "Nixie tube", blurb: "Warm cathode glow in glass" },
    { id: "neon", name: "Neon tube", blurb: "Bright signage with optional flicker" },
    { id: "led", name: "7-segment LED", blurb: "Classic red instrument digits" },
    { id: "vfd", name: "VFD", blurb: "Cyan vacuum-fluorescent display" },
    { id: "lcd", name: "Retro LCD", blurb: "Olive glass calculator panel" },
    { id: "minimal", name: "Minimal", blurb: "Quiet type, lots of space" },
    { id: "analog", name: "Analog", blurb: "Live clock face plus countdown" },
    { id: "gold", name: "Gold champagne", blurb: "Luxury foil numerals" },
    { id: "matrix", name: "Matrix", blurb: "Green code rain and digits" }
  ];
  var SEGMENTS = {
    0: "abcdef",
    1: "bc",
    2: "abged",
    3: "abgcd",
    4: "fgbc",
    5: "afgcd",
    6: "afgedc",
    7: "abc",
    8: "abcdefg",
    9: "abcdfg"
  };
  function groupsFromParts(parts, showSeconds) {
    const groups = [];
    if (parts.days > 0) {
      const dayWidth = parts.days > 99 ? 3 : 2;
      groups.push({ key: "days", label: "Days", value: pad(parts.days, dayWidth) });
    }
    groups.push({ key: "hours", label: "Hours", value: pad(parts.hours) });
    groups.push({ key: "minutes", label: "Minutes", value: pad(parts.minutes) });
    if (showSeconds) groups.push({ key: "seconds", label: "Seconds", value: pad(parts.seconds) });
    return groups;
  }
  function boardSignature(groups) {
    return groups.map((g) => g.value.length + g.key).join("|");
  }
  function joinUnits(groups, renderUnit) {
    return groups.map((g, index) => {
      const sep = index === 0 ? "" : '<div class="sep" aria-hidden="true"><i></i><i></i></div>';
      return sep + renderUnit(g);
    }).join("");
  }
  function markDays(board, groups) {
    const hideDays = !groups.some((g) => g.key === "days");
    board.classList.toggle("no-days", hideDays);
  }
  function sevenSegSvg(digit) {
    const on = SEGMENTS[digit] || "";
    const seg = (id, d) => '<path class="seg '.concat(on.includes(id) ? "on" : "", '" data-seg="').concat(id, '" d="').concat(d, '"/>');
    return '<svg class="seven" viewBox="0 0 64 110" aria-hidden="true">\n    '.concat(seg("a", "M14 8 H50 L46 16 H18 Z"), "\n    ").concat(seg("b", "M52 18 V50 L46 46 V22 Z"), "\n    ").concat(seg("c", "M52 60 V92 L46 88 V64 Z"), "\n    ").concat(seg("d", "M14 102 H50 L46 94 H18 Z"), "\n    ").concat(seg("e", "M12 60 V92 L18 88 V64 Z"), "\n    ").concat(seg("f", "M12 18 V50 L18 46 V22 Z"), "\n    ").concat(seg("g", "M16 52 H48 L44 58 H20 Z"), "\n  </svg>");
  }
  var FlipDigit = class {
    constructor() {
      this.el = document.createElement("div");
      this.el.className = "flip-digit";
      this.el.innerHTML = '\n      <div class="flip-half top"><span>0</span></div>\n      <div class="flip-half bottom"><span>0</span></div>\n      <div class="flip-leaf top"><span>0</span></div>\n      <div class="flip-leaf bottom"><span>0</span></div>';
      this.value = "0";
      this.busy = false;
      this.top = this.el.querySelector(".flip-half.top span");
      this.bottom = this.el.querySelector(".flip-half.bottom span");
      this.leafTop = this.el.querySelector(".flip-leaf.top span");
      this.leafBottom = this.el.querySelector(".flip-leaf.bottom span");
    }
    set(next, { animate, onFlip }) {
      next = String(next);
      if (next === this.value) return;
      if (!animate || this.busy) {
        this.value = next;
        this.top.textContent = next;
        this.bottom.textContent = next;
        this.leafTop.textContent = next;
        this.leafBottom.textContent = next;
        this.el.classList.remove("flipping");
        return;
      }
      const prev = this.value;
      this.busy = true;
      this.top.textContent = next;
      this.leafTop.textContent = prev;
      this.bottom.textContent = prev;
      this.leafBottom.textContent = next;
      this.el.classList.remove("flipping");
      void this.el.offsetWidth;
      this.el.classList.add("flipping");
      if (onFlip) onFlip();
      window.setTimeout(() => {
        this.value = next;
        this.bottom.textContent = next;
        this.el.classList.remove("flipping");
        this.busy = false;
      }, 620);
    }
  };
  var TextTheme = class {
    constructor(kind) {
      this.kind = kind;
    }
    mount(root) {
      this.root = root;
      root.innerHTML = '<div class="clock-board text-board '.concat(this.kind, '-board"></div>');
      this.board = root.querySelector(".clock-board");
      this.signature = "";
    }
    update(view) {
      const groups = groupsFromParts(view.parts, view.showSeconds);
      const signature = boardSignature(groups);
      if (signature !== this.signature) {
        this.signature = signature;
        markDays(this.board, groups);
        this.board.innerHTML = joinUnits(
          groups,
          (g) => '<div class="unit" data-unit="'.concat(g.key, '">\n            <div class="digits">').concat([...g.value].map(() => '<span class="glyph">0</span>').join(""), '</div>\n            <div class="label">').concat(g.label, "</div>\n          </div>")
        );
      }
      groups.forEach((g) => {
        const unit = this.board.querySelector('[data-unit="'.concat(g.key, '"]'));
        [...unit.querySelectorAll(".glyph")].forEach((node, i) => {
          const ch = g.value[i];
          if (node.textContent !== ch) {
            node.textContent = ch;
            node.classList.remove("tick");
            void node.offsetWidth;
            node.classList.add("tick");
          }
        });
      });
    }
    unmount() {
      this.root.innerHTML = "";
    }
  };
  var NixieTheme = class {
    mount(root) {
      this.root = root;
      root.innerHTML = '<div class="clock-board nixie-board"></div>';
      this.board = root.querySelector(".clock-board");
      this.signature = "";
    }
    update(view) {
      const groups = groupsFromParts(view.parts, view.showSeconds);
      const signature = boardSignature(groups);
      if (signature !== this.signature) {
        this.signature = signature;
        markDays(this.board, groups);
        this.board.innerHTML = joinUnits(
          groups,
          (g) => '<div class="unit" data-unit="'.concat(g.key, '">\n            <div class="tubes">').concat([...g.value].map(
            () => '<div class="nixie-tube">\n                  <span class="nixie-ghost">8</span>\n                  <span class="nixie-digit">0</span>\n                  <span class="nixie-mesh"></span>\n                  <span class="nixie-glass"></span>\n                </div>'
          ).join(""), '</div>\n            <div class="label">').concat(g.label, "</div>\n          </div>")
        );
      }
      groups.forEach((g) => {
        const unit = this.board.querySelector('[data-unit="'.concat(g.key, '"]'));
        [...unit.querySelectorAll(".nixie-digit")].forEach((node, i) => {
          node.textContent = g.value[i];
        });
      });
    }
    unmount() {
      this.root.innerHTML = "";
    }
  };
  var SegmentTheme = class {
    constructor(kind) {
      this.kind = kind;
    }
    mount(root) {
      this.root = root;
      root.innerHTML = '<div class="clock-board segment-board '.concat(this.kind, '-board"></div>');
      this.board = root.querySelector(".clock-board");
      this.signature = "";
    }
    update(view) {
      const groups = groupsFromParts(view.parts, view.showSeconds);
      const signature = boardSignature(groups);
      if (signature !== this.signature) {
        this.signature = signature;
        markDays(this.board, groups);
        this.board.innerHTML = joinUnits(
          groups,
          (g) => '<div class="unit" data-unit="'.concat(g.key, '">\n            <div class="digits">').concat([...g.value].map(() => sevenSegSvg("0")).join(""), '</div>\n            <div class="label">').concat(g.label, "</div>\n          </div>")
        );
      }
      groups.forEach((g) => {
        const unit = this.board.querySelector('[data-unit="'.concat(g.key, '"]'));
        [...unit.querySelectorAll(".seven")].forEach((svg, i) => {
          const on = SEGMENTS[g.value[i]] || "";
          svg.querySelectorAll(".seg").forEach((path) => {
            path.classList.toggle("on", on.includes(path.dataset.seg));
          });
        });
      });
    }
    unmount() {
      this.root.innerHTML = "";
    }
  };
  var FlipTheme = class {
    mount(root, ctx) {
      this.root = root;
      this.ctx = ctx;
      root.innerHTML = '<div class="clock-board flip-board"></div>';
      this.board = root.querySelector(".clock-board");
      this.digits = /* @__PURE__ */ new Map();
      this.signature = "";
    }
    update(view) {
      const groups = groupsFromParts(view.parts, view.showSeconds);
      const signature = boardSignature(groups);
      if (signature !== this.signature) {
        this.signature = signature;
        this.digits.clear();
        markDays(this.board, groups);
        this.board.innerHTML = joinUnits(
          groups,
          (g) => '<div class="unit" data-unit="'.concat(g.key, '">\n            <div class="digits"></div>\n            <div class="label">').concat(g.label, "</div>\n          </div>")
        );
        groups.forEach((g) => {
          const holder = this.board.querySelector('[data-unit="'.concat(g.key, '"] .digits'));
          [...g.value].forEach((_, i) => {
            const digit = new FlipDigit();
            holder.appendChild(digit.el);
            this.digits.set("".concat(g.key, "-").concat(i), digit);
          });
        });
      }
      const animate = !view.reducedMotion;
      groups.forEach((g) => {
        [...g.value].forEach((ch, i) => {
          const digit = this.digits.get("".concat(g.key, "-").concat(i));
          digit.set(ch, {
            animate,
            onFlip: () => {
              if (this.ctx.audio) this.ctx.audio.flip();
            }
          });
        });
      });
    }
    unmount() {
      this.root.innerHTML = "";
    }
  };
  var AnalogTheme = class {
    mount(root) {
      this.root = root;
      root.innerHTML = '\n      <div class="analog-wrap">\n        <svg class="analog-face" viewBox="0 0 200 200" aria-hidden="true">\n          <circle class="analog-rim" cx="100" cy="100" r="94"/>\n          <circle class="analog-dial" cx="100" cy="100" r="86"/>\n          '.concat(Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 - 90) * Math.PI / 180;
        const x1 = 100 + Math.cos(a) * 74;
        const y1 = 100 + Math.sin(a) * 74;
        const x2 = 100 + Math.cos(a) * 82;
        const y2 = 100 + Math.sin(a) * 82;
        return '<line class="analog-tick" x1="'.concat(x1, '" y1="').concat(y1, '" x2="').concat(x2, '" y2="').concat(y2, '"/>');
      }).join(""), '\n          <line class="hand hour" x1="100" y1="100" x2="100" y2="52"/>\n          <line class="hand minute" x1="100" y1="100" x2="100" y2="36"/>\n          <line class="hand second" x1="100" y1="108" x2="100" y2="30"/>\n          <circle class="analog-pin" cx="100" cy="100" r="4"/>\n        </svg>\n        <div class="clock-board analog-board"></div>\n      </div>');
      this.board = root.querySelector(".analog-board");
      this.hour = root.querySelector(".hand.hour");
      this.minute = root.querySelector(".hand.minute");
      this.second = root.querySelector(".hand.second");
      this.signature = "";
      this.text = new TextTheme("analog");
      this.text.board = this.board;
      this.text.root = root;
    }
    update(view) {
      const now = view.now;
      const ms = now.getMilliseconds();
      const s = now.getSeconds() + ms / 1e3;
      const m = now.getMinutes() + s / 60;
      const h = now.getHours() % 12 + m / 60;
      this.second.style.transform = "rotate(".concat(s * 6, "deg)");
      this.minute.style.transform = "rotate(".concat(m * 6, "deg)");
      this.hour.style.transform = "rotate(".concat(h * 30, "deg)");
      const groups = groupsFromParts(view.parts, view.showSeconds);
      const signature = boardSignature(groups);
      if (signature !== this.signature) {
        this.signature = signature;
        markDays(this.board, groups);
        this.board.innerHTML = joinUnits(
          groups,
          (g) => '<div class="unit" data-unit="'.concat(g.key, '">\n            <div class="digits">').concat([...g.value].map(() => '<span class="glyph">0</span>').join(""), '</div>\n            <div class="label">').concat(g.label, "</div>\n          </div>")
        );
      }
      groups.forEach((g) => {
        const unit = this.board.querySelector('[data-unit="'.concat(g.key, '"]'));
        [...unit.querySelectorAll(".glyph")].forEach((node, i) => {
          node.textContent = g.value[i];
        });
      });
    }
    unmount() {
      this.root.innerHTML = "";
    }
  };
  var MatrixTheme = class {
    mount(root) {
      this.root = root;
      root.innerHTML = '<canvas class="matrix-rain"></canvas><div class="clock-board text-board matrix-board"></div>';
      this.canvas = root.querySelector(".matrix-rain");
      this.board = root.querySelector(".matrix-board");
      this.signature = "";
      this.running = true;
      this.cols = [];
      this.resize();
      this.loop = this.loop.bind(this);
      this.raf = requestAnimationFrame(this.loop);
      this.onResize = () => this.resize();
      window.addEventListener("resize", this.onResize);
    }
    resize() {
      const rect = (this.root.parentElement || this.root).getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      this.canvas.style.width = "".concat(rect.width, "px");
      this.canvas.style.height = "".concat(rect.height, "px");
      const ctx = this.canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.w = rect.width;
      this.h = rect.height;
      const count = Math.ceil(this.w / 16);
      this.cols = Array.from({ length: count }, () => Math.random() * this.h);
    }
    loop() {
      if (!this.running) return;
      this.raf = requestAnimationFrame(this.loop);
      const ctx = this.canvas.getContext("2d");
      ctx.fillStyle = "rgba(0, 8, 0, 0.18)";
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.fillStyle = "#6dff8a";
      ctx.font = "14px 'Share Tech Mono', monospace";
      this.cols.forEach((y, i) => {
        const ch = String.fromCharCode(12448 + Math.floor(Math.random() * 96));
        ctx.fillText(ch, i * 16, y);
        this.cols[i] = y > this.h + Math.random() * 200 ? 0 : y + 16;
      });
    }
    update(view) {
      if (view.reducedMotion) {
        this.canvas.style.opacity = "0.15";
      } else {
        this.canvas.style.opacity = "0.55";
      }
      const groups = groupsFromParts(view.parts, view.showSeconds);
      const signature = boardSignature(groups);
      if (signature !== this.signature) {
        this.signature = signature;
        markDays(this.board, groups);
        this.board.innerHTML = joinUnits(
          groups,
          (g) => '<div class="unit" data-unit="'.concat(g.key, '">\n            <div class="digits">').concat([...g.value].map(() => '<span class="glyph">0</span>').join(""), '</div>\n            <div class="label">').concat(g.label, "</div>\n          </div>")
        );
      }
      groups.forEach((g) => {
        const unit = this.board.querySelector('[data-unit="'.concat(g.key, '"]'));
        [...unit.querySelectorAll(".glyph")].forEach((node, i) => {
          node.textContent = g.value[i];
        });
      });
    }
    unmount() {
      this.running = false;
      cancelAnimationFrame(this.raf);
      window.removeEventListener("resize", this.onResize);
      this.root.innerHTML = "";
    }
  };
  var FACTORIES = {
    flip: () => new FlipTheme(),
    nixie: () => new NixieTheme(),
    neon: () => new TextTheme("neon"),
    led: () => new SegmentTheme("led"),
    vfd: () => new SegmentTheme("vfd"),
    lcd: () => new TextTheme("lcd"),
    minimal: () => new TextTheme("minimal"),
    analog: () => new AnalogTheme(),
    gold: () => new TextTheme("gold"),
    matrix: () => new MatrixTheme()
  };
  function createTheme(id) {
    const factory = FACTORIES[id] || FACTORIES.flip;
    return factory();
  }
  function themeById(id) {
    return THEMES.find((theme2) => theme2.id === id) || THEMES[0];
  }

  // js/cocktails.js
  var COCKTAILS = [
    {
      id: "mojito",
      name: "Mojito",
      spirit: "White rum",
      glass: "Highball glass",
      garnish: "Mint sprig and lime slice",
      ingredients: [
        { item: "White rum", oz: "1\xBD oz", ml: "45 ml" },
        { item: "Fresh lime juice", oz: "\xBE oz", ml: "20 ml" },
        { item: "Mint leaves", oz: "6 leaves", ml: "6 leaves" },
        { item: "White cane sugar", oz: "2 tsp", ml: "2 tsp" },
        { item: "Soda water", oz: "to top", ml: "to top" }
      ],
      steps: [
        "Gently muddle the mint with the sugar and lime juice in the glass.",
        "Fill the glass with cracked ice and pour in the rum.",
        "Top with soda water and stir lightly from the bottom.",
        "Garnish with a mint sprig and a lime slice."
      ]
    },
    {
      id: "martini",
      name: "Vodka Martini",
      spirit: "Vodka",
      glass: "Martini glass",
      garnish: "Green olive or lemon twist",
      ingredients: [
        { item: "Vodka", oz: "2 oz", ml: "60 ml" },
        { item: "Dry vermouth", oz: "\u2153 oz", ml: "10 ml" }
      ],
      steps: [
        "Fill a mixing glass with ice.",
        "Add the vodka and dry vermouth and stir until well chilled.",
        "Strain into a chilled martini glass.",
        "Garnish with a green olive or a lemon twist."
      ]
    },
    {
      id: "cosmo",
      name: "Cosmopolitan",
      spirit: "Vodka",
      glass: "Cocktail glass",
      garnish: "Flamed orange zest",
      ingredients: [
        { item: "Vodka", oz: "1\u2153 oz", ml: "40 ml" },
        { item: "Cointreau", oz: "\xBD oz", ml: "15 ml" },
        { item: "Fresh lime juice", oz: "\xBD oz", ml: "15 ml" },
        { item: "Cranberry juice", oz: "1 oz", ml: "30 ml" }
      ],
      steps: [
        "Add all ingredients to a shaker with ice.",
        "Shake hard until the shaker is frosted.",
        "Strain into a chilled cocktail glass.",
        "Garnish with a flamed orange zest."
      ]
    },
    {
      id: "daiquiri",
      name: "Daiquiri",
      spirit: "White rum",
      glass: "Cocktail glass",
      garnish: "Lime wheel",
      ingredients: [
        { item: "White rum", oz: "2 oz", ml: "60 ml" },
        { item: "Fresh lime juice", oz: "\xBE oz", ml: "20 ml" },
        { item: "Superfine sugar", oz: "2 tsp", ml: "2 tsp" }
      ],
      steps: [
        "Add the rum, lime juice, and sugar to a shaker with ice.",
        "Shake until well chilled.",
        "Strain into a chilled cocktail glass.",
        "Garnish with a lime wheel."
      ]
    }
  ];
  function glassArt(kind) {
    if (kind === "mojito") {
      return '<svg class="drink-art" viewBox="0 0 180 220" aria-hidden="true">\n      <ellipse cx="90" cy="198" rx="46" ry="8" fill="rgba(0,0,0,0.28)"/>\n      <path d="M52 42 h76 l-8 146 h-60 z" fill="rgba(255,255,255,0.08)" stroke="#e8f6d8" stroke-width="3"/>\n      <path d="M58 78 h64 l-6 104 h-52 z" fill="#d7f0b0" opacity="0.85"/>\n      <path d="M62 70 h56" stroke="#f4ffe8" stroke-width="3"/>\n      <circle cx="78" cy="108" r="7" fill="#f7fff2" opacity="0.7"/>\n      <circle cx="104" cy="128" r="5" fill="#f7fff2" opacity="0.55"/>\n      <path d="M108 36 c10 -18 28 -16 30 -2 c-12 2 -20 10 -22 22" fill="#3f9a45"/>\n      <path d="M96 48 c-8 -16 -24 -14 -26 -2 c10 2 18 10 20 20" fill="#2f7d38"/>\n      <circle cx="128" cy="58" r="12" fill="#d6ef7a" stroke="#8fbf3a" stroke-width="2"/>\n    </svg>';
    }
    if (kind === "martini") {
      return '<svg class="drink-art" viewBox="0 0 180 220" aria-hidden="true">\n      <ellipse cx="90" cy="200" rx="40" ry="7" fill="rgba(0,0,0,0.28)"/>\n      <path d="M38 48 L90 118 L142 48 Z" fill="rgba(230,240,255,0.16)" stroke="#f4efe6" stroke-width="3"/>\n      <path d="M52 58 L90 108 L128 58 Z" fill="#e7eef8" opacity="0.9"/>\n      <path d="M90 118 v62" stroke="#f4efe6" stroke-width="3"/>\n      <path d="M62 184 h56" stroke="#f4efe6" stroke-width="3"/>\n      <circle cx="104" cy="78" r="8" fill="#6f8f3a"/>\n      <path d="M104 70 v-16" stroke="#d7c48a" stroke-width="2"/>\n    </svg>';
    }
    if (kind === "cosmo") {
      return '<svg class="drink-art" viewBox="0 0 180 220" aria-hidden="true">\n      <ellipse cx="90" cy="200" rx="40" ry="7" fill="rgba(0,0,0,0.28)"/>\n      <path d="M40 52 L90 116 L140 52 Z" fill="rgba(255,180,200,0.16)" stroke="#ffd0dc" stroke-width="3"/>\n      <path d="M54 62 L90 106 L126 62 Z" fill="#e24b78" opacity="0.92"/>\n      <path d="M90 116 v64" stroke="#ffd0dc" stroke-width="3"/>\n      <path d="M62 184 h56" stroke="#ffd0dc" stroke-width="3"/>\n      <path d="M118 46 c16 2 22 16 12 26" fill="none" stroke="#f0a03a" stroke-width="4"/>\n    </svg>';
    }
    return '<svg class="drink-art" viewBox="0 0 180 220" aria-hidden="true">\n    <ellipse cx="90" cy="200" rx="40" ry="7" fill="rgba(0,0,0,0.28)"/>\n    <path d="M42 54 L90 116 L138 54 Z" fill="rgba(255,244,210,0.14)" stroke="#f3e2b0" stroke-width="3"/>\n    <path d="M56 64 L90 106 L124 64 Z" fill="#f0e2b0" opacity="0.95"/>\n    <path d="M90 116 v64" stroke="#f3e2b0" stroke-width="3"/>\n    <path d="M62 184 h56" stroke="#f3e2b0" stroke-width="3"/>\n    <circle cx="124" cy="58" r="13" fill="#e7f08a" stroke="#b7c84a" stroke-width="2"/>\n    <path d="M124 46 v24 M112 58 h24" stroke="#f7ffe0" stroke-width="1.5"/>\n  </svg>';
  }
  function renderCocktailCard(cocktail) {
    const ingredients = cocktail.ingredients.map((row) => {
      const measure = row.oz === row.ml ? row.oz : "".concat(row.oz, " \xB7 ").concat(row.ml);
      return "<li><span>".concat(row.item, "</span><strong>").concat(measure, "</strong></li>");
    }).join("");
    const steps = cocktail.steps.map((step) => "<li>".concat(step, "</li>")).join("");
    return "".concat(glassArt(cocktail.id), '\n    <div class="cocktail-copy">\n      <p class="cocktail-spirit">').concat(cocktail.spirit, '</p>\n      <h2 id="cocktail-title">').concat(cocktail.name, '</h2>\n      <p class="cocktail-glass">').concat(cocktail.glass, '</p>\n      <ul class="cocktail-ingredients">').concat(ingredients, '</ul>\n      <ol class="cocktail-steps">').concat(steps, '</ol>\n      <p class="cocktail-garnish">Garnish: ').concat(cocktail.garnish, "</p>\n    </div>");
  }

  // js/app.js
  var PREVIEW_CELEB_MS = 12e3;
  var els = {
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
    offline: document.getElementById("offline-badge")
  };
  var settings = loadSettings();
  var audio = new SoundEngine();
  var fx = new CelebrationFX(els.fx);
  var theme = null;
  var themeId = "";
  var lastSecondKey = "";
  var lastFinale = null;
  var lastMode = "";
  var previewStarted = 0;
  var deferredInstall = null;
  var wakeLock = null;
  var raf = 0;
  var pseudoFullscreen = false;
  var latestState = null;
  var pendingUpdateReload = false;
  var updateReloadStarted = false;
  var swRegistration = null;
  var cocktailIndex = 0;
  var cocktailFlipTimer = 0;
  var cocktailToastTimer = 0;
  var cocktailTouchX = 0;
  var cocktailTouchY = 0;
  var cocktailHashReady = false;
  var APP_VERSION = window.APP_VERSION || "dev";
  var APP_BUILD = window.APP_BUILD || APP_VERSION;
  var UPDATE_CHECK_MS = 15 * 60 * 1e3;
  var RELOAD_GUARD_MS = 2e4;
  var MIDNIGHT_GUARD_MS = 60 * 1e3;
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
        targetYear: (/* @__PURE__ */ new Date()).getFullYear() + ((/* @__PURE__ */ new Date()).getMonth() === 0 && (/* @__PURE__ */ new Date()).getDate() === 1 ? 0 : 1)
      });
      if (!preview) {
        previewStarted = 0;
      } else {
        return preview;
      }
    }
    return getCountdownState(/* @__PURE__ */ new Date(), {
      finaleMs: settings.finaleMs
    });
  }
  function plainLocalTime(now) {
    const hours24 = now.getHours();
    const minutes = pad(now.getMinutes());
    const seconds = pad(now.getSeconds());
    if (!settings.hour12) return "".concat(pad(hours24), ":").concat(minutes, ":").concat(seconds);
    const suffix = hours24 >= 12 ? "PM" : "AM";
    const hours12 = hours24 % 12 || 12;
    return "".concat(hours12, ":").concat(minutes, ":").concat(seconds, " ").concat(suffix);
  }
  function plainCountdownText(state) {
    if (!state) return "";
    if (state.mode === "celebration") return "Happy New Year ".concat(state.targetYear);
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
      els.kicker.textContent = "Entering ".concat(state.targetYear, " in");
    } else {
      els.kicker.hidden = false;
      els.kicker.textContent = settings.title && settings.title !== "New Year Countdown" ? settings.title : "Entering ".concat(state.targetYear, " in");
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
    const iOS = /iPad|iPhone|iPod/.test(ua) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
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
  function toggleFullscreen() {
    return __async(this, null, function* () {
      if (pseudoFullscreen) {
        setPseudoFullscreen(false);
        return;
      }
      if (fullscreenElement()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen || document.webkitCancelFullScreen;
        if (exit) yield exit.call(document);
        setPseudoFullscreen(false);
        return;
      }
      const root = document.documentElement;
      const request = root.requestFullscreen || root.webkitRequestFullscreen || root.webkitRequestFullScreen;
      if (request) {
        try {
          yield request.call(root);
          document.getElementById("btn-fullscreen").textContent = "Exit full screen";
          return;
        } catch (error) {
        }
      }
      const videoFs = document.body.webkitEnterFullscreen;
      if (typeof videoFs === "function" && !isIosSafari()) {
        try {
          videoFs.call(document.body);
          return;
        } catch (error) {
        }
      }
      setPseudoFullscreen(true);
    });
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
          now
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
        els.celebMsg.textContent = settings.message || "Welcome ".concat(state.targetYear);
        if (lastMode !== "celebration") {
          fx.start({ reduced: reduced(), audio, gentle: Boolean(state.gentle) });
          audio.celebrate();
          audio.speak("Happy New Year ".concat(state.targetYear));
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
  var lastFitKey = "";
  function viewportSize() {
    const doc = document.documentElement;
    return {
      w: window.innerWidth || doc.clientWidth || 960,
      h: window.innerHeight || doc.clientHeight || 540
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
      targetH: Math.floor(size.h * (portrait ? 0.46 : 0.6))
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
      lastSecondKey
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
  var idleTimer = 0;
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
      document.fonts.ready.then(() => fitStage(true)).catch(() => {
      });
    }
  }
  function onSecondBoundary(state) {
    const key = "".concat(state.mode, ":").concat(state.parts.totalSeconds, ":").concat(state.targetYear);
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
    const now = /* @__PURE__ */ new Date();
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
          now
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
    const label = APP_BUILD === APP_VERSION ? APP_VERSION : "".concat(APP_VERSION, " (").concat(APP_BUILD, ")");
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
      (item) => '<button type="button" class="theme-card" data-theme="'.concat(item.id, '">\n      <strong>').concat(item.name, "</strong>\n      <span>").concat(item.blurb, "</span>\n    </button>")
    ).join("");
    els.themeGrid.addEventListener("click", (event) => {
      const card = event.target.closest(".theme-card");
      if (!card) return;
      settings.theme = card.dataset.theme;
      persist();
      setTheme(settings.theme);
    });
    const sync = () => __async(null, null, function* () {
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
        yield audio.unlock();
        audio.setEnabled(true);
      } else {
        audio.setEnabled(false);
      }
      syncSoundButton();
      yield applyWakeLock();
    });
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
    document.getElementById("btn-sound").addEventListener("click", () => __async(null, null, function* () {
      settings.sound = !settings.sound;
      persist();
      fillSettingsForm();
      syncSoundButton();
      if (settings.sound) {
        yield audio.unlock();
        audio.setEnabled(true);
        audio.tick();
      } else {
        audio.setEnabled(false);
      }
    }));
  }
  function applyWakeLock() {
    return __async(this, null, function* () {
      if (!("wakeLock" in navigator)) return;
      try {
        if (settings.wakeLock) {
          wakeLock = yield navigator.wakeLock.request("screen");
        } else if (wakeLock) {
          yield wakeLock.release();
          wakeLock = null;
        }
      } catch (error) {
      }
    });
  }
  function appBaseUrl() {
    const path = location.pathname;
    if (path.endsWith("/")) return path;
    if (path.endsWith(".html")) return path.replace(/\/[^/]*$/, "/");
    return "".concat(path, "/");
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
    showUpdateToast("Updated \u2014 reloading");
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
    history.replaceState(null, "", "".concat(url.pathname).concat(search ? "?".concat(search) : "").concat(url.hash));
  }
  function scheduleUpdateReload() {
    pendingUpdateReload = true;
    maybeApplyPendingUpdate();
  }
  function maybeApplyPendingUpdate() {
    if (!pendingUpdateReload || updateReloadStarted) return;
    if (updateMustWait()) {
      showUpdateToast("Update ready \u2014 reloads after midnight");
      return;
    }
    reloadForUpdate();
  }
  function readRemoteVersion() {
    return __async(this, null, function* () {
      const base = appBaseUrl();
      const response = yield fetch("".concat(base, "js/version.js?fresh=").concat(Date.now()), { cache: "no-store" });
      if (!response.ok) return null;
      const text = yield response.text();
      const match = text.match(/APP_VERSION\s*=\s*"([^"]+)"/);
      return match ? match[1] : null;
    });
  }
  function checkForWorkerUpdate() {
    return __async(this, null, function* () {
      if (!("serviceWorker" in navigator)) return;
      const base = appBaseUrl();
      try {
        yield fetch("".concat(base, "sw.js?fresh=").concat(Date.now()), { cache: "no-store" });
      } catch (error) {
      }
      let remoteVersion = null;
      try {
        remoteVersion = yield readRemoteVersion();
      } catch (error) {
        remoteVersion = null;
      }
      try {
        if (remoteVersion && remoteVersion !== APP_VERSION) {
          swRegistration = yield navigator.serviceWorker.register(
            "".concat(base, "sw.js?v=").concat(encodeURIComponent(remoteVersion), "&fresh=").concat(Date.now()),
            { scope: base, updateViaCache: "none" }
          );
        } else if (swRegistration) {
          yield swRegistration.update();
        }
      } catch (error) {
      }
      if (swRegistration && swRegistration.waiting) {
        swRegistration.waiting.postMessage("SKIP_WAITING");
      }
    });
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
  function registerWorker() {
    return __async(this, null, function* () {
      if (!("serviceWorker" in navigator)) return;
      const base = appBaseUrl();
      try {
        swRegistration = yield navigator.serviceWorker.register(
          "".concat(base, "sw.js?v=").concat(encodeURIComponent(APP_VERSION)),
          { scope: base, updateViaCache: "none" }
        );
        watchWorkerUpdates(swRegistration);
        yield checkForWorkerUpdate();
      } catch (error) {
        console.warn("Service worker registration failed", error);
      }
    });
  }
  var FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';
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
    const next = open ? "".concat(base, "#cocktails") : base;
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
    const next = (index % count + count) % count;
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
      showCocktailToast("Final countdown \u2014 recipes wait until after midnight");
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
    showCocktailToast("Final countdown \u2014 back to the clock");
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
    const root = isCocktailsOpen() ? document.getElementById("cocktails") : isSettingsOpen() ? els.settings : document.getElementById("app");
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
    return event.key === "Escape" || event.key === "Esc" || event.key === "GoBack" || event.key === "BrowserBack" || event.keyCode === 4 || event.keyCode === 461;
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
    els.install.addEventListener("click", () => __async(null, null, function* () {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      yield deferredInstall.userChoice;
      deferredInstall = null;
      els.install.hidden = true;
    }));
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
      return void 0;
    }
  }
  function boot() {
    return __async(this, null, function* () {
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
        yield applyWakeLock();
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
    });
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
})();
