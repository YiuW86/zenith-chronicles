// Input for up to two players, plus a merged view for menus.
//  Player 1: keyboard, TV remote, the first USB/Bluetooth gamepad, on-screen touch controls, and phone slot 0.
//  Player 2: the second phone (or the first phone when player 1 plays by touch), and the second gamepad.
// Buttons: atk, sk1, sk2, pot (HP potion), mpot (MP potion), menu, jump, dash.  Stick: x, y in -1..1.
var BTN = { atk: 1, sk1: 2, sk2: 4, pot: 8, menu: 16, jump: 32, dash: 64, mpot: 128 };
var BTN_NAMES = ['atk', 'sk1', 'sk2', 'pot', 'menu', 'jump', 'dash', 'mpot'];

function PlayerInput() { this.x = 0; this.y = 0; this.held = {}; this.prev = {}; }
PlayerInput.prototype.pressed = function (n) { return !!(this.held[n] && !this.prev[n]); };
PlayerInput.prototype.clear = function () { var p = {}; BTN_NAMES.forEach(function (n) { p[n] = true; }); this.prev = p; };

var Input = {
  x: 0, y: 0,
  held: {}, prev: {},
  pl: [new PlayerInput(), new PlayerInput()],
  phones: [{ x: 0, y: 0, b: 0, t: 0, latch: 0 }, { x: 0, y: 0, b: 0, t: 0, latch: 0 }],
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
    Net.onData = function (d, slot) {
      if (!d) return;
      if (d.m === 's') {
        var ph = self.phones[slot];
        ph.x = +d.x || 0; ph.y = +d.y || 0; ph.b = d.b | 0; ph.t = performance.now();
        ph.latch |= ph.b;   // remember presses that are released before the next frame
      } else if (d.m === 'pick' && self.onPick) self.onPick(slot, d.c);
    };
  },
  onPick: null,   // function(slot, heroClass) – set by main.js

  empty: function () { return { atk: false, sk1: false, sk2: false, pot: false, menu: false, jump: false, dash: false, mpot: false }; },

  update: function (dt) {
    var k = {}, c;
    for (c in this.keys) if (this.keys[c]) k[c] = true;
    for (c in this.taps) k[c] = true;
    this.taps = {};
    var st = [{ x: 0, y: 0, b: this.empty() }, { x: 0, y: 0, b: this.empty() }];
    var p0 = st[0], b = p0.b;
    // keyboard + TV remote -> player 1
    if (k[37] || k[65]) p0.x -= 1;
    if (k[39] || k[68]) p0.x += 1;
    if (k[38] || k[87]) p0.y -= 1;
    if (k[40] || k[83]) p0.y += 1;
    if (k[74] || k[13]) b.atk = true;                          // J, Enter/OK
    if (k[32] || k[49] || k[427]) b.jump = true;               // Space, 1, Channel+
    if (k[16] || k[73] || k[50] || k[428]) b.dash = true;      // Shift, I, 2, Channel-
    if (k[75] || k[403]) b.sk1 = true;                         // K, red key
    if (k[76] || k[404]) b.sk2 = true;                         // L, green key
    if (k[72] || k[80] || k[405]) b.pot = true;                // H, P, yellow key
    if (k[85] || k[79] || k[51] || k[406]) b.mpot = true;      // U, O, 3, blue key
    if (k[27] || k[77] || k[8] || k[10009] || k[461]) b.menu = true; // Esc, M, Back
    // gamepads: first -> player 1, second -> player 2
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], pn = 0;
    for (var i = 0; i < pads.length && pn < 2; i++) {
      var p = pads[i]; if (!p) continue;
      var s = st[pn++], pb = function (n) { return p.buttons[n] && p.buttons[n].pressed; };
      if (Math.abs(p.axes[0]) > 0.2) s.x += p.axes[0];
      if (Math.abs(p.axes[1]) > 0.2) s.y += p.axes[1];
      if (pb(14)) s.x -= 1; if (pb(15)) s.x += 1; if (pb(12)) s.y -= 1; if (pb(13)) s.y += 1;
      // A attack, B jump, X / Y skills, LB HP potion, LT MP potion, RB / RT dash, Start / Back menu
      if (pb(0)) s.b.atk = true; if (pb(1)) s.b.jump = true; if (pb(2)) s.b.sk1 = true; if (pb(3)) s.b.sk2 = true;
      if (pb(4)) s.b.pot = true; if (pb(6)) s.b.mpot = true; if (pb(5) || pb(7)) s.b.dash = true; if (pb(9) || pb(8)) s.b.menu = true;
    }
    // on-screen touch controls -> player 1
    if (typeof TouchPad !== 'undefined' && TouchPad.on) {
      p0.x += TouchPad.x; p0.y += TouchPad.y;
      for (var tn in BTN) if ((TouchPad.b | TouchPad.latch) & BTN[tn]) b[tn] = true;
      TouchPad.latch = 0;
    }
    // phones (ignore stale data in case the link stalls)
    for (var slot = 0; slot < 2; slot++) {
      var ph = this.phones[slot];
      if (Net.isConnected(slot) && performance.now() - ph.t < 600) {
        st[slot].x += ph.x; st[slot].y += ph.y;
        for (var n in BTN) if ((ph.b | ph.latch) & BTN[n]) st[slot].b[n] = true;
      }
      ph.latch = 0;
    }
    // per player state, and the merged view used by menus
    var mx = 0, my = 0, merged = this.empty();
    for (var q = 0; q < 2; q++) {
      var P = this.pl[q], s2 = st[q], m = Math.sqrt(s2.x * s2.x + s2.y * s2.y);
      if (m > 1) { s2.x /= m; s2.y /= m; }
      P.x = s2.x; P.y = s2.y; P.prev = P.held; P.held = s2.b;
      mx += s2.x; my += s2.y;
      for (var bn in s2.b) if (s2.b[bn]) merged[bn] = true;
    }
    var mm = Math.sqrt(mx * mx + my * my);
    if (mm > 1) { mx /= mm; my /= mm; }
    this.x = mx; this.y = my;
    this.prev = this.held; this.held = merged;

    // menu navigation pulses with auto-repeat
    var dir = null;
    if (Math.abs(my) > 0.5 && Math.abs(my) >= Math.abs(mx)) dir = my < 0 ? 'up' : 'down';
    else if (Math.abs(mx) > 0.5) dir = mx < 0 ? 'left' : 'right';
    this.nav = null;
    if (dir !== this.navDir) { this.navDir = dir; this.navT = 0.38; this.nav = dir; }
    else if (dir) { this.navT -= dt; if (this.navT <= 0) { this.navT = 0.16; this.nav = dir; } }
  },

  pressed: function (n) { return !!(this.held[n] && !this.prev[n]); },
  // consume this frame's presses (call after a screen change)
  clear: function () {
    var p = {}; BTN_NAMES.forEach(function (n) { p[n] = true; }); this.prev = p; this.nav = null;
    this.pl[0].clear(); this.pl[1].clear();
  }
};

// Android app: the system Back button acts as the Menu button
window.zcBack = function () { Input.taps[27] = true; };
