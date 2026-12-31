/** Canvas fireworks: rising rockets, trails, and varied shells. */

const SHELLS = ["peony", "willow", "crossette", "glitter"];

export class CelebrationFX {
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

  start({ reduced = false, audio = null, gentle = false } = {}) {
    this.reduced = reduced;
    this.gentle = Boolean(gentle);
    this.audio = audio;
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
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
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
      trail: [],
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
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.15;
      const speed = 1.6 + Math.random() * 3.4;
      this.particles.push(this.spark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, hue, {
        gravity: 0.028,
        decay: 0.01 + Math.random() * 0.008,
        size: 1.6 + Math.random() * 1.8,
        trail: 5,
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
        decay: 0.006,
        size: 1.4 + Math.random() * 1.2,
        trail: 14,
        drag: 0.988,
      }));
    }
  }

  crossette(x, y, hue) {
    const count = this.reduced ? 8 : 14;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 2.2 + Math.random() * 1.4;
      const p = this.spark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, hue, {
        gravity: 0.02,
        decay: 0.012,
        size: 2.2,
        trail: 4,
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
        decay: 0.008 + Math.random() * 0.01,
        size: 1.1 + Math.random() * 1.4,
        trail: 3,
        glitter: true,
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
      hue2: hue,
    };
  }

  splitCrossette(p) {
    for (let i = 0; i < 4; i += 1) {
      const angle = (Math.PI * 2 * i) / 4 + Math.random() * 0.4;
      const speed = 1.3 + Math.random() * 1.2;
      this.particles.push(this.spark(p.x, p.y, Math.cos(angle) * speed, Math.sin(angle) * speed, p.hue2, {
        gravity: 0.03,
        decay: 0.02,
        size: 1.5,
        trail: 3,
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
      ctx.fillStyle = `hsla(${r.hue}, 90%, 78%, 0.95)`;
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
      ctx.fillStyle = `hsl(${p.hue}, 95%, ${p.glitter ? 78 : 64}%)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawTrail(trail, hue, alpha) {
    if (trail.length < 2) return;
    const ctx = this.ctx;
    ctx.strokeStyle = `hsla(${hue}, 90%, 70%, ${Math.max(0, alpha)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(trail[0].x, trail[0].y);
    for (let i = 1; i < trail.length; i += 1) ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }
}
