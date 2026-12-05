// Tiny synthesized sound effects (no audio files to download or keep in memory).
var Sfx = {
  ctx: null, on: true, noiseBuf: null,
  unlock: function () {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    var len = this.ctx.sampleRate * 0.5;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var d = this.noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  },
  tone: function (freq, dur, type, vol, slide, delay) {
    if (!this.on || !this.ctx) return;
    var c = this.ctx, t = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noise: function (dur, freq, vol, delay) {
    if (!this.on || !this.ctx) return;
    var c = this.ctx, t = c.currentTime + (delay || 0);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf;
    f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = 0.8;
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(t); s.stop(t + dur + 0.02);
  },
  play: function (name) {
    switch (name) {
      case 'swing': this.noise(0.12, 2500, 0.15); break;
      case 'hit': this.noise(0.08, 600, 0.3); this.tone(140, 0.1, 'square', 0.08, 60); break;
      case 'crit': this.noise(0.1, 900, 0.35); this.tone(600, 0.12, 'square', 0.08, 1200); break;
      case 'slash': this.noise(0.25, 3500, 0.2); this.tone(900, 0.25, 'sine', 0.08, 300); break;
      case 'fire': this.noise(0.5, 400, 0.35); this.tone(110, 0.4, 'sawtooth', 0.06, 50); break;
      case 'hurt': this.tone(220, 0.18, 'sawtooth', 0.12, 90); break;
      case 'potion': this.tone(500, 0.1, 'sine', 0.1, 900); this.tone(800, 0.15, 'sine', 0.1, 1200, 0.08); break;
      case 'die': this.tone(300, 0.25, 'triangle', 0.12, 60); break;
      case 'level': [523, 659, 784, 1046].forEach(function (f, i) { Sfx.tone(f, 0.18, 'square', 0.07, 0, i * 0.09); }); break;
      case 'select': this.tone(700, 0.06, 'square', 0.05); break;
      case 'confirm': this.tone(600, 0.08, 'square', 0.06); this.tone(900, 0.1, 'square', 0.06, 0, 0.06); break;
      case 'roar': this.noise(0.9, 250, 0.4); this.tone(80, 0.9, 'sawtooth', 0.12, 40); break;
      case 'boom': this.noise(0.5, 200, 0.5); this.tone(70, 0.5, 'sine', 0.2, 30); break;
      case 'jump': this.tone(300, 0.15, 'square', 0.06, 700); break;
      case 'dash': this.noise(0.18, 1800, 0.22); this.tone(500, 0.12, 'sine', 0.05, 200); break;
      case 'talk': this.tone(660, 0.04, 'square', 0.03); break;
      case 'warn': this.tone(880, 0.08, 'square', 0.05); this.tone(880, 0.08, 'square', 0.05, 0, 0.15); break;
    }
  }
};
