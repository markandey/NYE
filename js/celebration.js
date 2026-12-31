/** Canvas fireworks and confetti. */

export class CelebrationFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.particles = [];
    this.rockets = [];
    this.running = false;
    this.raf = 0;
    this.reduced = false;
    this.lastBurst = 0;
    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
  }

  start({ reduced = false } = {}) {
    this.reduced = reduced;
    this.running = true;
    this.particles = [];
    this.rockets = [];
    this.resize();
    window.addEventListener("resize", this.resize);
    this.lastBurst = 0;
    if (!this.reduced) {
      this.launch();
      this.launch();
      this.burst(this.w * 0.5, this.h * 0.28, 42);
    } else {
      this.burst(this.w * 0.5, this.h * 0.3, 42);
    }
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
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

  burst(x, y, hue) {
    const count = this.reduced ? 18 : 56;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
      const speed = (this.reduced ? 1.2 : 2.4) + Math.random() * 3.2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.008 + Math.random() * 0.012,
        hue: hue + Math.random() * 30,
        size: 2.2 + Math.random() * 3.2,
        confetti: false,
      });
    }
    if (!this.reduced) {
      for (let i = 0; i < 18; i += 1) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 40,
          y,
          vx: (Math.random() - 0.5) * 4,
          vy: -1 - Math.random() * 3,
          life: 1,
          decay: 0.006,
          hue: Math.random() * 360,
          size: 4 + Math.random() * 4,
          confetti: true,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
        });
      }
    }
  }

  launch() {
    const x = this.w * (0.15 + Math.random() * 0.7);
    this.rockets.push({
      x,
      y: this.h + 8,
      vx: (Math.random() - 0.5) * 1.2,
      vy: -(6.5 + Math.random() * 3.5),
      hue: Math.random() * 360,
    });
  }

  frame(now) {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    if (now - this.lastBurst > (this.reduced ? 900 : 420)) {
      this.lastBurst = now;
      if (this.reduced) {
        this.burst(this.w * (0.3 + Math.random() * 0.4), this.h * (0.25 + Math.random() * 0.2), Math.random() * 360);
      } else {
        this.launch();
        if (Math.random() > 0.45) this.launch();
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i -= 1) {
      const r = this.rockets[i];
      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.045;
      ctx.fillStyle = `hsla(${r.hue}, 90%, 70%, 0.9)`;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      if (r.vy >= -1.2 || r.y < this.h * 0.18) {
        this.burst(r.x, r.y, r.hue);
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.confetti ? 0.06 : 0.035;
      p.vx *= 0.992;
      p.life -= p.decay;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, p.life);
      if (p.confetti) {
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = `hsl(${p.hue}, 85%, 60%)`;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else {
        ctx.fillStyle = `hsl(${p.hue}, 95%, 65%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
