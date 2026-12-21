// ==================== WEB AUDIO 16-BIT SYNTH ====================
const sound = {
  ctx: null,
  muted: false,
  volume: 1.0,
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  },
  tone(freq, dur, type = 'square', vol = 0.08, slideTo = null) {
    if (this.muted || this.volume <= 0.001) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    const v = Math.max(0.001, vol * this.volume);
    gain.gain.setValueAtTime(v, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  },
  slash() { this.tone(540, 0.11, 'sawtooth', 0.09, 140); },
  shoot() { this.tone(720, 0.13, 'square', 0.07, 320); },
  zap()   { this.tone(1100, 0.14, 'sawtooth', 0.09, 260); },
  dash()  { this.tone(360, 0.12, 'triangle', 0.08, 780); },
  react() {
    this.tone(480, 0.14, 'triangle', 0.1, 860);
    setTimeout(() => this.tone(760, 0.18, 'square', 0.08, 1120), 60);
  },
  rockBreak() { this.tone(150, 0.2, 'sawtooth', 0.13, 45); },
  hit(superEff) {
    if (superEff) {
      this.tone(240, 0.16, 'sawtooth', 0.13, 70);
      setTimeout(() => this.tone(660, 0.12, 'square', 0.09, 980), 45);
    } else {
      this.tone(190, 0.12, 'square', 0.1, 80);
    }
  },
  ult() {
    this.tone(220, 0.35, 'sawtooth', 0.12, 880);
    setTimeout(() => this.tone(440, 0.4, 'square', 0.11, 110), 120);
  },
  ko() {
    this.tone(380, 0.25, 'sawtooth', 0.13, 95);
    setTimeout(() => this.tone(220, 0.45, 'square', 0.11, 48), 180);
  }
};
