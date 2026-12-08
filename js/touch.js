// On-screen touch controls, for playing on a phone or tablet itself (the Android app, or the page on a touch screen).
// They appear on the first touch (or at once with ?touch=1 / the app) and feed Input like a phone gamepad does.
// The overlay sits outside the scaled 1280x720 stage so its size follows the real screen.
// The layout can be changed (pause menu → Options → Edit touch controls, or hold ☰ for a second): js/padlayout.js.
var TouchPad = {
  on: false, x: 0, y: 0, b: 0, latch: 0,
  stickId: null, btnTouch: {}, el: null,

  init: function () {
    var self = this, q = location.search;
    this.app = /[?&]app=1/.test(q);
    if (/[?&]touch=1/.test(q) || (this.app && 'ontouchstart' in window)) this.enable();
    window.addEventListener('touchstart', function first() {
      window.removeEventListener('touchstart', first);
      self.enable();
    }, { passive: true });
  },

  enable: function () {
    if (this.on) return;
    this.on = true;
    document.body.classList.add('touch');
    var ps = document.getElementById('press-start'); if (ps) ps.textContent = 'Tap the screen to start';
    var el = this.el = document.createElement('div');
    el.id = 'touch';
    el.innerHTML =
      '<div id="t-stick"><div id="t-knob"></div></div>' +
      '<div id="t-menu" data-b="16">☰</div>' +
      '<div id="t-btns">' +
        '<div class="tb" id="t-pot" data-b="8"><span id="t-potc">3</span></div>' +
        '<div class="tb" id="t-mpot" data-b="128"><span id="t-mpotc">1</span></div>' +
        '<div class="tb" id="t-sk1" data-b="2"><i class="cd"></i><em>18</em></div>' +
        '<div class="tb" id="t-sk2" data-b="4"><i class="cd"></i><em>35</em></div>' +
        '<div class="tb" id="t-jump" data-b="32"></div>' +
        '<div class="tb" id="t-dash" data-b="64"><i class="cd"></i></div>' +
        '<div class="tb" id="t-atk" data-b="1"></div>' +
      '</div>';
    document.body.appendChild(el);
    var self = this;
    this.layout = new PadEditor({ key: 'zc-pad-touch', ids: ['t-stick', 't-menu', 't-atk', 't-dash', 't-jump', 't-sk1', 't-sk2', 't-pot', 't-mpot'],
      alphaEl: el, dim: true,
      onStart: function () { self.releaseAll(); },
      onEnd: function () { if (self.onEditEnd) self.onEditEnd(); } });
    this.layout.apply();
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (n) {
      el.addEventListener(n, function (e) { self.onTouch(e); }, { passive: false });
    });
  },

  // edit the layout (from the pause menu, or by holding ☰)
  editLayout: function () { if (this.on) this.layout.start(); },
  editing: function () { return !!(this.layout && this.layout.editing); },
  releaseAll: function () {
    if (this.stickId !== null) this.releaseStick();
    this.btnTouch = {}; this.holdT = null; this.refresh();
  },
  // the stick's side of the screen (left by default; wherever its home place was moved to)
  inStickZone: function (x, y) {
    var c = this.layout ? this.layout.home('t-stick') : null, W = window.innerWidth;
    var left = !c || c.x < W / 2;
    return (left ? x < W * 0.45 : x > W * 0.55) && y > window.innerHeight * 0.2;
  },

  onTouch: function (e) {
    e.preventDefault();
    if (this.editing()) return;
    if (typeof Sfx !== 'undefined') Sfx.unlock();
    var stick = document.getElementById('t-stick');
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (e.type === 'touchstart') {
        var onBtn = this.btnAt(t.clientX, t.clientY);
        // title / cleared / game-over screens: a tap anywhere confirms
        if (!onBtn && /^(title|over|clear|ending)$/.test(window.zcScreen || '')) { this.latch |= 1; continue; }
        if (!onBtn && /^(select|pause)$/.test(window.zcScreen || '')) {   // hero cards, ◀ ▶ arrows, "Play as" (anything with data-tap)
          var hit = null, under = document.elementsFromPoint ? document.elementsFromPoint(t.clientX, t.clientY) : [];
          for (var u = 0; u < under.length && !hit; u++) if (under[u].getAttribute && under[u].getAttribute('data-tap')) hit = under[u];
          if (!hit) for (u = 0; u < under.length && !hit; u++) { var pe = under[u].parentNode; if (pe && pe.getAttribute && pe.getAttribute('data-tap')) hit = pe; }
          if (hit && window.zcTap) { window.zcTap(hit.getAttribute('data-tap')); continue; }
        }
        if (onBtn && onBtn.id === 't-menu') this.holdT = { id: t.identifier, at: Date.now() };     // hold ☰: edit the layout
        if (!onBtn && this.stickId === null && this.inStickZone(t.clientX, t.clientY)) {
          this.stickId = t.identifier;
          // the stick re-centres where the thumb lands (floating stick)
          var r = stick.getBoundingClientRect();
          this.cx = t.clientX; this.cy = t.clientY; this.r = r.width / 2;
          stick.style.left = (t.clientX - r.width / 2) + 'px'; stick.style.top = (t.clientY - r.height / 2) + 'px';
          stick.style.bottom = 'auto';
          this.moveStick(t);
        } else this.btnTouch[t.identifier] = this.btnAt(t.clientX, t.clientY);
      } else if (e.type === 'touchmove') {
        if (t.identifier === this.stickId) this.moveStick(t);
        else if (t.identifier in this.btnTouch) this.btnTouch[t.identifier] = this.btnAt(t.clientX, t.clientY);
      } else {
        if (t.identifier === this.stickId) this.releaseStick();
        if (this.holdT && this.holdT.id === t.identifier) this.holdT = null;
        delete this.btnTouch[t.identifier];
      }
    }
    this.refresh();
  },
  moveStick: function (t) {
    var dx = t.clientX - this.cx, dy = t.clientY - this.cy, max = this.r * 0.75, d = Math.sqrt(dx * dx + dy * dy);
    if (d > max) { dx *= max / d; dy *= max / d; }
    document.getElementById('t-knob').style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    var nx = dx / max, ny = dy / max;
    if (Math.sqrt(nx * nx + ny * ny) < 0.18) { nx = 0; ny = 0; }
    this.x = nx; this.y = ny;
  },
  releaseStick: function () {
    this.stickId = null; this.x = this.y = 0;
    document.getElementById('t-knob').style.transform = '';
    var s = document.getElementById('t-stick').style;
    s.left = ''; s.top = ''; s.bottom = '';
    if (this.layout) this.layout.apply();       // back to its home place (the saved layout's, if any)
  },
  btnAt: function (x, y) {
    var el = document.elementFromPoint(x, y);
    while (el && el !== document.body) { if (el.getAttribute && el.getAttribute('data-b')) return el; el = el.parentNode; }
    return null;
  },
  refresh: function () {
    var b = 0, els = this.el.querySelectorAll('[data-b]'), i, id;
    for (i = 0; i < els.length; i++) els[i].classList.remove('down');
    for (id in this.btnTouch) if (this.btnTouch[id]) { b |= +this.btnTouch[id].getAttribute('data-b'); this.btnTouch[id].classList.add('down'); }
    if (b & ~this.b) this.buzz(10);
    this.b = b; this.latch |= b;
  },
  // short pulses (under ~25 ms) are too short for many phone motors to spin up, so they are raised to that;
  // in the Android app the WebView can't vibrate, so the app does it (window.ZCAndroid)
  buzz: function (ms) {
    if (!this.on) return;
    ms = Math.max(25, ms);
    try { if (window.ZCAndroid) window.ZCAndroid.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  },

  // button cooldowns / potion count, a few times a second
  hudT: 0,
  update: function (dt) {
    if (this.holdT && Date.now() - this.holdT.at > 900 && !this.editing()) { this.holdT = null; this.buzz(40); this.editLayout(); return; }
    if (!this.on || !G.heroes || !G.heroes.length) return;
    this.hudT -= dt; if (this.hudT > 0) return; this.hudT = 0.1;
    var h = G.heroFor(0) || G.heroes[0]; if (!h) return;
    var SK = heroSkills(h);
    var key = h.cls + SK.sk1.id + SK.sk2.id;
    if (this.cls !== key) {     // skill buttons show the skills on the hero's two buttons
      this.cls = key;
      document.getElementById('t-sk1').style.backgroundImage = 'url(' + SK.sk1.icon + ')';
      document.getElementById('t-sk2').style.backgroundImage = 'url(' + SK.sk2.icon + ')';
      document.querySelector('#t-sk1 em').textContent = SK.sk1.mp;
      document.querySelector('#t-sk2 em').textContent = SK.sk2.mp;
    }
    this.cd('t-sk1', h.cd1 / SK.sk1.cd, h.mp < SK.sk1.mp);
    this.cd('t-sk2', h.cd2 / SK.sk2.cd, h.mp < SK.sk2.mp);
    document.getElementById('t-potc').textContent = h.potions;
    document.getElementById('t-pot').classList.toggle('nomp', h.potions === 0);
    document.getElementById('t-mpotc').textContent = h.mpots || 0;
    document.getElementById('t-mpot').classList.toggle('nomp', !h.mpots);
  },
  cd: function (id, frac, nomp) {
    var el = document.getElementById(id), c = el.querySelector('.cd');
    el.classList.toggle('nomp', !!nomp);
    if (frac > 0) {
      var deg = Math.round(Math.min(1, frac) * 360);
      c.style.display = 'block';
      c.style.background = 'conic-gradient(rgba(0,0,0,0.65) ' + deg + 'deg, transparent ' + deg + 'deg)';
    } else c.style.display = 'none';
  }
};
