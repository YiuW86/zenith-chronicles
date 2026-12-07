// Editable gamepad layout, shared by the on-screen touch controls (js/touch.js: the Android app and the web game on a
// phone) and the phone gamepad page (controller.html / js/controller.js).
//  - Edit mode: drag the stick and the buttons anywhere; tap one, then − / + to resize it; the touch controls also
//    get − / + for their see-through level. Reset brings back the built-in layout; Done saves it on this phone.
//  - A layout is stored per page in localStorage: for each control its centre (fractions of the screen width / height)
//    and its size (a fraction of the screen height), so it fits any screen.
// Controls without a saved place keep their positions from the stylesheet.
function PadEditor(opt) {
  this.key = opt.key; this.ids = opt.ids; this.alphaEl = opt.alphaEl || null; this.dim = !!opt.dim;
  this.onStart = opt.onStart; this.onEnd = opt.onEnd;
  this.editing = false; this.work = null; this.sel = null; this.drag = null; this.ui = null;
  this.lay = this.load();
  var self = this;
  window.addEventListener('resize', function () { self.apply(); });
  PadEditor.css();
}
PadEditor.css = function () {
  if (PadEditor.cssDone) return; PadEditor.cssDone = true;
  var st = document.createElement('style');
  st.textContent =
    '#padedit-dim { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 9; background: rgba(15,8,2,0.72); pointer-events: none; }' +
    '#padedit-bar { position: fixed; z-index: 40; left: 50%; top: 8px; -webkit-transform: translateX(-50%); transform: translateX(-50%); white-space: nowrap;' +
    '  background: rgba(59,36,16,0.96); border: 2px solid #c99a4a; border-radius: 14px; padding: 6px 8px; font: bold 14px Georgia, serif; color: #ffe2a3; text-align: center;' +
    '  box-shadow: 0 4px 14px rgba(0,0,0,0.6); touch-action: none; -webkit-user-select: none; user-select: none; }' +
    '#padedit-bar.low { top: auto; bottom: 8px; }' +
    '#padedit-bar p { margin: 0 0 5px; font-weight: normal; font-size: 13px; color: #f6e6c4; }' +
    '#padedit-bar span { display: inline-block; margin: 0 3px; padding: 6px 12px; border-radius: 10px; border: 2px solid #8a6236; background: #4a2e14; min-width: 34px; }' +
    '#padedit-bar span.go { background: #f3c55c; color: #4a2a08; border-color: #fff3d6; }' +
    '#padedit-bar span.off { opacity: 0.35; }' +
    '#padedit-bar i { font-style: normal; display: inline-block; margin: 0 4px; color: #bfa77a; }' +
    '.pe-item { outline: 2px dashed rgba(255,226,163,0.55); outline-offset: 3px; }' +
    '.pe-sel { outline: 3px solid #ffe27a; outline-offset: 4px; }' +
    'body.padedit #t-btns .tb, body.padedit #t-menu, body.padedit #t-stick { display: block !important; }';
  document.head.appendChild(st);
};
PadEditor.prototype.load = function () {
  try { var s = localStorage.getItem(this.key); return s ? JSON.parse(s) : null; } catch (e) { return null; }
};
PadEditor.prototype.save = function () {
  try { if (this.lay) localStorage.setItem(this.key, JSON.stringify(this.lay)); else localStorage.removeItem(this.key); } catch (e) {}
};
PadEditor.prototype.$ = function (id) { return document.getElementById(id); };

// put every control where the layout says (the saved one, or the one being edited)
PadEditor.prototype.apply = function () {
  var L = this.editing ? this.work : this.lay;
  for (var i = 0; i < this.ids.length; i++) {
    var el = this.$(this.ids[i]); if (!el) continue;
    if (L && L.items && L.items[this.ids[i]]) this.place(el, L.items[this.ids[i]]); else this.clear(el);
  }
  if (this.alphaEl) this.alphaEl.style.opacity = L && L.alpha ? L.alpha : '';
};
PadEditor.prototype.place = function (el, it) {
  var W = window.innerWidth, H = window.innerHeight, sz = Math.round(it.s * H), s = el.style;
  s.position = 'fixed'; s.left = Math.round(it.x * W - sz / 2) + 'px'; s.top = Math.round(it.y * H - sz / 2) + 'px';
  s.width = s.height = sz + 'px'; s.right = s.bottom = 'auto'; s.margin = '0';
  s.minWidth = s.minHeight = s.maxWidth = s.maxHeight = 'none';
};
PadEditor.prototype.clear = function (el) {
  var s = el.style;
  s.position = s.left = s.top = s.width = s.height = s.right = s.bottom = s.margin = '';
  s.minWidth = s.minHeight = s.maxWidth = s.maxHeight = '';
};
// where the controls are now (from the stylesheet or the saved layout)
PadEditor.prototype.snapshot = function () {
  var W = window.innerWidth, H = window.innerHeight, items = {};
  for (var i = 0; i < this.ids.length; i++) {
    var el = this.$(this.ids[i]); if (!el) continue;
    var r = el.getBoundingClientRect();
    if (!r.width) continue;
    items[this.ids[i]] = { x: (r.left + r.width / 2) / W, y: (r.top + r.height / 2) / H, s: r.width / H };
  }
  return items;
};
// the centre of a control's home place (for the floating stick of the touch controls)
PadEditor.prototype.home = function (id) {
  var it = this.lay && this.lay.items && this.lay.items[id];
  if (it) return { x: it.x * window.innerWidth, y: it.y * window.innerHeight };
  var el = this.$(id); if (!el) return null;
  var r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

// ------------------------------------------------------------ edit mode
PadEditor.prototype.start = function () {
  if (this.editing) return;
  if (this.onStart) this.onStart();
  document.body.classList.add('padedit');
  this.apply();
  this.work = { items: this.snapshot(), alpha: (this.lay && this.lay.alpha) || 1 };
  this.editing = true; this.sel = null; this.drag = null;
  this.apply();
  for (var i = 0; i < this.ids.length; i++) { var el = this.$(this.ids[i]); if (el) el.classList.add('pe-item'); }
  if (this.dim) { var d = document.createElement('div'); d.id = 'padedit-dim'; document.body.appendChild(d); }
  var bar = this.ui = document.createElement('div');
  bar.id = 'padedit-bar';
  document.body.appendChild(bar);
  this.renderBar();
  var self = this;
  this.h = {
    down: function (e) { self.down(e); }, move: function (e) { self.move(e); }, up: function (e) { self.up(e); }
  };
  window.addEventListener('pointerdown', this.h.down, true);
  window.addEventListener('pointermove', this.h.move, true);
  window.addEventListener('pointerup', this.h.up, true);
  window.addEventListener('pointercancel', this.h.up, true);
};
PadEditor.prototype.renderBar = function () {
  if (!this.ui || !this.work) return;
  var a = this.work.alpha, on = !!this.sel;
  this.ui.innerHTML = '<p>' + (on ? 'Drag to move · − / + to resize' : 'Drag a control to move it · tap one to resize it') + '</p>' +
    '<i>Size</i><span data-act="s-" class="' + (on ? '' : 'off') + '">−</span><span data-act="s+" class="' + (on ? '' : 'off') + '">+</span>' +
    (this.alphaEl ? '<i>See-through</i><span data-act="a-">−</span><span data-act="a+">+</span>' : '') +
    '<span data-act="reset">Reset</span><span data-act="done" class="go">✔ Done</span>';
};
PadEditor.prototype.itemAt = function (el) {
  while (el && el !== document.body) {
    if (el.id && this.ids.indexOf(el.id) >= 0) return el.id;
    el = el.parentNode;
  }
  return null;
};
PadEditor.prototype.down = function (e) {
  e.preventDefault(); e.stopPropagation();
  var t = e.target;
  if (this.ui && this.ui.contains(t)) {
    var act = t.getAttribute && t.getAttribute('data-act');
    if (act) this.act(act);
    return;
  }
  var id = this.itemAt(t);
  if (!id) { this.select(null); return; }
  var it = this.work.items[id];
  this.select(id);
  this.drag = { id: id, pid: e.pointerId, dx: e.clientX - it.x * window.innerWidth, dy: e.clientY - it.y * window.innerHeight };
};
PadEditor.prototype.move = function (e) {
  var d = this.drag; if (!d || e.pointerId !== d.pid) return;
  e.preventDefault();
  var it = this.work.items[d.id], W = window.innerWidth, H = window.innerHeight;
  it.x = (e.clientX - d.dx) / W; it.y = (e.clientY - d.dy) / H;
  this.keepIn(it);
  this.place(this.$(d.id), it);
  // the bar moves out of the way when a control is dragged under it
  if (this.ui) this.ui.className = it.y < 0.28 && Math.abs(it.x - 0.5) < 0.3 ? 'low' : '';
};
PadEditor.prototype.up = function (e) { if (this.drag && e.pointerId === this.drag.pid) this.drag = null; };
PadEditor.prototype.keepIn = function (it) {
  var W = window.innerWidth, H = window.innerHeight, hw = it.s * H / 2 / W, hh = it.s / 2;
  it.x = Math.max(hw, Math.min(1 - hw, it.x)); it.y = Math.max(hh, Math.min(1 - hh, it.y));
};
PadEditor.prototype.select = function (id) {
  if (this.sel) { var o = this.$(this.sel); if (o) o.classList.remove('pe-sel'); }
  this.sel = id;
  if (id) this.$(id).classList.add('pe-sel');
  this.renderBar();
};
PadEditor.prototype.act = function (act) {
  if ((act === 's-' || act === 's+') && this.sel) {
    var it = this.work.items[this.sel];
    it.s = Math.max(0.08, Math.min(0.75, it.s * (act === 's+' ? 1.12 : 1 / 1.12)));
    this.keepIn(it); this.place(this.$(this.sel), it);
  } else if (act === 'a-' || act === 'a+') {
    this.work.alpha = Math.max(0.25, Math.min(1, Math.round((this.work.alpha + (act === 'a+' ? 0.15 : -0.15)) * 100) / 100));
    if (this.alphaEl) this.alphaEl.style.opacity = this.work.alpha;
  } else if (act === 'reset') {
    this.lay = null; this.save();
    for (var i = 0; i < this.ids.length; i++) { var el = this.$(this.ids[i]); if (el) this.clear(el); }
    if (this.alphaEl) this.alphaEl.style.opacity = '';
    this.work = { items: this.snapshot(), alpha: 1 };
    this.apply();
  } else if (act === 'done') { this.finish(); return; }
};
PadEditor.prototype.finish = function () {
  this.lay = this.work; this.save();
  this.editing = false; this.work = null; this.drag = null;
  this.select(null);
  window.removeEventListener('pointerdown', this.h.down, true);
  window.removeEventListener('pointermove', this.h.move, true);
  window.removeEventListener('pointerup', this.h.up, true);
  window.removeEventListener('pointercancel', this.h.up, true);
  for (var i = 0; i < this.ids.length; i++) { var el = this.$(this.ids[i]); if (el) el.classList.remove('pe-item'); }
  if (this.ui) this.ui.parentNode.removeChild(this.ui); this.ui = null;
  var d = this.$('padedit-dim'); if (d) d.parentNode.removeChild(d);
  document.body.classList.remove('padedit');
  this.apply();
  if (this.onEnd) this.onEnd();
};
