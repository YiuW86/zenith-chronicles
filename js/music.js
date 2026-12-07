// Music (level 4, the Violet Abyss). Kept light for TVs:
//  - tracks are streamed with an <audio> element (nothing decoded into memory);
//  - the boss fight loops a section of "The Godless Arena" without a gap: a mono copy of its first part
//    (assets/music/godless_loop.mp3, ~18 MB once decoded) is decoded with Web Audio while the heroes walk
//    through the caves, and played with loopStart / loopEnd. Without Web Audio the streamed track jumps back instead.
//  - when the Sorcerer falls, the loop fades out and the track's climax and ending play once.
// Loop points: see tools/build_music.py.
var Music = {
  on: true, vol: 0.6,
  el: null, name: null, fade: null,           // the streamed track and its volume ramp
  loopBuf: null, loopSrc: null, loopGain: null, loading: false, bossMode: null,
  LOOP_A: 19.46, LOOP_B: 95.159, OUTRO: 160.0,

  url: function (n) { return 'assets/music/' + n + '.mp3'; },

  // stream a track; loop: start over at the end
  play: function (name, loop, from) {
    this.stopStream();
    var a = new Audio(this.url(name));
    a.loop = !!loop; a.preload = 'auto'; a.volume = this.on ? this.vol : 0;
    this.el = a; this.name = name; this.fade = null;
    var started = false, start = function () {
      if (started) return; started = true;
      a.removeEventListener('loadedmetadata', start);
      if (from) { try { a.currentTime = from; } catch (e) {} }
      Music.tryPlay(a);
    };
    if (from && a.readyState < 1) a.addEventListener('loadedmetadata', start); else start();
    return a;
  },
  // browsers refuse to start sound before the first key press / tap: try again on the next one
  tryPlay: function (a) {
    var p;
    try { p = a.play(); } catch (e) { p = null; }
    if (p && p.catch) p.catch(function () {
      var again = function () {
        window.removeEventListener('keydown', again); window.removeEventListener('pointerdown', again);
        if (Music.el === a) { try { a.play(); } catch (e) {} }
      };
      window.addEventListener('keydown', again); window.addEventListener('pointerdown', again);
    });
  },
  stopStream: function () {
    if (this.el) { try { this.el.pause(); } catch (e) {} this.el.removeAttribute('src'); try { this.el.load(); } catch (e) {} }
    this.el = null; this.name = null; this.fade = null;
  },
  // fade the streamed track to silence over sec seconds, then stop it
  fadeOut: function (sec, done) {
    if (!this.el) { if (done) done(); return; }
    this.fade = { from: this.el.volume, t: 0, dur: sec, done: done };
  },

  // ---------------------------------------------------------------- boss music
  preloadBoss: function () {
    if (this.loopBuf || this.loading || !window.fetch) return;
    if (typeof Sfx !== 'undefined') Sfx.unlock();
    var c = typeof Sfx !== 'undefined' && Sfx.ctx;
    if (!c || !c.decodeAudioData) return;
    this.loading = true;
    var self = this;
    fetch(this.url('godless_loop')).then(function (r) { return r.arrayBuffer(); }).then(function (data) {
      return new Promise(function (res, rej) { var p = c.decodeAudioData(data, res, rej); if (p && p.then) p.then(res, rej); });
    }).then(function (buf) { self.loopBuf = buf; self.loading = false; })
      .catch(function () { self.loading = false; });
  },
  startBoss: function () {
    this.stopBoss(); this.stopStream();
    var c = typeof Sfx !== 'undefined' && Sfx.ctx;
    if (this.loopBuf && c && c.state === 'running') {
      var s = c.createBufferSource(), g = c.createGain();
      s.buffer = this.loopBuf; s.loop = true; s.loopStart = this.LOOP_A; s.loopEnd = this.LOOP_B;
      g.gain.value = this.on ? this.vol : 0;
      s.connect(g); g.connect(c.destination); s.start(0);
      this.loopSrc = s; this.loopGain = g; this.bossMode = 'webaudio';
    } else {
      this.play('godless_arena', false); this.bossMode = 'stream';
    }
  },
  // the Sorcerer is defeated: the loop fades, then the climax and the end of the track play once
  endBoss: function () {
    var self = this, c = typeof Sfx !== 'undefined' && Sfx.ctx;
    if (this.bossMode === 'webaudio' && this.loopGain && c) {
      var g = this.loopGain.gain; g.cancelScheduledValues(c.currentTime);
      g.setValueAtTime(g.value, c.currentTime); g.linearRampToValueAtTime(0.0001, c.currentTime + 0.9);
      var src = this.loopSrc; setTimeout(function () { try { src.stop(); } catch (e) {} }, 1000);
      this.loopSrc = this.loopGain = null;
    } else if (this.el) this.fadeOut(0.9);
    this.bossMode = 'outro';
    setTimeout(function () { if (self.bossMode === 'outro') self.play('godless_arena', false, self.OUTRO); }, 1300);
  },
  stopBoss: function () {
    if (this.loopSrc) { try { this.loopSrc.stop(); } catch (e) {} }
    this.loopSrc = this.loopGain = null; this.bossMode = null;
  },
  stop: function () { this.stopBoss(); this.stopStream(); },

  // the pause menu: everything holds still
  pause: function () {
    if (this.el) { try { this.el.pause(); } catch (e) {} }
    var c = typeof Sfx !== 'undefined' && Sfx.ctx;
    if (this.loopSrc && c && c.suspend) c.suspend();
  },
  resume: function () {
    if (this.el && this.el.paused && !this.el.ended) this.tryPlay(this.el);
    var c = typeof Sfx !== 'undefined' && Sfx.ctx;
    if (c && c.state === 'suspended' && c.resume) c.resume();
  },

  setOn: function (on) {
    this.on = on;
    if (this.el && !this.fade) this.el.volume = on ? this.vol : 0;
    if (this.loopGain) this.loopGain.gain.value = on ? this.vol : 0;
  },

  update: function (dt) {
    var a = this.el;
    if (a && this.fade) {
      var f = this.fade; f.t += dt;
      a.volume = Math.max(0, f.from * (1 - f.t / f.dur));
      if (f.t >= f.dur) { var d = f.done; this.stopStream(); if (d) d(); }
    }
    // streamed boss track (no Web Audio): jump back from the loop end to the loop start
    if (a && this.bossMode === 'stream' && a.currentTime >= this.LOOP_B) {
      try { a.currentTime = this.LOOP_A + (a.currentTime - this.LOOP_B); } catch (e) {}
    }
    if (a && !this.fade) a.volume = this.on ? this.vol : 0;
  }
};
