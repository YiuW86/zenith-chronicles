// One input state merged from: phone gamepad (Net), keyboard, TV remote and USB/Bluetooth gamepads.
// Buttons: atk, sk1, sk2, pot, menu, jump, dash.  Stick: x, y in -1..1.
var BTN = { atk: 1, sk1: 2, sk2: 4, pot: 8, menu: 16, jump: 32, dash: 64 };

var Input = {
  x: 0, y: 0,
  held: {}, prev: {},
  phone: { x: 0, y: 0, b: 0, t: 0, latch: 0 },
  keys: {}, taps: {},
  navT: 0, navDir: null,

  init: function () {
    var self = this;
    window.addEventListener('keydown', function (e) {
      self.keys[e.keyCode] = true; self.taps[e.keyCode] = true;   // latched so quick taps are never missed
      // stop TV browsers from scrolling / navigating back
      if ([37, 38, 39, 40, 13, 32, 8, 16, 10009, 461, 427, 428].indexOf(e.keyCode) >= 0) e.preventDefault();
      if (typeof Sfx !== 'undefined') Sfx.unlock();
    });
    window.addEventListener('keyup', function (e) { self.keys[e.keyCode] = false; });
    window.addEventListener('blur', function () { self.keys = {}; });
    Net.onData = function (d) {
      if (!d) return;
      if (d.m === 's') {
        self.phone.x = +d.x || 0; self.phone.y = +d.y || 0; self.phone.b = d.b | 0; self.phone.t = performance.now();
        self.phone.latch |= self.phone.b;   // remember presses that are released before the next frame
      }
    };
  },

  update: function (dt) {
    var k = {}, x = 0, y = 0, c;
    for (c in this.keys) if (this.keys[c]) k[c] = true;
    for (c in this.taps) k[c] = true;
    this.taps = {};
    var b = { atk: false, sk1: false, sk2: false, pot: false, menu: false, jump: false, dash: false };
    // keyboard + TV remote
    if (k[37] || k[65]) x -= 1;
    if (k[39] || k[68]) x += 1;
    if (k[38] || k[87]) y -= 1;
    if (k[40] || k[83]) y += 1;
    if (k[74] || k[13]) b.atk = true;                          // J, Enter/OK
    if (k[32] || k[49] || k[427]) b.jump = true;               // Space, 1, Channel+
    if (k[16] || k[73] || k[50] || k[428]) b.dash = true;      // Shift, I, 2, Channel-
    if (k[75] || k[403]) b.sk1 = true;                         // K, red key
    if (k[76] || k[404]) b.sk2 = true;                         // L, green key
    if (k[72] || k[80] || k[405]) b.pot = true;                // H, P, yellow key
    if (k[406]) b.dash = true;                                 // blue key
    if (k[27] || k[77] || k[8] || k[10009] || k[461]) b.menu = true; // Esc, M, Back
    // gamepads
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i]; if (!p) continue;
      if (Math.abs(p.axes[0]) > 0.2) x += p.axes[0];
      if (Math.abs(p.axes[1]) > 0.2) y += p.axes[1];
      var pb = function (n) { return p.buttons[n] && p.buttons[n].pressed; };
      if (pb(14)) x -= 1; if (pb(15)) x += 1; if (pb(12)) y -= 1; if (pb(13)) y += 1;
      // A attack, B jump, X / Y skills, LB potion, RB / triggers dash, Start / Back menu
      if (pb(0)) b.atk = true; if (pb(1)) b.jump = true; if (pb(2)) b.sk1 = true; if (pb(3)) b.sk2 = true;
      if (pb(4)) b.pot = true; if (pb(5) || pb(6) || pb(7)) b.dash = true; if (pb(9) || pb(8)) b.menu = true;
    }
    // phone (ignore stale data in case the link stalls)
    var ph = this.phone;
    if (Net.isConnected() && performance.now() - ph.t < 600) {
      x += ph.x; y += ph.y;
      for (var n in BTN) if ((ph.b | ph.latch) & BTN[n]) b[n] = true;
    }
    ph.latch = 0;
    // on-screen touch controls (js/touch.js)
    if (typeof TouchPad !== 'undefined' && TouchPad.on) {
      x += TouchPad.x; y += TouchPad.y;
      for (var tn in BTN) if ((TouchPad.b | TouchPad.latch) & BTN[tn]) b[tn] = true;
      TouchPad.latch = 0;
    }
    var m = Math.sqrt(x * x + y * y);
    if (m > 1) { x /= m; y /= m; }
    this.x = x; this.y = y;
    this.prev = this.held; this.held = b;

    // menu navigation pulses with auto-repeat
    var dir = null;
    if (Math.abs(y) > 0.5 && Math.abs(y) >= Math.abs(x)) dir = y < 0 ? 'up' : 'down';
    else if (Math.abs(x) > 0.5) dir = x < 0 ? 'left' : 'right';
    this.nav = null;
    if (dir !== this.navDir) { this.navDir = dir; this.navT = 0.38; this.nav = dir; }
    else if (dir) { this.navT -= dt; if (this.navT <= 0) { this.navT = 0.16; this.nav = dir; } }
  },

  pressed: function (n) { return this.held[n] && !this.prev[n]; },
  // consume this frame's presses (call after a screen change)
  clear: function () { this.prev = { atk: true, sk1: true, sk2: true, pot: true, menu: true, jump: true, dash: true }; this.nav = null; }
};

// Android app: the system Back button acts as the Menu button
window.zcBack = function () { Input.taps[27] = true; };
