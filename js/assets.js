// Asset loading. TVs have little memory, so assets are split into:
//  - "core": hero, effects, portraits, HUD art (kept for the whole session)
//  - "level": the background and that level's monster sheets (loaded once when a level
//    starts, and released when it ends)
var Assets = {
  sheets: {},   // name -> { img, anims }
  images: {},   // key  -> Image
  levelKeys: [],

  image: function (key, url) {
    var self = this;
    if (this.images[key]) return Promise.resolve(this.images[key]);
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { self.images[key] = im; res(im); };
      im.onerror = function () { rej(new Error('Failed to load ' + url)); };
      im.src = url;
    });
  },

  sheet: function (name) {
    var self = this;
    if (this.sheets[name]) return Promise.resolve(this.sheets[name]);
    return Promise.all([
      this.image('sheet:' + name, 'assets/sprites/' + name + '.png'),
      fetch('assets/sprites/' + name + '.json').then(function (r) { return r.json(); })
    ]).then(function (r) {
      var s = { img: r[0], anims: r[1].anims };
      self.sheets[name] = s;
      return s;
    });
  },

  loadCore: function () {
    var ui = ['ctl_sk1', 'ctl_sk2', 'ctl_pot', 'potion', 'ctl_mpot', 'mpotion'];
    var jobs = ['hero', 'fx', 'portraits', 'lyra', 'lyra_portraits', 'lyra_fx', 'aelric', 'aelric_portraits', 'aelric_fx', 'darius', 'darius_portraits', 'darius_fx', 'nyx', 'nyx_portraits', 'nyx_fx'].map(this.sheet, this);
    for (var i = 0; i < ui.length; i++) jobs.push(this.image(ui[i], 'assets/ui/' + ui[i] + '.png'));
    // every skill icon (HUD buttons), keyed by its path
    for (var c in CLASSES) for (var id in CLASSES[c].skills) jobs.push(this.image(CLASSES[c].skills[id].icon, CLASSES[c].skills[id].icon));
    return Promise.all(jobs);
  },

  loadLevel: function (def) {
    this.releaseLevel();
    var self = this;
    var jobs = [];
    if (def.tiles) for (var t = 0; t < def.tiles; t++) jobs.push(this.image('bg' + t, 'assets/bg/' + def.bg + '_' + t + '.jpg'));   // side-scrolling strip
    else jobs.push(this.image('bg', 'assets/bg/' + def.bg + '.jpg'));
    def.sheets.forEach(function (n) { jobs.push(self.sheet(n)); self.levelKeys.push(n); });
    return Promise.all(jobs);
  },

  releaseLevel: function () {
    var self = this;
    this.levelKeys.forEach(function (n) {
      var s = self.sheets[n];
      if (s) { s.img.src = ''; delete self.sheets[n]; delete self.images['sheet:' + n]; }
    });
    this.levelKeys = [];
    for (var k in this.images) if (k === 'bg' || /^bg\d+$/.test(k)) { this.images[k].src = ''; delete this.images[k]; }
  },

  // Draw one frame. Frames are [sx, sy, w, h, anchorX, anchorY]; the anchor sits on (x, y).
  flash: 0,
  draw: function (ctx, sheetName, anim, index, x, y, flip, scale, alpha) {
    var s = this.sheets[sheetName]; if (!s) return;
    var fr = s.anims[anim]; if (!fr) return;
    var f = fr[Math.max(0, Math.min(fr.length - 1, index | 0))];
    ctx.save();
    if (alpha !== undefined && alpha < 1) ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(x, y);
    ctx.scale(flip ? -scale : scale, scale);
    ctx.drawImage(s.img, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]);
    if (this.flash > 0) {      // hit flash: the sprite drawn again on itself, added (much brighter)
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, this.flash * (alpha === undefined ? 1 : alpha));
      ctx.drawImage(s.img, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]);
    }
    ctx.restore();
  },

  frames: function (sheetName, anim) {
    var s = this.sheets[sheetName];
    return s && s.anims[anim] ? s.anims[anim].length : 1;
  },

  size: function (sheetName, anim) {
    var s = this.sheets[sheetName];
    var f = s && s.anims[anim] && s.anims[anim][0];
    return f ? { w: f[2], h: f[3] } : { w: 60, h: 60 };
  }
};
