// Zenith Chronicles – core gameplay: hero, monsters, bosses, waves, effects, HUD.
// Fixed 1280x720 canvas. Each level is one arena (its background loads once per level);
// monsters arrive in waves and the last wave is a boss.
var W = 1280, H = 720;

// ---------------------------------------------------------------- data
var LEVELS = [
  {
    name: 'Whispering Ruins', bg: 'forest',
    sheets: ['slime_blue', 'slime_green', 'mobs1'],
    floor: { top: 470, bot: 695, tl: 30, tr: 1250, bl: 20, br: 1260 },
    quest: 'Clear the slimes from the old forest ruins and defeat the King Slime.',
    waves: [
      [['slime', 3]],
      [['slime', 2], ['gslime', 2]],
      [['wolf', 2], ['bee', 2]],
      [['mushroom', 2], ['gslime', 2], ['wolf', 1]],
      [['kingslime', 1], ['slime', 2]]
    ]
  },
  {
    name: 'Sky Temple', bg: 'temple',
    sheets: ['slime_purple', 'mobs2', 'dragon'],
    floor: { top: 360, bot: 695, tl: 300, tr: 980, bl: 90, br: 1190 },
    quest: 'Climb to the Sky Temple and face the Ancient Dragon.',
    waves: [
      [['skeleton', 3]],
      [['skeleton', 2], ['archer', 2]],
      [['ghost', 2], ['bat', 2], ['pslime', 2]],
      [['golem', 1], ['archer', 2], ['skeleton', 1]],
      [['dragon', 1]]
    ]
  },
  {
    name: 'Frostfall Peaks', bg: 'snow',
    sheets: ['wind', 'frostgolem'],
    floor: { top: 485, bot: 695, tl: 40, tr: 1240, bl: 20, br: 1260 },
    quest: 'Brave the frozen pass and shatter the Frost Colossus.',
    waves: [
      [['wind', 3]],
      [['wind', 2], ['frostgolem', 1]],
      [['frostgolem', 2], ['wind', 2]],
      [['wind', 3], ['frostgolem', 2]],
      [['colossus', 1], ['wind', 2]]
    ]
  }
];

// face: which way the art looks (1 = right, -1 = left). ai: hop | melee | fly | ranged | king | dragon
var MOBS = {
  slime:    { name: 'Slime',        sheet: 'slime_blue',   slime: true, hp: 70,  atk: 22, def: 2,  spd: 80,  exp: 14, scale: 1.0, r: 34, ai: 'hop' },
  gslime:   { name: 'Poison Slime', sheet: 'slime_green',  slime: true, hp: 110, atk: 28, def: 4,  spd: 90,  exp: 20, scale: 1.05, r: 34, ai: 'hop' },
  pslime:   { name: 'Dark Slime',   sheet: 'slime_purple', slime: true, hp: 220, atk: 48, def: 10, spd: 100, exp: 40, scale: 1.1, r: 36, ai: 'hop' },
  wolf:     { name: 'Grey Wolf',    sheet: 'mobs1', img: 'wolf',     face: 1,  hp: 150, atk: 32, def: 6,  spd: 170, exp: 26, scale: 1.0,  r: 50, ai: 'melee' },
  bee:      { name: 'Stinger Bee',  sheet: 'mobs1', img: 'bee',      face: -1, hp: 80,  atk: 24, def: 2,  spd: 140, exp: 18, scale: 0.85, r: 32, ai: 'fly' },
  mushroom: { name: 'Shroomling',   sheet: 'mobs1', img: 'mushroom', face: -1, hp: 140, atk: 30, def: 8,  spd: 60,  exp: 22, scale: 0.95, r: 36, ai: 'melee' },
  kingslime:{ name: 'King Slime',   sheet: 'mobs1', img: 'kingslime', face: 1, hp: 1100, atk: 45, def: 8, spd: 90,  exp: 200, scale: 2.4, r: 95, ai: 'king', boss: true },
  skeleton: { name: 'Skeleton',     sheet: 'mobs2', img: 'skeleton', face: -1, hp: 230, atk: 46, def: 12, spd: 110, exp: 40, scale: 1.0, r: 44, ai: 'melee' },
  archer:   { name: 'Bone Archer',  sheet: 'mobs2', img: 'archer',   face: -1, hp: 170, atk: 40, def: 8,  spd: 100, exp: 40, scale: 1.0, r: 40, ai: 'ranged' },
  ghost:    { name: 'Wisp Ghost',   sheet: 'mobs2', img: 'ghost',    face: 1,  hp: 180, atk: 42, def: 20, spd: 90,  exp: 44, scale: 0.95, r: 40, ai: 'fly', ghost: true },
  bat:      { name: 'Imp Bat',      sheet: 'mobs2', img: 'bat',      face: 1,  hp: 150, atk: 40, def: 6,  spd: 170, exp: 36, scale: 0.9, r: 44, ai: 'fly' },
  golem:    { name: 'Stone Golem',  sheet: 'mobs2', img: 'golem',    face: -1, hp: 700, atk: 75, def: 25, spd: 55,  exp: 120, scale: 1.35, r: 66, ai: 'melee', heavy: true },
  dragon:   { name: 'Ancient Dragon', sheet: 'dragon', dragon: true, face: 1, hp: 4200, atk: 70, def: 18, spd: 85, exp: 800, scale: 2.5, r: 165, ai: 'dragon', boss: true },
  // animated monsters (sheets with idle / walk / attack / hurt / defeat)
  wind:     { name: 'Gale Spirit',  sheet: 'wind', anims: true, face: 1, hp: 300, atk: 52, def: 10, spd: 150, exp: 60, scale: 1.0, r: 42, ai: 'ranged', shot: 'gust' },
  frostgolem:{ name: 'Frost Golem', sheet: 'frostgolem', anims: true, face: 1, hp: 650, atk: 72, def: 24, spd: 62, exp: 120, scale: 1.0, r: 56, ai: 'melee', heavy: true, element: 'ice' },
  colossus: { name: 'Frost Colossus', sheet: 'frostgolem', anims: true, face: 1, hp: 6000, atk: 82, def: 22, spd: 72, exp: 1200, scale: 2.1, r: 120, ai: 'colossus', boss: true, element: 'ice' }
};

// Playable heroes. Equipment bonuses are already part of the stats. Each player picks one; both may pick the same hero.
var CLASSES = {
  zen: {
    name: 'Zen', title: 'Knight', sheet: 'hero', portraits: 'portraits', art: 'assets/ui/cs/zen_full.jpg', card: 'assets/ui/zen.jpg',
    base: { maxhp: 240, maxmp: 120, atk: 18, def: 2, spd: 100, crit: 0.05, acc: 0.92, eva: 0.05, resfire: 0.05, resice: 0.10 },
    grow: { maxhp: 55, maxmp: 14, atk: 7, def: 3 },
    weapon: 'sword', blurb: 'Sword knight. Three-hit combos up close, an ice wave and a ring of fire.',
    equip: [
      { name: 'Knight\'s Blade',   icon: 'eq0', bonus: { atk: 12, crit: 0.05 }, desc: 'A blade passed down through generations.' },
      { name: 'Steel Helm',       icon: 'eq1', bonus: { def: 4, maxhp: 30 },   desc: 'Dented, but it has never failed.' },
      { name: 'Crimson Scarf',    icon: 'eq2', bonus: { eva: 0.05, resfire: 0.05 }, desc: 'Woven with ember thread. It flutters even without wind.' },
      { name: 'Knight Cuirass',   icon: 'eq3', bonus: { def: 6, maxhp: 50 },   desc: 'Light plate worn by the old order of knights.' },
      { name: 'Iron Gauntlets',   icon: 'eq4', bonus: { atk: 4, acc: 0.03 },   desc: 'A steady grip for a steady blade.' },
      { name: 'Swift Greaves',    icon: 'eq5', bonus: { spd: 10, eva: 0.02 },  desc: 'Boots that seem to know the way.' }
    ],
    skills: {
      sk1: { name: 'Crescent Slash', mp: 18, cd: 1.0, mult: 1.7, icon: 'assets/ui/ctl_sk1.png', desc: 'A frozen crescent wave that pierces every foe in a line.' },
      sk2: { name: 'Flame Burst',    mp: 35, cd: 4.0, mult: 2.4, icon: 'assets/ui/ctl_sk2.png', desc: 'A ring of fire bursts out around Zen, knocking foes back.' }
    },
    list: [
      { key: 'sk1', icon: 'assets/ui/cs/sk0.png' },
      { key: 'sk2', icon: 'assets/ui/ctl_sk2.png' },
      { name: 'Frost Vortex', icon: 'assets/ui/cs/sk1.png', locked: true, desc: 'A whirling storm of ice that drags foes into its centre.' },
      { name: 'Rising Valor', icon: 'assets/ui/cs/sk2.png', locked: true, desc: 'A battle cry that raises ATK for a short time.' },
      { name: 'Shadow Pact',  icon: 'assets/ui/cs/sk3.png', locked: true, desc: 'Borrow power from the shadows… at a price.' }
    ]
  },
  lyra: {
    name: 'Lyra', title: 'Arcanist', sheet: 'lyra', portraits: 'lyra_portraits', art: 'assets/ui/cs/lyra_full.jpg', card: 'assets/ui/lyra.jpg',
    base: { maxhp: 200, maxmp: 170, atk: 17, def: 1, spd: 104, crit: 0.08, acc: 0.95, eva: 0.07, resfire: 0.05, resice: 0.05 },
    grow: { maxhp: 45, maxmp: 20, atk: 7, def: 2 },
    weapon: 'staff', blurb: 'Battle mage. Magic bolts from range, a vortex that pulls foes in and a crystal storm.',
    equip: [
      { name: 'Wizard\'s Staff',   icon: 'leq0', bonus: { atk: 12, maxmp: 20 }, desc: 'A staff that channels ancient magic.' },
      { name: 'Arcane Hat',       icon: 'leq1', bonus: { maxmp: 20, resice: 0.05 }, desc: 'Wide-brimmed and humming with old spells.' },
      { name: 'Starweave Mantle', icon: 'leq2', bonus: { eva: 0.04, def: 2 }, desc: 'Threads of starlight turn aside a careless blow.' },
      { name: 'Mystic Robe',      icon: 'leq3', bonus: { def: 4, maxhp: 30 }, desc: 'Layered silk, warded against frost and flame.' },
      { name: 'Velvet Gloves',    icon: 'leq4', bonus: { acc: 0.03, crit: 0.03 }, desc: 'Steady fingers for precise spellwork.' },
      { name: 'Moonstep Boots',   icon: 'leq5', bonus: { spd: 8, eva: 0.02 }, desc: 'Light as a whisper on snow.' }
    ],
    skills: {
      sk1: { name: 'Arcane Vortex', mp: 22, cd: 1.6, mult: 0.55, icon: 'assets/ui/cs/lsk0.png', desc: 'A violet vortex that pulls foes into its centre and grinds them down.' },
      sk2: { name: 'Crystal Storm', mp: 38, cd: 4.0, mult: 2.3, icon: 'assets/ui/cs/lsk1.png', desc: 'Crystal shards erupt all around Lyra, throwing foes back.' }
    },
    list: [
      { key: 'sk1', icon: 'assets/ui/cs/lsk0.png' },
      { key: 'sk2', icon: 'assets/ui/cs/lsk1.png' },
      { name: 'Sun Sigil',      icon: 'assets/ui/cs/lsk2.png', locked: true, desc: 'A golden circle that heals allies standing inside it.' },
      { name: 'Shadow Familiar', icon: 'assets/ui/cs/lsk3.png', locked: true, desc: 'Summons a shade that fights at Lyra\'s side.' }
    ]
  }
};
var STAT_KEYS = ['cls', 'lvl', 'exp', 'next', 'maxhp', 'maxmp', 'atk', 'def', 'spd', 'crit', 'acc', 'eva', 'resfire', 'resice', 'potions'];
function heroSkills(h) { return CLASSES[(h && h.cls) || 'zen'].skills; }

// ---------------------------------------------------------------- helpers
function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }

var G = {
  level: null, levelIndex: 0,
  hero: null, heroes: [], enemies: [], shots: [], fx: [], texts: [], marks: [], drops: [],
  wave: 0, waveT: 0, spawnQueue: [], boss: null,
  shake: 0, hitStop: 0, banner: null, time: 0,
  onLevelClear: null, onGameOver: null,

  floorX: function (y) {
    var f = this.level.floor, t = clamp((y - f.top) / (f.bot - f.top), 0, 1);
    return [lerp(f.tl, f.bl, t), lerp(f.tr, f.br, t)];
  },
  depthScale: function (y) {
    if (this.level.town) return 0.8;     // top-down town: no perspective scaling
    var f = this.level.floor;
    return 0.8 + 0.3 * clamp((y - f.top) / (f.bot - f.top), 0, 1);
  },
  clampFloor: function (e) {
    if (this.level.town) { Town.constrain(e); return; }
    var f = this.level.floor;
    e.y = clamp(e.y, f.top, f.bot);
    var xr = this.floorX(e.y);
    e.x = clamp(e.x, xr[0], xr[1]);
  },

  newHero: function (cls, lvl) {
    var C = CLASSES[cls || 'zen'], h = { cls: cls || 'zen', lvl: 1, exp: 0, next: 60, potions: 3, cd1: 0, cd2: 0, potCd: 0 };
    for (var k in C.base) h[k] = C.base[k];
    C.equip.forEach(function (it) { for (var b in it.bonus) h[b] += it.bonus[b]; });
    while (h.lvl < (lvl || 1)) this.levelUp(h);
    h.hp = h.maxhp; h.mp = h.maxmp;
    return h;
  },
  levelUp: function (h) {
    var g = CLASSES[h.cls].grow;
    h.lvl++;
    h.next = Math.round(60 * Math.pow(h.lvl, 1.55));
    h.maxhp += g.maxhp; h.maxmp += g.maxmp; h.atk += g.atk; h.def += g.def;
    h.crit = Math.min(0.3, h.crit + 0.01);
    h.spd += 2; h.acc = Math.min(0.99, h.acc + 0.005); h.eva = Math.min(0.25, h.eva + 0.005);
  },
  // same player, other hero: keeps level, EXP and potions
  switchClass: function (h, cls) {
    var n = this.newHero(cls, h.lvl), keep = ['x', 'y', 'face', 'slot', 'inp', 'potions', 'exp'];
    keep.forEach(function (k) { n[k] = h[k]; });
    n.hp = Math.max(1, Math.round(n.maxhp * h.hp / h.maxhp)); n.mp = Math.round(n.maxmp * h.mp / h.maxmp);
    this.resetHero(n);
    var i = this.heroes.indexOf(h); if (i >= 0) this.heroes[i] = n;
    if (this.hero === h) this.hero = n;
    this.addFx('star', n.x, n.y - 60, 1.0, 0.5);
    return n;
  },
  resetHero: function (h) {
    h.state = 'idle'; h.t = 0; h.anim = 0; h.inv = 0; h.combo = 0; h.queued = false; h.hitDone = false; h.air = false;
    h.cd1 = h.cd2 = h.potCd = 0; h.reviveT = 0;
  },
  // stats -> a hero standing at x, y for player `slot`
  placeHero: function (stats, slot, x, y, face) {
    var h = JSON.parse(JSON.stringify(stats));
    if (!h.cls) h.cls = 'zen';
    h.slot = slot; h.inp = Input.pl[slot];
    h.x = x; h.y = y; h.face = face || 1;
    this.resetHero(h);
    h.hp = h.maxhp; h.mp = h.maxmp;
    return h;
  },
  placeAll: function (statsList, x, y, face) {
    var self = this;
    this.heroes = statsList.map(function (st, i) { return self.placeHero(st, st.slot || 0, x + (i ? -70 * (face || 1) : 0), y + (i ? 30 : 0), face); });
    this.hero = this.heroes[0];
    this.heroes.forEach(function (h) { self.clampFloor(h); });
  },
  // player 2 drops in (or comes back) next to player 1
  addPlayer: function (slot, stats) {
    if (this.heroFor(slot) || !this.level) return null;
    var p1 = this.heroes[0];
    var h = this.placeHero(stats, slot, p1 ? p1.x - 70 * p1.face : W / 2, p1 ? p1.y + 20 : 560, p1 ? p1.face : 1);
    this.clampFloor(h);
    this.heroes.push(h);
    this.heroes.sort(function (a, b) { return a.slot - b.slot; });
    this.addFx('star', h.x, h.y - 60, 1.0, 0.6);
    this.text(h.x, h.y - 150, 'Player ' + (slot + 1) + ' joined!', '#ffe27a', 26, 1.4);
    return h;
  },
  removePlayer: function (slot) {
    var h = this.heroFor(slot);
    if (!h || this.heroes.length < 2) return null;
    this.heroes.splice(this.heroes.indexOf(h), 1);
    this.hero = this.heroes[0];
    return h;
  },
  heroFor: function (slot) { for (var i = 0; i < this.heroes.length; i++) if (this.heroes[i].slot === slot) return this.heroes[i]; return null; },
  alive: function () { return this.heroes.filter(function (h) { return h.state !== 'dead'; }); },
  nearestHero: function (x, y) {
    var best = null, bd = 1e9;
    for (var i = 0; i < this.heroes.length; i++) {
      var h = this.heroes[i]; if (h.state === 'dead') continue;
      var d = Math.abs(h.x - x) + Math.abs(h.y - y) * 1.5;
      if (d < bd) { bd = d; best = h; }
    }
    return best || this.heroes[0];
  },
  // active skills grow with the hero: level 1, then +1 every 3 hero levels (+12% damage each)
  skillLevel: function (h) { return 1 + Math.floor(((h || this.hero).lvl - 1) / 3); },
  skillMult: function (key, h) { h = h || this.hero; return heroSkills(h)[key].mult * (1 + 0.12 * (this.skillLevel(h) - 1)); },

  startLevel: function (i, statsList) {
    this.levelIndex = i;
    this.level = LEVELS[i];
    var f = this.level.floor;
    this.placeAll(statsList, W / 2, (f.top + f.bot) / 2 + 40, 1);
    this.enemies = []; this.shots = []; this.fx = []; this.texts = []; this.marks = []; this.drops = [];
    this.wave = -1; this.waveT = 1.2; this.spawnQueue = []; this.boss = null;
    this.kills = 0; this.time = 0; this.done = false; this.ghosts = []; this.overSent = false;
    this.showBanner(this.level.name, 'Level ' + (i + 1));
  },

  // the town hub: no monsters, villagers to talk to, exits to the levels
  startTown: function (statsList, spawn) {
    this.levelIndex = -1;
    this.level = Town.level;
    this.placeAll(statsList, spawn.x, spawn.y, spawn.face || 1);
    this.enemies = []; this.shots = []; this.fx = []; this.texts = []; this.marks = []; this.drops = []; this.ghosts = [];
    this.wave = -1; this.spawnQueue = []; this.boss = null; this.kills = 0; this.time = 0; this.done = true; this.clearT = 0;
    this.overSent = false;
    this.showBanner('Zenithia Town', 'A quiet town below the Sky Temple');
    Town.enter();
  },

  showBanner: function (title, sub) { this.banner = { title: title, sub: sub || '', t: 2.2 }; },

  // ------------------------------------------------------------ waves
  updateWaves: function (dt) {
    if (this.done) {
      if (this.clearT > 0) { this.clearT -= dt; if (this.clearT <= 0 && this.onLevelClear) this.onLevelClear(); }
      return;
    }
    if (this.spawnQueue.length) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawn(this.spawnQueue.shift()); this.spawnT = 0.45; }
      return;
    }
    var alive = 0;
    for (var i = 0; i < this.enemies.length; i++) if (this.enemies[i].state !== 'dead') alive++;
    if (alive > 0) return;
    this.waveT -= dt;
    if (this.waveT > 0) return;
    this.wave++;
    var waves = this.level.waves;
    if (this.wave >= waves.length) {
      this.done = true;
      this.showBanner('Area Cleared!', this.level.name);
      Sfx.play('level');
      this.clearT = 2.4;
      return;
    }
    var w = waves[this.wave], q = [];
    w.forEach(function (p) { for (var n = 0; n < p[1]; n++) q.push(p[0]); });
    this.spawnQueue = q; this.spawnT = 0.6; this.waveT = 1.6;
    var isBoss = this.wave === waves.length - 1;
    if (isBoss) { this.showBanner('Boss: ' + MOBS[q[0]].name, 'Final wave'); Sfx.play('warn'); }
    else this.showBanner('Wave ' + (this.wave + 1) + ' / ' + waves.length);
  },

  spawn: function (type) {
    var d = MOBS[type], f = this.level.floor;
    var side = Math.random() < 0.5 ? -1 : 1;
    var y = rand(f.top + 20, f.bot - 10);
    if (d.boss) { side = this.heroes[0].x < W / 2 ? 1 : -1; y = (f.top + f.bot) / 2; }
    var xr = this.floorX(y);
    var hp = Math.round(d.hp * (this.heroes.length > 1 ? (d.boss ? 1.7 : 1.4) : 1));   // tougher with two players
    var e = {
      type: type, d: d, hp: hp, maxhp: hp,
      x: side < 0 ? xr[0] - 60 : xr[1] + 60, y: y, face: -side,
      state: 'enter', t: 0, anim: Math.random() * 5, flash: 0, kx: 0, cd: rand(0.5, 1.5),
      hitDone: false, hover: 0, act: null, summonT: 8
    };
    if (d.boss) this.boss = e;
    this.enemies.push(e);
  },

  // ------------------------------------------------------------ hero
  // updates this.hero (the caller sets it); its player's controls are h.inp
  updateHero: function (dt) {
    var h = this.hero, P = h.inp, lyra = h.cls === 'lyra';
    h.t += dt; h.anim += dt;
    h.px = h.x; h.py = h.y;
    h.inv = Math.max(0, h.inv - dt);
    h.cd1 = Math.max(0, h.cd1 - dt); h.cd2 = Math.max(0, h.cd2 - dt); h.potCd = Math.max(0, h.potCd - dt);
    if (h.state !== 'dead') h.mp = Math.min(h.maxmp, h.mp + (lyra ? 6 : 4) * dt);

    var free = h.state === 'idle' || h.state === 'walk';
    if (h.state === 'dead') {
      // with a partner still standing, a fallen hero gets back up after a while
      if (this.alive().length) {
        h.reviveT = (h.reviveT || 0) + dt;
        if (h.reviveT > 8) {
          this.resetHero(h); h.hp = Math.round(h.maxhp * 0.5); h.inv = 2;
          this.text(h.x, h.y - 150, 'Back on my feet!', '#9fe8ff', 26); this.addFx('star', h.x, h.y - 60, 1.0, 0.6); Sfx.play('potion');
        }
      }
      return;
    }

    if (P.pressed('pot')) this.usePotion();

    // dash (no cooldown): cancels walking, jumping and the recovery of attacks/skills; jump: from standing or walking
    var canDash = free || h.state === 'jump' || h.state === 'dash' && h.t > 0.12 || ((h.state === 'attack' || h.state === 'sk1' || h.state === 'sk2') && h.hitDone);
    if (P.pressed('dash') && canDash) { this.heroDash(); free = false; }
    else if (P.pressed('jump') && free) { h.state = 'jump'; h.t = 0; h.anim = 0; Sfx.play('jump'); free = false; }

    if (this.level.town && free && P.pressed('atk') && Town.tryTalk()) { Input.clear(); free = false; }

    if (h.state === 'dash') {
      h.x += h.dvx * dt; h.y += h.dvy * dt;
      h.ghostT = (h.ghostT || 0) - dt;
      if (h.ghostT <= 0) { h.ghostT = 0.035; this.ghosts.push({ x: h.x, y: h.y, face: h.face, life: 0.22, sheet: CLASSES[h.cls].sheet }); }
      if (h.t > 0.22) { h.state = 'idle'; h.anim = 0; }
    } else if (h.state === 'jump') {
      var jx = P.x, jy = P.y;
      var jsp = 250 * (h.spd / 110) * this.depthScale(h.y);
      h.x += jx * jsp * dt; h.y += jy * jsp * 0.65 * dt;
      if (Math.abs(jx) > 0.1) h.face = jx > 0 ? 1 : -1;
      h.air = h.t > 0.08 && h.t < 0.52;    // airborne: ground attacks pass underneath
      if (h.t > 0.6) { h.state = 'idle'; h.anim = 0; h.air = false; this.addFx('splash', h.x, h.y + 4, 0.35, 0.25); }
    }

    if (free) {
      var mx = P.x, my = P.y, m = Math.sqrt(mx * mx + my * my);
      if (m > 0.15) {
        var sp = 270 * (h.spd / 110) * this.depthScale(h.y);
        h.x += mx * sp * dt; h.y += my * sp * 0.65 * dt;
        if (Math.abs(mx) > 0.1) h.face = mx > 0 ? 1 : -1;
        if (h.state !== 'walk') { h.state = 'walk'; h.anim = 0; }
        h.run = m > 0.8;
      } else if (h.state !== 'idle') { h.state = 'idle'; h.anim = 0; }

      if (P.pressed('atk')) this.heroAttack(0);
      else if (P.pressed('sk1')) this.heroSkill1();
      else if (P.pressed('sk2')) this.heroSkill2();
    } else if (h.state === 'attack') {
      var dur = h.combo === 2 ? 0.38 : 0.28;
      if (P.pressed('atk') && h.t > dur * 0.3) h.queued = true;
      if (P.pressed('sk1')) h.queuedSkill = 'sk1';
      if (P.pressed('sk2')) h.queuedSkill = 'sk2';
      if (!lyra && h.t < dur * 0.5) h.x += h.face * 120 * dt;
      if (!h.hitDone && h.t >= dur * 0.4) {
        h.hitDone = true;
        var mult = [1, 1.1, 1.6][h.combo];
        if (lyra) this.lyraBolt(h, h.combo);
        else { this.meleeHit(h, 120 + (h.combo === 2 ? 30 : 0), 45, mult, h.combo === 2 ? 260 : 120); Sfx.play('swing'); }
      }
      if (h.t >= dur) {
        if (h.queuedSkill) { var s = h.queuedSkill; h.queuedSkill = null; h.state = 'idle'; if (s === 'sk1') this.heroSkill1(); else this.heroSkill2(); }
        else if (h.queued && h.combo < 2) this.heroAttack(h.combo + 1);
        else { h.state = 'idle'; h.anim = 0; }
      }
    } else if (h.state === 'sk1') {
      if (!h.hitDone && h.t > 0.12) {
        h.hitDone = true;
        if (lyra) {
          // Arcane Vortex: appears ahead of Lyra, pulls foes in and hits them over and over
          this.shots.push({ kind: 'vortex', x: h.x + h.face * 230, y: h.y, vx: h.face * 60, life: 1.5, team: 'hero', owner: h,
            dmg: this.skillMult('sk1', h), hit: [], tick: 0, scale: 1.0, area: true });
          Sfx.play('fire');
        } else {
          this.shots.push({ kind: 'crescent', x: h.x + h.face * 60, y: h.y, vx: h.face * 950, life: 0.8, team: 'hero', owner: h,
            dmg: this.skillMult('sk1', h), hit: [], scale: 0.9 });
          Sfx.play('slash');
        }
      }
      if (h.t > 0.35) { h.state = 'idle'; h.anim = 0; }
    } else if (h.state === 'sk2') {
      if (!h.hitDone && h.t > 0.28) {
        h.hitDone = true;
        if (lyra) this.crystalStorm(h); else this.flameBurst(h);
      }
      if (h.t > 0.65) { h.state = 'idle'; h.anim = 0; }
    } else if (h.state === 'hurt') {
      h.x += h.kx * dt; h.kx *= 0.88;
      if (h.t > (h.down ? 0.9 : 0.32)) { h.state = 'idle'; h.anim = 0; }
    }
    this.clampFloor(h);
  },

  heroDash: function () {
    var h = this.hero, P = h.inp, dx = P.x, dy = P.y, m = Math.sqrt(dx * dx + dy * dy);
    if (m < 0.3) { dx = h.face; dy = 0; m = 1; }
    dx /= m; dy /= m;
    if (Math.abs(dx) > 0.1) h.face = dx > 0 ? 1 : -1;
    var sp = 950 * (h.spd / 110);
    h.dvx = dx * sp; h.dvy = dy * sp * 0.6;
    h.state = 'dash'; h.t = 0; h.air = false; h.ghostT = 0; h.queued = false; h.queuedSkill = null;
    Sfx.play('dash');
  },

  heroAttack: function (c) {
    var h = this.hero;
    h.state = 'attack'; h.combo = c; h.t = 0; h.queued = false; h.hitDone = false;
    if (Math.abs(h.inp.x) > 0.3) h.face = h.inp.x > 0 ? 1 : -1;
  },
  heroSkill1: function () {
    var h = this.hero, s = heroSkills(h).sk1;
    if (h.cd1 > 0 || h.mp < s.mp) { this.noMp(h.mp < s.mp); return; }
    h.mp -= s.mp; h.cd1 = s.cd; h.state = 'sk1'; h.t = 0; h.hitDone = false;
    if (Math.abs(h.inp.x) > 0.3) h.face = h.inp.x > 0 ? 1 : -1;
  },
  heroSkill2: function () {
    var h = this.hero, s = heroSkills(h).sk2;
    if (h.cd2 > 0 || h.mp < s.mp) { this.noMp(h.mp < s.mp); return; }
    h.mp -= s.mp; h.cd2 = s.cd; h.state = 'sk2'; h.t = 0; h.hitDone = false;
    Sfx.play('select');
  },
  // Lyra's staff: magic bolts; the third hit of the combo is a wide piercing arc
  lyraBolt: function (h, combo) {
    if (combo === 2) {
      this.shots.push({ kind: 'arc', x: h.x + h.face * 70, y: h.y, vx: h.face * 820, life: 0.55, team: 'hero', owner: h, dmg: 1.5, hit: [], scale: 0.75, pierce: true });
      Sfx.play('slash');
    } else {
      this.shots.push({ kind: 'orb', x: h.x + h.face * 60, y: h.y, vx: h.face * 900, life: 0.7, team: 'hero', owner: h, dmg: 0.95, hit: [], scale: 0.32 });
      Sfx.play('swing');
    }
  },
  crystalStorm: function (h) {
    Sfx.play('slash'); this.shake = 0.3;
    for (var i = 0; i < 10; i++) {
      var a = i / 10 * Math.PI * 2;
      this.fx.push({ sheet: 'lyra_fx', anim: 'crystals', x: h.x, y: h.y, vx: Math.cos(a) * 460, vy: Math.sin(a) * 200,
        life: 0.5, max: 0.5, scale: 0.45, flip: Math.cos(a) < 0, grow: 0.3 });
    }
    this.fx.push({ sheet: 'lyra_fx', anim: 'circle', x: h.x, y: h.y + 40, vx: 0, vy: 0, life: 0.6, max: 0.6, scale: 1.2, grow: 0.6 });
    var R = 250;
    for (var j = 0; j < this.enemies.length; j++) {
      var e = this.enemies[j]; if (e.state === 'dead' || e.state === 'enter') continue;
      var dx = e.x - h.x, dy = (e.y - h.y) * 2;
      if (Math.sqrt(dx * dx + dy * dy) < R + e.d.r) this.damageEnemy(e, this.skillMult('sk2', h), dx >= 0 ? 1 : -1, 380, true);
    }
  },
  noMp: function (isMp) {
    var h = this.hero;
    if (isMp) this.text(h.x, h.y - 140, 'Not enough MP', '#7fb6ff', 18);
  },
  usePotion: function () {
    var h = this.hero;
    if (h.potions <= 0 || h.potCd > 0 || h.hp >= h.maxhp || h.state === 'dead') return;
    h.potions--; h.potCd = 1;
    var heal = Math.round(h.maxhp * 0.45);
    h.hp = Math.min(h.maxhp, h.hp + heal);
    this.text(h.x, h.y - 130, '+' + heal, '#6dff8a', 30);
    this.addFx('star', h.x, h.y - 60, 0.7, 0.5);
    Sfx.play('potion');
  },
  flameBurst: function (h) {
    Sfx.play('fire'); this.shake = 0.35;
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2;
      this.fx.push({ sheet: 'fx', anim: 'flame', x: h.x, y: h.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 180,
        life: 0.55, max: 0.55, scale: 0.55, flip: Math.cos(a) < 0, grow: 0.4 });
    }
    this.addFx('spikes', h.x, h.y + 5, 1.1, 0.5);
    var R = 240;
    for (var j = 0; j < this.enemies.length; j++) {
      var e = this.enemies[j]; if (e.state === 'dead' || e.state === 'enter') continue;
      var dx = e.x - h.x, dy = (e.y - h.y) * 2;
      if (Math.sqrt(dx * dx + dy * dy) < R + e.d.r) this.damageEnemy(e, this.skillMult('sk2', h), dx >= 0 ? 1 : -1, 380, true);
    }
  },

  // hero melee hit check in front of the hero
  meleeHit: function (h, range, depth, mult, knock) {
    var any = false;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i]; if (e.state === 'dead' || e.state === 'enter') continue;
      var dx = (e.x - h.x) * h.face, dy = Math.abs(e.y - h.y);
      if (dx > -30 && dx < range + e.d.r && dy < depth + e.d.r * 0.35) {
        this.damageEnemy(e, mult, h.face, knock, false); any = true;
      }
    }
    if (any) this.hitStop = 0.05;
  },

  damageEnemy: function (e, mult, dir, knock, sure) {
    var h = this.hero;
    if (!sure && Math.random() > h.acc) {   // ACC: plain sword swings can miss
      this.text(e.x, e.y - this.enemyHeight(e) - 10, 'MISS', '#d8d8d8', 22);
      return;
    }
    var crit = Math.random() < h.crit;
    var dmg = Math.max(1, Math.round(h.atk * mult * rand(0.9, 1.1) * (crit ? 1.8 : 1) - e.d.def * 0.5));
    e.hp -= dmg; e.flash = 0.15;
    if (!e.d.boss && !e.d.heavy) { e.kx = dir * knock; if (e.state !== 'attack') { e.state = 'hurt'; e.t = 0; } }
    else e.kx = dir * knock * 0.15;
    this.text(e.x + rand(-15, 15), e.y - this.enemyHeight(e) - 10, (crit ? 'CRIT ' : '') + dmg, crit ? '#ffd23c' : '#ffffff', crit ? 34 : 26);
    this.addFx('star', e.x + rand(-20, 20), e.y - this.enemyHeight(e) * 0.5, crit ? 0.6 : 0.4, 0.22);
    Sfx.play(crit ? 'crit' : 'hit');
    if (crit) this.shake = Math.max(this.shake, 0.15);
    if (e.hp <= 0) this.killEnemy(e);
  },

  killEnemy: function (e) {
    e.hp = 0; e.state = 'dead'; e.t = 0; this.kills++;
    Sfx.play('die');
    this.gainExp(e.d.exp);
    if (e.type === 'kingslime') {           // the king bursts into slimes
      for (var i = 0; i < 3; i++) {
        var s = this.spawnAt('slime', e.x + rand(-80, 80), e.y + rand(-30, 30));
        s.state = 'hurt'; s.t = 0; s.kx = rand(-300, 300);
      }
      this.shake = 0.5;
    }
    if (e.d.boss) { this.shake = 0.8; this.boss = null; Sfx.play('boom'); }
    if (!e.d.boss && Math.random() < 0.14) this.drops.push({ x: e.x, y: e.y, t: 0 });
  },

  spawnAt: function (type, x, y) {
    var d = MOBS[type];
    var e = { type: type, d: d, hp: d.hp, maxhp: d.hp, x: x, y: y, face: -1, state: 'chase', t: 0, anim: 0,
      flash: 0, kx: 0, cd: 1, hitDone: false, hover: 0 };
    this.clampFloor(e);
    this.enemies.push(e);
    return e;
  },

  // every player gets the full EXP of each kill
  gainExp: function (n) {
    for (var i = 0; i < this.heroes.length; i++) {
      var h = this.heroes[i];
      h.exp += n;
      this.text(h.x, h.y - 150, '+' + n + ' EXP', '#ffe27a', 20);
      while (h.exp >= h.next) {
        h.exp -= h.next; this.levelUp(h);
        h.hp = h.maxhp; h.mp = h.maxmp;
        this.text(h.x, h.y - 180, 'LEVEL UP!  Lv ' + h.lvl, '#ffd23c', 36, 1.6);
        this.addFx('spikes', h.x, h.y, 1.0, 0.6);
        Sfx.play('level');
      }
    }
  },

  // kind: 'meteor' (from above: jumping does not help) or 'air' (flying monster)
  hurtHero: function (raw, fromX, knockdown, element, kind) {
    var h = this.hero;
    if (h.inv > 0 || h.state === 'dead') return;
    if (h.state === 'dash' || (h.air && kind !== 'meteor' && kind !== 'air')) {
      if (!h.evadeT || this.time - h.evadeT > 0.4) { this.text(h.x, h.y - 140, 'Evade!', '#9fe8ff', 26); h.evadeT = this.time; }
      return;
    }
    if (Math.random() < h.eva) {            // EVA: dodge
      h.inv = 0.35;
      this.text(h.x, h.y - 130, 'Dodge!', '#bfe9ff', 24);
      return;
    }
    if (element === 'fire') raw *= 1 - h.resfire;
    if (element === 'ice') raw *= 1 - h.resice;
    var dmg = Math.max(1, Math.round(raw * rand(0.9, 1.1) - h.def * 0.6));
    h.hp -= dmg; h.inv = knockdown ? 1.3 : 0.8;
    this.text(h.x, h.y - 130, '-' + dmg, '#ff5a5a', 30);
    this.shake = Math.max(this.shake, knockdown ? 0.4 : 0.2);
    Sfx.play('hurt');
    Net.send({ m: 'buzz', ms: knockdown ? 120 : 50 }, h.slot);
    if (h.slot === 0 && typeof TouchPad !== 'undefined') TouchPad.buzz(knockdown ? 120 : 50);
    if (h.hp <= 0) {
      h.hp = 0; h.state = 'dead'; h.t = 0; h.anim = 0; h.reviveT = 0;
      if (this.heroes.length > 1 && this.alive().length) this.text(h.x, h.y - 160, CLASSES[h.cls].name + ' is down!', '#ff9a7a', 26, 1.5);
      return;
    }
    h.state = 'hurt'; h.t = 0; h.down = !!knockdown;
    h.kx = (h.x < fromX ? -1 : 1) * (knockdown ? 420 : 220);
  },

  // ------------------------------------------------------------ enemies
  enemyHeight: function (e) {
    var anim = e.d.slime || e.d.dragon || e.d.anims ? 'idle' : e.d.img;
    return Assets.size(e.d.sheet, anim).h * e.d.scale * this.depthScale(e.y);
  },

  updateEnemy: function (e, dt) {
    e.tgtT = (e.tgtT || 0) - dt;
    if (e.tgtT <= 0 || !e.tgt || e.tgt.state === 'dead' || this.heroes.indexOf(e.tgt) < 0) { e.tgt = this.nearestHero(e.x, e.y); e.tgtT = rand(0.8, 1.4); }
    this.hero = e.tgt;      // hero-targeting helpers below work on this.hero
    var h = this.hero, d = e.d;
    e.t += dt; e.anim += dt; e.flash = Math.max(0, e.flash - dt);
    if (e.state === 'dead') return;
    e.x += e.kx * dt; e.kx *= Math.pow(0.02, dt);
    var dx = h.x - e.x, dy = h.y - e.y, adx = Math.abs(dx);
    var sp = d.spd * this.depthScale(e.y);

    if (e.state === 'enter') {          // walk in from the edge of the screen
      e.x += e.face * sp * 1.2 * dt;
      var xr = this.floorX(e.y);
      if (e.x > xr[0] + 40 && e.x < xr[1] - 40) { e.state = 'chase'; e.t = 0; }
      return;
    }
    if (e.state === 'hurt') { if (e.t > 0.3) { e.state = 'chase'; e.t = 0; } this.clampFloor(e); return; }

    if (d.ai === 'king') return this.updateKing(e, dt, dx, dy);
    if (d.ai === 'dragon') return this.updateDragon(e, dt, dx, dy);
    if (d.ai === 'colossus') return this.updateColossus(e, dt, dx, dy);

    if (e.state === 'chase') {
      e.cd -= dt;
      if (Math.abs(dx) > 5) e.face = dx > 0 ? 1 : -1;
      var reach = 60 + d.r;
      if (d.ai === 'ranged') {
        // keep distance, line up vertically, shoot
        var want = adx < 320 ? -1 : adx > 520 ? 1 : 0;
        e.x += Math.sign(dx) * want * sp * dt;
        e.y += clamp(dy, -1, 1) * sp * 0.7 * dt;
        if (e.cd <= 0 && Math.abs(dy) < 40 && adx < 700) { e.state = 'windup'; e.t = 0; }
      } else {
        var tx = h.x - Math.sign(dx || 1) * (reach - 10);
        var mvx = tx - e.x, mvy = dy;
        var len = Math.sqrt(mvx * mvx + mvy * mvy) || 1;
        var hop = d.ai === 'hop' ? (Math.sin(e.anim * 7) > -0.2 ? 1 : 0.15) : 1;
        if (len > 8) { e.x += mvx / len * sp * hop * dt; e.y += mvy / len * sp * 0.7 * hop * dt; }
        if (e.cd <= 0 && adx < reach + 10 && Math.abs(dy) < 30 + d.r * 0.3) { e.state = 'windup'; e.t = 0; }
      }
    } else if (e.state === 'windup') {
      if (e.t > (d.heavy ? 0.7 : 0.45)) { e.state = 'attack'; e.t = 0; e.hitDone = false; }
    } else if (e.state === 'attack') {
      if (d.ai === 'ranged') {
        if (!e.hitDone) {
          e.hitDone = true;
          this.shots.push({ kind: d.shot || 'arrow', x: e.x + e.face * 30, y: e.y, vx: e.face * (d.shot ? 440 : 520), life: 1.8, team: 'enemy', dmg: d.atk, hit: [] });
          Sfx.play('swing');
        }
      } else {
        if (e.t < 0.18) e.x += e.face * (d.ai === 'fly' ? 420 : 260) * dt;
        if (!e.hitDone && e.t > 0.1) {
          e.hitDone = true;
          var ddx = (h.x - e.x) * e.face;
          for (var hi = 0; hi < this.heroes.length; hi++) {     // a swing hits every hero in reach
            this.hero = this.heroes[hi]; h = this.hero; ddx = (h.x - e.x) * e.face;
            if (ddx > -20 && ddx < d.r + 70 && Math.abs(h.y - e.y) < 30 + d.r * 0.35) this.hurtHero(d.atk, e.x, d.heavy, d.element, d.ai === 'fly' ? 'air' : null);
          }
          if (d.heavy) { this.shake = 0.3; Sfx.play('boom'); }
        }
      }
      if (e.t > 0.3) { e.state = 'chase'; e.t = 0; e.cd = rand(1.0, 2.0) * (d.heavy ? 1.5 : 1); }
    }
    this.clampFloor(e);
  },

  // King Slime: big hops toward the hero, landing slam, calls more slimes
  updateKing: function (e, dt, dx, dy) {
    var h = this.hero;
    e.face = dx > 0 ? 1 : -1;
    e.summonT -= dt;
    if (e.state === 'chase') {
      e.cd -= dt;
      if (e.cd <= 0) {
        e.state = 'hop'; e.t = 0;
        e.sx = e.x; e.sy = e.y;
        e.tx = clamp(h.x + rand(-40, 40), 0, W); e.ty = h.y;
        this.marks.push({ x: e.tx, y: e.ty, rx: 170, ry: 60, life: 0.9, max: 0.9, color: '255,80,60' });
      }
      if (e.summonT <= 0) {
        e.summonT = 9;
        var n = 0; for (var i = 0; i < this.enemies.length; i++) if (this.enemies[i].type === 'slime' && this.enemies[i].state !== 'dead') n++;
        if (n < 4) { this.spawn('slime'); this.spawn('slime'); this.text(e.x, e.y - 260, 'Rise, my children!', '#ffd23c', 24); }
      }
    } else if (e.state === 'hop') {
      var T = 0.9, k = Math.min(1, e.t / T);
      e.x = lerp(e.sx, e.tx, k); e.y = lerp(e.sy, e.ty, k);
      e.hover = Math.sin(k * Math.PI) * 200;
      if (k >= 1) {
        e.hover = 0; e.state = 'chase'; e.t = 0; e.cd = e.hp < e.maxhp * 0.5 ? 0.9 : 1.5;
        this.shake = 0.4; Sfx.play('boom');
        this.addFx('splash', e.x, e.y + 10, 1.4, 0.45);
        var ddx = h.x - e.x, ddy = (h.y - e.y) * 2.6;
        if (Math.sqrt(ddx * ddx + ddy * ddy) < 190) this.hurtHero(e.d.atk * 1.3, e.x, true);
      }
    }
    this.clampFloor(e);
  },

  // Ancient Dragon: claw up close, fire breath down a line, meteors on the hero's position
  updateDragon: function (e, dt, dx, dy) {
    var h = this.hero, d = e.d, adx = Math.abs(dx);
    var enraged = e.hp < e.maxhp * 0.5;
    if (e.state === 'chase') {
      e.act = 'walk';
      e.face = dx > 0 ? 1 : -1;
      e.cd -= dt * (enraged ? 1.4 : 1);
      var want = 230;
      if (adx > want) e.x += Math.sign(dx) * d.spd * dt;
      e.y += clamp(dy, -1, 1) * d.spd * 0.6 * dt;
      if (e.cd <= 0) {
        var r = Math.random();
        if (adx < 330 && Math.abs(dy) < 90 && r < 0.55) this.dragonDo(e, 'claw');
        else if (r < 0.75 || adx > 600) this.dragonDo(e, 'fire');
        else this.dragonDo(e, 'meteor');
      }
    } else {
      var a = e.state;
      if (a === 'claw') {
        if (!e.hitDone && e.t > 0.55) {
          e.hitDone = true; Sfx.play('swing');
          var ddx = (h.x - e.x) * e.face;
          if (ddx > 0 && ddx < 330 && Math.abs(h.y - e.y) < 90) this.hurtHero(d.atk, e.x, true);
        }
        if (e.t > 1.0) this.dragonIdle(e, enraged);
      } else if (a === 'fire') {
        if (e.t > 0.9 && e.t < 2.3) {
          e.tick = (e.tick || 0) - dt;
          if (e.tick <= 0) {
            e.tick = 0.22;
            var fx = (h.x - e.x) * e.face;
            if (fx > 80 && fx < 680 && Math.abs(h.y - e.y) < 70) this.hurtHero(d.atk * 0.6, e.x, false, 'fire');
          }
          if (!e.fireSnd) { e.fireSnd = true; Sfx.play('fire'); }
        }
        if (e.t > 2.5) this.dragonIdle(e, enraged);
      } else if (a === 'meteor') {
        if (!e.hitDone && e.t > 0.8) {
          e.hitDone = true;
          var n = enraged ? 7 : 5;
          for (var i = 0; i < n; i++) {
            var px = i === 0 ? h.x : h.x + rand(-380, 380), py = i === 0 ? h.y : rand(this.level.floor.top, this.level.floor.bot);
            var delay = 1.1 + i * 0.18;
            this.marks.push({ x: px, y: py, rx: 85, ry: 30, life: delay, max: delay, color: '170,80,255', meteor: true });
          }
        }
        if (e.t > 1.6) this.dragonIdle(e, enraged);
      }
    }
    this.clampFloor(e);
  },
  dragonDo: function (e, a) {
    e.state = a; e.t = 0; e.hitDone = false; e.fireSnd = false; e.tick = 0;
    if (a === 'fire') {
      Sfx.play('roar');
      this.marks.push({ x: e.x + e.face * 380, y: e.y, rx: 300, ry: 55, life: 0.9, max: 0.9, color: '255,120,40' });
    }
    if (a === 'meteor') { Sfx.play('roar'); this.shake = 0.5; }
  },
  // Frost Colossus: heavy punch, ice spikes erupting under the heroes (jump them), shard volleys, calls gale spirits
  updateColossus: function (e, dt, dx, dy) {
    var h = this.hero, d = e.d, adx = Math.abs(dx), enraged = e.hp < e.maxhp * 0.5;
    e.summonT -= dt;
    if (e.state === 'chase') {
      e.face = dx > 0 ? 1 : -1;
      e.cd -= dt * (enraged ? 1.4 : 1);
      if (adx > 200) e.x += Math.sign(dx) * d.spd * dt;
      e.y += clamp(dy, -1, 1) * d.spd * 0.6 * dt;
      if (e.summonT <= 0) {
        e.summonT = 12;
        var n = 0; for (var i = 0; i < this.enemies.length; i++) if (this.enemies[i].type === 'wind' && this.enemies[i].state !== 'dead') n++;
        if (n < 3) { this.spawn('wind'); this.spawn('wind'); this.text(e.x, e.y - 300, 'Winds of the peak, rise!', '#bfe9ff', 24); }
      }
      if (e.cd <= 0) {
        var r = Math.random();
        if (adx < 300 && Math.abs(dy) < 90 && r < 0.5) this.colossusDo(e, 'punch');
        else if (r < 0.75) this.colossusDo(e, 'spikes');
        else this.colossusDo(e, 'shards');
      }
    } else if (e.state === 'punch') {
      if (e.t < 0.6) e.act = 0; else e.act = 1;
      if (!e.hitDone && e.t > 0.6) {
        e.hitDone = true; Sfx.play('boom'); this.shake = 0.35;
        for (var hi = 0; hi < this.heroes.length; hi++) {
          this.hero = this.heroes[hi]; var hx = (this.hero.x - e.x) * e.face;
          if (hx > -20 && hx < 320 && Math.abs(this.hero.y - e.y) < 95) this.hurtHero(d.atk, e.x, true, 'ice');
        }
      }
      if (e.t > 1.1) this.colossusIdle(e, enraged);
    } else if (e.state === 'spikes') {
      if (!e.hitDone && e.t > 0.5) {
        e.hitDone = true;
        var targets = this.alive(), k = enraged ? 3 : 2;
        for (var ti = 0; ti < targets.length; ti++) {
          var t = targets[ti];
          for (var j = 0; j < k; j++) {
            var delay = 0.9 + j * 0.35;
            this.marks.push({ x: j === 0 ? t.x : t.x + rand(-160, 160), y: j === 0 ? t.y : clamp(t.y + rand(-50, 50), this.level.floor.top, this.level.floor.bot),
              rx: 95, ry: 34, life: delay, max: delay, color: '120,200,255', spikes: true });
          }
        }
        Sfx.play('warn');
      }
      if (e.t > 1.3) this.colossusIdle(e, enraged);
    } else if (e.state === 'shards') {
      if (!e.hitDone && e.t > 0.55) {
        e.hitDone = true; Sfx.play('slash');
        for (var q = -1; q <= 1; q++) this.shots.push({ kind: 'shard', x: e.x + e.face * 120, y: e.y + q * 6, vx: e.face * 560, vy: q * 70, life: 2.0, team: 'enemy', dmg: d.atk * 0.8, hit: [], element: 'ice' });
      }
      if (e.t > 1.0) this.colossusIdle(e, enraged);
    }
    this.clampFloor(e);
  },
  colossusDo: function (e, a) { e.state = a; e.t = 0; e.hitDone = false; if (a !== 'punch') { Sfx.play('roar'); this.shake = 0.25; } },
  colossusIdle: function (e, enraged) { e.state = 'chase'; e.t = 0; e.cd = enraged ? rand(0.8, 1.3) : rand(1.3, 2.0); },
  dragonIdle: function (e, enraged) { e.state = 'chase'; e.t = 0; e.cd = enraged ? rand(0.8, 1.4) : rand(1.4, 2.2); },

  // ------------------------------------------------------------ shots, effects
  updateShots: function (dt) {
    var hs = this.heroes;
    for (var i = this.shots.length - 1; i >= 0; i--) {
      var s = this.shots[i];
      s.x += s.vx * dt; s.y += (s.vy || 0) * dt; s.life -= dt;
      if (s.team === 'hero') {
        this.hero = hs.indexOf(s.owner) >= 0 ? s.owner : hs[0];   // damage uses the caster's stats
        if (s.area) {
          // vortex: pull everything nearby to the centre, hit every 0.25 s
          s.vx *= Math.pow(0.2, dt); s.tick -= dt;
          var hitNow = s.tick <= 0; if (hitNow) s.tick = 0.25;
          for (var v = 0; v < this.enemies.length; v++) {
            var ev = this.enemies[v]; if (ev.state === 'dead' || ev.state === 'enter') continue;
            var vx = s.x - ev.x, vy = s.y - ev.y, vd = Math.sqrt(vx * vx + vy * vy * 4);
            if (vd < 230 + ev.d.r) {
              if (!ev.d.boss && !ev.d.heavy && vd > 20) { ev.x += vx / vd * 260 * dt; ev.y += vy / vd * 120 * dt; }
              if (hitNow) this.damageEnemy(ev, s.dmg, vx < 0 ? 1 : -1, 0, true);
            }
          }
        } else {
          for (var j = 0; j < this.enemies.length; j++) {
            var e = this.enemies[j];
            if (e.state === 'dead' || e.state === 'enter' || s.hit.indexOf(e) >= 0) continue;
            if (Math.abs(e.x - s.x) < 50 + e.d.r * 0.6 && Math.abs(e.y - s.y) < 50 + e.d.r * 0.3) {
              s.hit.push(e); this.damageEnemy(e, s.dmg, s.vx > 0 ? 1 : -1, s.kind === 'orb' ? 90 : 200, s.kind !== 'orb');
              if (s.kind === 'orb') { s.life = 0; this.fx.push({ sheet: 'lyra_fx', anim: 'burst', x: s.x, y: s.y - 50, life: 0.25, max: 0.25, scale: 0.4 }); break; }
            }
          }
        }
      } else {
        for (var hi = 0; hi < hs.length; hi++) {
          var h = hs[hi];
          if (h.state !== 'dead' && Math.abs(h.x - s.x) < 34 && Math.abs(h.y - s.y) < 36) {
            this.hero = h; this.hurtHero(s.dmg, s.x - s.vx, false, s.element); if (h.state !== 'dash' && !h.air) s.life = 0;
          }
        }
      }
      if (s.life <= 0 || s.x < -100 || s.x > W + 100) this.shots.splice(i, 1);
    }
    // telegraph marks (meteors and ice spikes land when their mark runs out)
    for (var m = this.marks.length - 1; m >= 0; m--) {
      var k = this.marks[m]; k.life -= dt;
      if (k.life <= 0) {
        if (k.meteor || k.spikes) {
          if (k.meteor) {
            this.addFx('swirl', k.x, k.y, 0.8, 0.4);
            this.fx.push({ sheet: 'fx', anim: 'meteor', x: k.x, y: k.y, vx: 0, vy: 0, life: 0.35, max: 0.35, scale: 1.4 });
          } else this.fx.push({ sheet: 'frostgolem', anim: 'spikes', x: k.x, y: k.y + 10, vx: 0, vy: 0, life: 0.5, max: 0.5, scale: 0.9 });
          this.shake = Math.max(this.shake, 0.25); Sfx.play('boom');
          for (var mh = 0; mh < hs.length; mh++) {
            var hh = hs[mh], ddx = hh.x - k.x, ddy = (hh.y - k.y) * 2.8;
            if (Math.sqrt(ddx * ddx + ddy * ddy) < k.rx + 15) {
              this.hero = hh;
              if (k.meteor) this.hurtHero(MOBS.dragon.atk * 1.1, k.x, true, null, 'meteor');
              else this.hurtHero(MOBS.colossus.atk * 0.9, k.x, true, 'ice');     // spikes come from the ground: jump them
            }
          }
        }
        this.marks.splice(m, 1);
      }
    }
    // potion pickups (whoever walks over it)
    for (var p = this.drops.length - 1; p >= 0; p--) {
      var dr = this.drops[p], got = null; dr.t += dt;
      for (var ph = 0; ph < hs.length; ph++) if (hs[ph].state !== 'dead' && Math.abs(dr.x - hs[ph].x) < 45 && Math.abs(dr.y - hs[ph].y) < 35) got = hs[ph];
      if (got) {
        got.potions = Math.min(9, got.potions + 1); this.drops.splice(p, 1);
        this.text(got.x, got.y - 130, 'Potion +1', '#ff8fb0', 22); Sfx.play('potion');
      } else if (dr.t > 14) this.drops.splice(p, 1);
    }
    for (var f = this.fx.length - 1; f >= 0; f--) {
      var x = this.fx[f]; x.life -= dt; x.x += (x.vx || 0) * dt; x.y += (x.vy || 0) * dt;
      if (x.grow) x.scale += x.grow * dt;
      if (x.life <= 0) this.fx.splice(f, 1);
    }
    for (var gi = this.ghosts.length - 1; gi >= 0; gi--) { this.ghosts[gi].life -= dt; if (this.ghosts[gi].life <= 0) this.ghosts.splice(gi, 1); }
    for (var t = this.texts.length - 1; t >= 0; t--) {
      var tx = this.texts[t]; tx.life -= dt; tx.y -= 40 * dt;
      if (tx.life <= 0) this.texts.splice(t, 1);
    }
    for (var q = this.enemies.length - 1; q >= 0; q--) {
      var en = this.enemies[q];
      if (en.state === 'dead' && en.t > (en.d.boss ? 2.0 : 0.8)) this.enemies.splice(q, 1);
    }
  },

  addFx: function (anim, x, y, scale, life) {
    this.fx.push({ sheet: 'fx', anim: anim, x: x, y: y, vx: 0, vy: 0, life: life, max: life, scale: scale });
  },
  text: function (x, y, s, color, size, life) {
    this.texts.push({ x: x, y: y, s: s, color: color, size: size || 24, life: life || 0.9, max: life || 0.9 });
  },

  // light separation so monsters don't stack on one spot
  separate: function () {
    var es = this.enemies;
    for (var i = 0; i < es.length; i++) for (var j = i + 1; j < es.length; j++) {
      var a = es[i], b = es[j];
      if (a.state === 'dead' || b.state === 'dead' || a.d.boss || b.d.boss) continue;
      var dx = b.x - a.x, dy = (b.y - a.y) * 2, d2 = dx * dx + dy * dy, min = (a.d.r + b.d.r) * 0.8;
      if (d2 < min * min && d2 > 0.01) {
        var d = Math.sqrt(d2), push = (min - d) * 0.5 / d;
        a.x -= dx * push * 0.5; b.x += dx * push * 0.5; a.y -= dy * push * 0.15; b.y += dy * push * 0.15;
      }
    }
  },

  update: function (dt) {
    this.time += dt;
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    this.shake = Math.max(0, this.shake - dt);
    if (this.hitStop > 0) { this.hitStop -= dt; return; }
    for (var hi = 0; hi < this.heroes.length; hi++) { this.hero = this.heroes[hi]; this.updateHero(dt); }
    for (var i = 0; i < this.enemies.length; i++) this.updateEnemy(this.enemies[i], dt);
    this.separate();
    this.updateShots(dt);
    this.hero = this.heroes[0];
    if (this.level.town) Town.update(dt); else this.updateWaves(dt);
    // everyone down: game over
    if (!this.level.town && !this.alive().length) {
      this.overT = (this.overT || 0) + dt;
      if (this.overT > 2.2 && !this.overSent) { this.overSent = true; if (this.onGameOver) this.onGameOver(); }
    } else this.overT = 0;
  },

  // ------------------------------------------------------------ drawing
  draw: function (ctx) {
    ctx.save();
    if (this.shake > 0) ctx.translate(rand(-1, 1) * this.shake * 14, rand(-1, 1) * this.shake * 10);
    var bg = Assets.images.bg;
    if (bg) ctx.drawImage(bg, -10, -10, W + 20, H + 20);

    // telegraphs on the ground
    for (var m = 0; m < this.marks.length; m++) {
      var k = this.marks[m], p = 1 - k.life / k.max;
      ctx.fillStyle = 'rgba(' + k.color + ',' + (0.15 + 0.25 * p) + ')';
      ctx.strokeStyle = 'rgba(' + k.color + ',0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(k.x, k.y, k.rx, k.ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(k.x, k.y, k.rx * p, k.ry * p, 0, 0, Math.PI * 2); ctx.fill();
    }
    // potions on the ground
    var pot = Assets.images.ctl_pot;
    for (var q = 0; q < this.drops.length; q++) {
      var dr = this.drops[q], bob = Math.sin(dr.t * 5) * 5;
      if (dr.t > 11 && Math.floor(dr.t * 8) % 2) continue;
      this.circleImg(ctx, pot, dr.x, dr.y - 24 + bob, 22);
    }

    // depth-sorted actors
    var list = this.heroes.concat(this.enemies);
    list.sort(function (a, b) { return a.y - b.y; });
    for (var gi = 0; gi < this.ghosts.length; gi++) {   // dash afterimages
      var gh = this.ghosts[gi];
      Assets.draw(ctx, gh.sheet || 'hero', 'run', 2, gh.x, gh.y, gh.face < 0, this.depthScale(gh.y), gh.life * 2);
    }
    for (var i = 0; i < list.length; i++) {
      if (list[i].inp) this.drawHero(ctx, list[i]); else this.drawEnemy(ctx, list[i]);
    }
    // shots
    for (var s = 0; s < this.shots.length; s++) {
      var sh = this.shots[s];
      var fade = Math.min(1, sh.life * 3);
      if (sh.kind === 'crescent') Assets.draw(ctx, 'fx', 'crescent', 0, sh.x, sh.y - 20, sh.vx < 0, sh.scale, fade);
      else if (sh.kind === 'orb') Assets.draw(ctx, 'lyra_fx', 'orb', 0, sh.x, sh.y - 40, false, sh.scale, fade);
      else if (sh.kind === 'arc') Assets.draw(ctx, 'lyra_fx', 'crescent', 0, sh.x, sh.y - 10, sh.vx < 0, sh.scale, fade);
      else if (sh.kind === 'vortex') {
        ctx.save(); ctx.translate(sh.x, sh.y - 30); ctx.scale(1, 0.55); ctx.rotate(-this.time * 9);
        Assets.draw(ctx, 'lyra_fx', 'vortex', 0, 0, 60, false, 1.4, Math.min(1, sh.life * 2)); ctx.restore();
      }
      else if (sh.kind === 'gust') Assets.draw(ctx, 'wind', 'gust', 0, sh.x, sh.y - 20, sh.vx > 0, 0.8, fade);
      else if (sh.kind === 'shard') Assets.draw(ctx, 'frostgolem', 'shard', 0, sh.x, sh.y - 40, sh.vx < 0, 0.8, fade);
      else { // arrow
        ctx.strokeStyle = '#f3e6c8'; ctx.lineWidth = 4; ctx.beginPath();
        ctx.moveTo(sh.x - Math.sign(sh.vx) * 30, sh.y - 55); ctx.lineTo(sh.x, sh.y - 55); ctx.stroke();
        ctx.fillStyle = '#9aa'; ctx.beginPath(); ctx.arc(sh.x, sh.y - 55, 5, 0, 7); ctx.fill();
      }
    }
    // effects
    for (var f = 0; f < this.fx.length; f++) {
      var x = this.fx[f];
      Assets.draw(ctx, x.sheet, x.anim, 0, x.x, x.y, x.flip, x.scale, Math.min(1, x.life / x.max * 1.5));
    }
    // floating text
    ctx.textAlign = 'center';
    for (var t = 0; t < this.texts.length; t++) {
      var tx = this.texts[t];
      ctx.globalAlpha = Math.min(1, tx.life / tx.max * 2);
      ctx.font = 'bold ' + tx.size + 'px Georgia, serif';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,15,5,0.9)';
      ctx.strokeText(tx.s, tx.x, tx.y); ctx.fillStyle = tx.color; ctx.fillText(tx.s, tx.x, tx.y);
    }
    ctx.globalAlpha = 1;
    if (this.level.town) Town.draw(ctx);
    ctx.restore();
    this.drawHud(ctx);
  },

  shadow: function (ctx, x, y, w) {
    ctx.fillStyle = 'rgba(40,30,10,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  },

  drawHero: function (ctx, h) {
    var s = this.depthScale(h.y), anim = 'idle', idx = 0, ly = h.cls === 'lyra', sheet = CLASSES[h.cls].sheet;
    if (this.heroes.length > 1 && h.state !== 'dead') {       // player marker
      ctx.fillStyle = h.slot === 0 ? 'rgba(255,210,80,0.9)' : 'rgba(120,200,255,0.9)';
      ctx.beginPath(); ctx.ellipse(h.x, h.y + 2, 44 * s, 12 * s, 0, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = ctx.fillStyle; ctx.stroke();
    }
    if (h.inv > 0 && h.state !== 'hurt' && h.state !== 'dead' && Math.floor(h.inv * 14) % 2) return;
    switch (h.state) {
      case 'idle': anim = 'idle'; idx = Math.floor(h.anim * 6) % 5; break;
      case 'walk':
        anim = h.run ? 'run' : 'walk';
        idx = Math.floor(h.anim * (h.run ? 12 : 10)) % (h.run ? 5 : ly ? 7 : 6); break;
      case 'attack':
        var dur = h.combo === 2 ? 0.38 : 0.28, k = Math.min(1, h.t / dur);
        anim = 'attack';
        idx = ly ? [[1, 2], [3, 4], [4, 5]][h.combo][k < 0.45 ? 0 : 1] : h.combo * 2 + (k < 0.45 ? 0 : 1); break;
      case 'sk1': anim = 'attack'; idx = ly ? (h.t < 0.12 ? 3 : 4) : (h.t < 0.12 ? 2 : 3); break;
      case 'sk2': anim = 'skill'; idx = h.t < 0.28 ? 0 : (ly && h.t > 0.45 ? 2 : 1); break;
      case 'hurt':
        anim = 'hurt';
        idx = ly ? (h.down ? (h.t < 0.3 ? 1 : 2) : (h.t < 0.15 ? 0 : 1)) : (h.down ? (h.t < 0.3 ? 2 : 3) : (h.t < 0.15 ? 0 : 1)); break;
      case 'dead': anim = 'death'; idx = Math.min(ly ? 3 : 2, Math.floor(h.t * 3)); break;
      case 'jump': anim = 'jump'; idx = Math.min(5, Math.floor(h.t / 0.6 * 6)); break;
      case 'dash': anim = 'run'; idx = 2; break;
    }
    Assets.draw(ctx, sheet, anim, idx, h.x, h.y, h.face < 0, s, h.state === 'dead' && this.heroes.length > 1 ? 0.75 : 1);
    if (h.state === 'dead' && this.heroes.length > 1 && this.alive().length) {   // revive countdown
      var left = Math.max(0, 8 - (h.reviveT || 0));
      ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,15,5,0.9)';
      var tx = 'Back in ' + Math.ceil(left) + 's';
      ctx.strokeText(tx, h.x, h.y - 120); ctx.fillStyle = '#9fe8ff'; ctx.fillText(tx, h.x, h.y - 120);
    }
  },

  drawEnemy: function (ctx, e) {
    var d = e.d, s = this.depthScale(e.y) * d.scale, alpha = 1;
    if (e.state === 'dead') alpha = 1 - e.t / (d.boss ? 2.0 : 0.8);
    if (e.state === 'enter') alpha = Math.min(1, e.t * 3 + 0.3);
    if (d.ghost) alpha *= 0.55 + 0.3 * Math.sin(e.anim * 3);
    if (e.flash > 0 && Math.floor(e.flash * 40) % 2) alpha *= 0.35;
    var y = e.y, flip;

    if (d.slime) {
      var anim = 'walk', idx = Math.floor(e.anim * 8) % 4;
      if (e.state === 'dead') { anim = 'defeat'; idx = Math.min(2, Math.floor(e.t * 5)); alpha = Math.min(1, alpha * 2); }
      else if (e.state === 'hurt') { anim = 'hurt'; idx = e.t < 0.15 ? 0 : 1; }
      else if (e.state === 'windup') { anim = 'jump'; idx = 0; }
      else if (e.state === 'attack') { anim = 'jump'; idx = 2; y -= 25; }
      else if (e.state === 'chase') { anim = 'jump'; idx = Math.floor(e.anim * 7) % 5; }
      flip = e.face < 0;  // slime art faces right-ish
      Assets.draw(ctx, d.sheet, anim, idx, e.x, y, flip, s, alpha);
    } else if (d.anims) {
      // animated monsters (Frostfall): idle / walk / attack / hurt / defeat frames
      var an = 'walk', fi = Math.floor(e.anim * 8);
      if (e.state === 'dead') { an = 'defeat'; fi = Math.min(Assets.frames(d.sheet, 'defeat') - 1, Math.floor(e.t / (d.boss ? 2.0 : 0.8) * Assets.frames(d.sheet, 'defeat'))); alpha = Math.min(1, alpha * 2.5); }
      else if (e.state === 'hurt' || (d.boss && e.flash > 0 && e.state === 'chase')) { an = 'hurt'; fi = 0; }
      else if (e.state === 'windup' || e.state === 'spikes' || e.state === 'shards') { an = d.sheet === 'wind' ? 'spin' : 'idle'; fi = Math.floor(e.anim * 12); }
      else if (e.state === 'attack' || e.state === 'punch') { an = 'attack'; fi = e.state === 'punch' ? (e.t < 0.6 ? 0 : 1) : Math.floor(e.t * 10); }
      else if (e.state === 'enter' || e.state === 'chase') { an = d.sheet === 'wind' ? 'idle' : 'walk'; fi = Math.floor(e.anim * (d.sheet === 'wind' ? 12 : 7)); }
      fi = fi % Assets.frames(d.sheet, an);
      if (d.sheet !== 'wind') this.shadow(ctx, e.x, e.y, d.r * this.depthScale(e.y) * 0.9);
      Assets.draw(ctx, d.sheet, an, fi, e.x, y, e.face !== d.face, s, alpha);
    } else if (d.dragon) {
      var a = 'idle', i = Math.floor(e.anim * 5) % 3;
      if (e.state === 'dead') { a = 'defeat'; i = Math.min(2, Math.floor(e.t * 2.5)); alpha = Math.min(1, alpha * 2.5); }
      else if (e.state === 'chase') { a = 'walk'; i = Math.floor(e.anim * 7) % 4; }
      else if (e.state === 'claw') { a = 'claw'; i = Math.min(4, Math.floor(e.t / 0.2)); }
      else if (e.state === 'fire') { if (e.t < 0.9) { a = 'roar'; i = Math.min(4, Math.floor(e.t / 0.18)); } else { a = 'fire'; i = 2 + Math.floor(e.t * 8) % 2; } }
      else if (e.state === 'meteor') { a = 'meteor'; i = Math.min(3, Math.floor(e.t / 0.35)); }
      if (e.flash > 0 && e.state === 'chase') { a = 'hurt'; i = 1; }
      Assets.draw(ctx, 'dragon', a, i, e.x, y, e.face < 0, s, alpha);
    } else {
      // static monster art, brought to life with bob / squash / lunge
      var sx = 1, sy = 1, lift = 0;
      if (d.ai === 'fly') lift = 45 + Math.sin(e.anim * 4) * 10;
      else if (e.state === 'chase') sy = 1 + Math.sin(e.anim * 12) * 0.04;
      if (e.state === 'windup') { sx = 1.08; sy = 0.92; }
      if (e.state === 'attack') { sx = 0.94; sy = 1.06; }
      if (d.ai === 'king') { lift = e.hover || 0; if (e.state === 'chase') { var w = Math.sin(e.anim * 5) * 0.06; sx = 1 + w; sy = 1 - w; } }
      if (e.state === 'dead') { sy = Math.max(0.1, 1 - e.t * 1.2); sx = 1 + e.t * 0.5; }
      this.shadow(ctx, e.x, e.y, d.r * this.depthScale(e.y) * (d.ai === 'king' ? 1.1 : 0.9) * (lift > 60 ? 0.7 : 1));
      flip = e.face !== d.face;
      ctx.save();
      ctx.translate(e.x, y - lift);
      ctx.scale(sx, sy);
      Assets.draw(ctx, d.sheet, d.img, 0, 0, 0, flip, s, alpha);
      ctx.restore();
    }
    // wind-up warning and small HP bar for regular monsters
    if (e.state === 'windup') {
      ctx.fillStyle = '#ffdf40'; ctx.font = 'bold 30px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - this.enemyHeight(e) - 14);
    }
    if (!d.boss && e.state !== 'dead' && e.hp < e.maxhp) {
      var bw = 60, bx = e.x - bw / 2, by = e.y + 8;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = '#e0413c'; ctx.fillRect(bx, by, bw * e.hp / e.maxhp, 5);
    }
  },

  circleImg: function (ctx, img, x, y, r) {
    if (!img) return;
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(img, x - r * 1.12, y - r * 1.12, r * 2.24, r * 2.24); ctx.restore();
  },

  bar: function (ctx, x, y, w, h, frac, color, label, text) {
    ctx.fillStyle = 'rgba(40,25,10,0.85)'; this.round(ctx, x, y, w, h, h / 2); ctx.fill();
    if (frac > 0) { ctx.fillStyle = color; this.round(ctx, x + 3, y + 3, (w - 6) * clamp(frac, 0, 1), h - 6, (h - 6) / 2); ctx.fill(); }
    ctx.font = 'bold ' + Math.round(h * 0.62) + 'px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText(text, x + w / 2, y + h * 0.72);
    if (label) { ctx.textAlign = 'right'; ctx.fillStyle = '#fff3d6'; ctx.fillText(label, x - 8, y + h * 0.72); }
  },
  round: function (ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  },

  drawHud: function (ctx) {
    var two = this.heroes.length > 1, self = this;
    this.heroes.forEach(function (hh, i) {
      ctx.save();
      if (two) { ctx.translate(i * 410, 0); ctx.scale(0.85, 0.85); }
      self.heroPanel(ctx, hh, two);
      ctx.restore();
    });
    var h = this.heroes[0];
    // area + wave (top right)
    ctx.textAlign = 'right'; ctx.font = 'bold 26px Georgia, serif'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,15,5,0.85)';
    var waveTxt = this.level.town ? Town.objective() : this.wave >= 0 ? 'Wave ' + Math.min(this.wave + 1, this.level.waves.length) + ' / ' + this.level.waves.length : '';
    ctx.strokeText(this.level.name, W - 30, 50); ctx.fillStyle = '#fff3d6'; ctx.fillText(this.level.name, W - 30, 50);
    ctx.font = '20px Georgia, serif'; ctx.strokeText(waveTxt, W - 30, 78); ctx.fillText(waveTxt, W - 30, 78);
    // phone link indicator
    var on = Net.isConnected();
    ctx.font = '16px Georgia, serif';
    var pt = on ? '● ' + Net.count() + ' phone' + (Net.count() > 1 ? 's' : '') + ' connected' + (Net.count() < 2 ? ' – a 2nd player can join' : '') : '● No phone – press Menu for the QR code';
    if (!(TouchPad.on && !on)) { ctx.strokeText(pt, W - 30, 104); ctx.fillStyle = on ? '#7dff9a' : '#ffb36b'; ctx.fillText(pt, W - 30, 104); }

    // skills + potions (bottom right), like the phone layout
    if (!Dialog.active && !TouchPad.on && !two) {   // hidden under the conversation box, when touch buttons show the same, and with 2 players
      var SK = heroSkills(h), ly = h.cls === 'lyra';
      this.skillIcon(ctx, Assets.images[ly ? 'lsk0' : 'ctl_sk1'], W - 230, H - 62, h.cd1 / SK.sk1.cd, h.mp < SK.sk1.mp, SK.sk1.mp);
      this.skillIcon(ctx, Assets.images[ly ? 'lsk1' : 'ctl_sk2'], W - 140, H - 62, h.cd2 / SK.sk2.cd, h.mp < SK.sk2.mp, SK.sk2.mp);
      this.skillIcon(ctx, Assets.images.ctl_pot, W - 320, H - 62, h.potCd, h.potions === 0, null);
      ctx.font = 'bold 22px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
      ctx.strokeText('x' + h.potions, W - 296, H - 30); ctx.fillText('x' + h.potions, W - 296, H - 30);
    }

    // boss bar
    var b = this.boss;
    if (b && b.state !== 'dead' && b.state !== 'enter') {
      var bw = 620, bx = (W - bw) / 2, by = 150;
      ctx.fillStyle = 'rgba(30,15,5,0.85)'; this.round(ctx, bx - 6, by - 6, bw + 12, 34, 10); ctx.fill();
      ctx.fillStyle = '#7a1a1a'; ctx.fillRect(bx, by, bw, 22);
      ctx.fillStyle = '#e8462f'; ctx.fillRect(bx, by, bw * b.hp / b.maxhp, 22);
      ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff3d6';
      ctx.fillText(b.d.name, W / 2, by - 12);
    }
    // banner
    if (this.banner) {
      var bn = this.banner, a = Math.min(1, bn.t * 2, (2.2 - bn.t) * 4);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(50,30,10,0.75)'; ctx.fillRect(0, H / 2 - 70, W, 120);
      ctx.fillStyle = '#c9a66b'; ctx.fillRect(0, H / 2 - 72, W, 3); ctx.fillRect(0, H / 2 + 49, W, 3);
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 54px Georgia, serif';
      ctx.fillText(bn.title, W / 2, H / 2 + 5);
      ctx.font = 'italic 24px Georgia, serif'; ctx.fillStyle = '#e8d3a8'; ctx.fillText(bn.sub, W / 2, H / 2 + 38);
      ctx.globalAlpha = 1;
    }
  },

  heroPanel: function (ctx, h, two) {
    var C = CLASSES[h.cls];
    ctx.fillStyle = 'rgba(60,40,20,0.78)'; this.round(ctx, 70, 22, 400, 112, 18); ctx.fill();
    ctx.strokeStyle = two ? (h.slot === 0 ? '#f3c64a' : '#78c8ff') : '#c9a66b'; ctx.lineWidth = 3; ctx.stroke();
    // portrait (changes with the hero's condition)
    var face = h.state === 'hurt' || h.state === 'dead' ? 1 : h.hp < h.maxhp * 0.3 ? 2 : 0;
    if (h.cls === 'lyra') face = h.state === 'hurt' || h.state === 'dead' ? 3 : h.hp < h.maxhp * 0.3 ? 2 : 0;
    ctx.save(); ctx.beginPath(); ctx.arc(80, 78, 62, 0, Math.PI * 2); ctx.fillStyle = '#3a2a18'; ctx.fill();
    ctx.clip(); Assets.draw(ctx, C.portraits, 'face', face, 80, h.cls === 'lyra' ? 146 : 150, false, h.cls === 'lyra' ? 1.0 : 0.95); ctx.restore();
    ctx.beginPath(); ctx.arc(80, 78, 62, 0, Math.PI * 2); ctx.strokeStyle = '#c9a66b'; ctx.lineWidth = 5; ctx.stroke();
    ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff3d6';
    ctx.fillText('Lv. ' + h.lvl, 160, 56);
    ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#e8d3a8'; ctx.fillText(C.name + (two ? '  · P' + (h.slot + 1) : ''), 260, 54);
    this.bar(ctx, 200, 68, 255, 26, h.hp / h.maxhp, '#e0413c', 'HP', Math.ceil(h.hp) + ' / ' + h.maxhp);
    this.bar(ctx, 200, 100, 255, 22, h.mp / h.maxmp, '#3b82e0', 'MP', Math.floor(h.mp) + ' / ' + h.maxmp);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(150, 128, 300, 5);
    ctx.fillStyle = '#ffcf4a'; ctx.fillRect(150, 128, 300 * h.exp / h.next, 5);
  },

  skillIcon: function (ctx, img, x, y, cdFrac, disabled, cost) {
    this.circleImg(ctx, img, x, y, 38);
    ctx.beginPath(); ctx.arc(x, y, 38, 0, Math.PI * 2); ctx.strokeStyle = '#c9a66b'; ctx.lineWidth = 4; ctx.stroke();
    if (disabled) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.arc(x, y, 38, 0, Math.PI * 2); ctx.fill(); }
    if (cdFrac > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.moveTo(x, y);
      ctx.arc(x, y, 38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, cdFrac)); ctx.closePath(); ctx.fill();
    }
    if (cost) {
      ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#bfe0ff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      ctx.strokeText(cost + ' MP', x, y + 56); ctx.fillText(cost + ' MP', x, y + 56);
    }
  }
};
