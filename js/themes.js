import { pad } from "./countdown.js?v=2026.12.31.12";

export const THEMES = [
  { id: "flip", name: "Split-flap", blurb: "Airport board with mechanical flips" },
  { id: "nixie", name: "Nixie tube", blurb: "Warm cathode glow in glass" },
  { id: "neon", name: "Neon tube", blurb: "Bright signage with optional flicker" },
  { id: "led", name: "7-segment LED", blurb: "Classic red instrument digits" },
  { id: "vfd", name: "VFD", blurb: "Cyan vacuum-fluorescent display" },
  { id: "lcd", name: "Retro LCD", blurb: "Olive glass calculator panel" },
  { id: "minimal", name: "Minimal", blurb: "Quiet type, lots of space" },
  { id: "analog", name: "Analog", blurb: "Live clock face plus countdown" },
  { id: "gold", name: "Gold champagne", blurb: "Luxury foil numerals" },
  { id: "matrix", name: "Matrix", blurb: "Green code rain and digits" },
];

const SEGMENTS = {
  0: "abcdef",
  1: "bc",
  2: "abged",
  3: "abgcd",
  4: "fgbc",
  5: "afgcd",
  6: "afgedc",
  7: "abc",
  8: "abcdefg",
  9: "abcdfg",
};

export function groupsFromParts(parts, showSeconds) {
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
  return groups
    .map((g, index) => {
      const sep = index === 0 ? "" : `<div class="sep" aria-hidden="true"><i></i><i></i></div>`;
      return sep + renderUnit(g);
    })
    .join("");
}

function markDays(board, groups) {
  const hideDays = !groups.some((g) => g.key === "days");
  board.classList.toggle("no-days", hideDays);
}

function sevenSegSvg(digit) {
  const on = SEGMENTS[digit] || "";
  const seg = (id, d) =>
    `<path class="seg ${on.includes(id) ? "on" : ""}" data-seg="${id}" d="${d}"/>`;
  return `<svg class="seven" viewBox="0 0 64 110" aria-hidden="true">
    ${seg("a", "M14 8 H50 L46 16 H18 Z")}
    ${seg("b", "M52 18 V50 L46 46 V22 Z")}
    ${seg("c", "M52 60 V92 L46 88 V64 Z")}
    ${seg("d", "M14 102 H50 L46 94 H18 Z")}
    ${seg("e", "M12 60 V92 L18 88 V64 Z")}
    ${seg("f", "M12 18 V50 L18 46 V22 Z")}
    ${seg("g", "M16 52 H48 L44 58 H20 Z")}
  </svg>`;
}

class FlipDigit {
  constructor() {
    this.el = document.createElement("div");
    this.el.className = "flip-digit";
    this.el.innerHTML = `
      <div class="flip-half top"><span>0</span></div>
      <div class="flip-half bottom"><span>0</span></div>
      <div class="flip-leaf top"><span>0</span></div>
      <div class="flip-leaf bottom"><span>0</span></div>`;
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
}

class TextTheme {
  constructor(kind) {
    this.kind = kind;
  }

  mount(root) {
    this.root = root;
    root.innerHTML = `<div class="clock-board text-board ${this.kind}-board"></div>`;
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
        (g) => `<div class="unit" data-unit="${g.key}">
            <div class="digits">${[...g.value].map(() => `<span class="glyph">0</span>`).join("")}</div>
            <div class="label">${g.label}</div>
          </div>`
      );
    }
    groups.forEach((g) => {
      const unit = this.board.querySelector(`[data-unit="${g.key}"]`);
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
}

class NixieTheme {
  mount(root) {
    this.root = root;
    root.innerHTML = `<div class="clock-board nixie-board"></div>`;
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
        (g) => `<div class="unit" data-unit="${g.key}">
            <div class="tubes">${[...g.value]
              .map(
                () => `<div class="nixie-tube">
                  <span class="nixie-ghost">8</span>
                  <span class="nixie-digit">0</span>
                  <span class="nixie-mesh"></span>
                  <span class="nixie-glass"></span>
                </div>`
              )
              .join("")}</div>
            <div class="label">${g.label}</div>
          </div>`
      );
    }
    groups.forEach((g) => {
      const unit = this.board.querySelector(`[data-unit="${g.key}"]`);
      [...unit.querySelectorAll(".nixie-digit")].forEach((node, i) => {
        node.textContent = g.value[i];
      });
    });
  }

  unmount() {
    this.root.innerHTML = "";
  }
}

class SegmentTheme {
  constructor(kind) {
    this.kind = kind;
  }

  mount(root) {
    this.root = root;
    root.innerHTML = `<div class="clock-board segment-board ${this.kind}-board"></div>`;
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
        (g) => `<div class="unit" data-unit="${g.key}">
            <div class="digits">${[...g.value].map(() => sevenSegSvg("0")).join("")}</div>
            <div class="label">${g.label}</div>
          </div>`
      );
    }
    groups.forEach((g) => {
      const unit = this.board.querySelector(`[data-unit="${g.key}"]`);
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
}

class FlipTheme {
  mount(root, ctx) {
    this.root = root;
    this.ctx = ctx;
    root.innerHTML = `<div class="clock-board flip-board"></div>`;
    this.board = root.querySelector(".clock-board");
    this.digits = new Map();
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
        (g) => `<div class="unit" data-unit="${g.key}">
            <div class="digits"></div>
            <div class="label">${g.label}</div>
          </div>`
      );
      groups.forEach((g) => {
        const holder = this.board.querySelector(`[data-unit="${g.key}"] .digits`);
        [...g.value].forEach((_, i) => {
          const digit = new FlipDigit();
          holder.appendChild(digit.el);
          this.digits.set(`${g.key}-${i}`, digit);
        });
      });
    }
    const animate = !view.reducedMotion;
    groups.forEach((g) => {
      [...g.value].forEach((ch, i) => {
        const digit = this.digits.get(`${g.key}-${i}`);
        digit.set(ch, {
          animate,
          onFlip: () => { if (this.ctx.audio) this.ctx.audio.flip(); },
        });
      });
    });
  }

  unmount() {
    this.root.innerHTML = "";
  }
}

class AnalogTheme {
  mount(root) {
    this.root = root;
    root.innerHTML = `
      <div class="analog-wrap">
        <svg class="analog-face" viewBox="0 0 200 200" aria-hidden="true">
          <circle class="analog-rim" cx="100" cy="100" r="94"/>
          <circle class="analog-dial" cx="100" cy="100" r="86"/>
          ${Array.from({ length: 12 }, (_, i) => {
            const a = ((i * 30 - 90) * Math.PI) / 180;
            const x1 = 100 + Math.cos(a) * 74;
            const y1 = 100 + Math.sin(a) * 74;
            const x2 = 100 + Math.cos(a) * 82;
            const y2 = 100 + Math.sin(a) * 82;
            return `<line class="analog-tick" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
          }).join("")}
          <line class="hand hour" x1="100" y1="100" x2="100" y2="52"/>
          <line class="hand minute" x1="100" y1="100" x2="100" y2="36"/>
          <line class="hand second" x1="100" y1="108" x2="100" y2="30"/>
          <circle class="analog-pin" cx="100" cy="100" r="4"/>
        </svg>
        <div class="clock-board analog-board"></div>
      </div>`;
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
    const s = now.getSeconds() + ms / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    this.second.style.transform = `rotate(${s * 6}deg)`;
    this.minute.style.transform = `rotate(${m * 6}deg)`;
    this.hour.style.transform = `rotate(${h * 30}deg)`;

    const groups = groupsFromParts(view.parts, view.showSeconds);
    const signature = boardSignature(groups);
    if (signature !== this.signature) {
      this.signature = signature;
      markDays(this.board, groups);
      this.board.innerHTML = joinUnits(
        groups,
        (g) => `<div class="unit" data-unit="${g.key}">
            <div class="digits">${[...g.value].map(() => `<span class="glyph">0</span>`).join("")}</div>
            <div class="label">${g.label}</div>
          </div>`
      );
    }
    groups.forEach((g) => {
      const unit = this.board.querySelector(`[data-unit="${g.key}"]`);
      [...unit.querySelectorAll(".glyph")].forEach((node, i) => {
        node.textContent = g.value[i];
      });
    });
  }

  unmount() {
    this.root.innerHTML = "";
  }
}

class MatrixTheme {
  mount(root) {
    this.root = root;
    root.innerHTML = `<canvas class="matrix-rain"></canvas><div class="clock-board text-board matrix-board"></div>`;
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
    this.canvas.style.width = `${rect.width}px`;
    this.canvas.style.height = `${rect.height}px`;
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
      const ch = String.fromCharCode(0x30a0 + Math.floor(Math.random() * 96));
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
        (g) => `<div class="unit" data-unit="${g.key}">
            <div class="digits">${[...g.value].map(() => `<span class="glyph">0</span>`).join("")}</div>
            <div class="label">${g.label}</div>
          </div>`
      );
    }
    groups.forEach((g) => {
      const unit = this.board.querySelector(`[data-unit="${g.key}"]`);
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
}

const FACTORIES = {
  flip: () => new FlipTheme(),
  nixie: () => new NixieTheme(),
  neon: () => new TextTheme("neon"),
  led: () => new SegmentTheme("led"),
  vfd: () => new SegmentTheme("vfd"),
  lcd: () => new TextTheme("lcd"),
  minimal: () => new TextTheme("minimal"),
  analog: () => new AnalogTheme(),
  gold: () => new TextTheme("gold"),
  matrix: () => new MatrixTheme(),
};

export function createTheme(id) {
  const factory = FACTORIES[id] || FACTORIES.flip;
  return factory();
}

export function themeById(id) {
  return THEMES.find((theme) => theme.id === id) || THEMES[0];
}
