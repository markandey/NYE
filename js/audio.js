/** Local Web Audio + speech. No network sound files. */

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.volume = 0.7;
    this.voice = true;
    this.unlocked = false;
  }

  async unlock() {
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
        await this.ctx.resume();
      } catch (error) {
        /* autoplay still blocked */
      }
    }
    this.unlocked = this.ctx.state === "running";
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
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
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
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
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
      gain: finalBeat ? 0.22 : 0.16,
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
      /* speech unavailable */
    }
  }
}
