// Loot (gear with rarities, gold) and saving.
//
// Gear: one piece per slot — 0 weapon, 1 head, 2 cloak, 3 body, 4 hands, 5 feet. A weapon belongs to one hero
// (sword, staff, bow, greatsword, daggers); the other slots fit every hero. An item is
//   { uid, slot, cls (weapons only), name, r (rarity 0-3), lv (item level), bonus: { stat: value } }
// and is drawn with the viewing hero's icon for its slot, framed in its rarity colour
// (`color` on the game screen, the darker `ink` on the parchment menus).
// The party shares one purse (G.gold) and one bag (G.bag).
var Loot = {
  RAR: [
    { name: 'Common',    color: '#e6dcc6', ink: '#4a3826', mult: 1.0,  extra: 0 },
    { name: 'Rare',      color: '#5aa8ff', ink: '#1d64c8', mult: 1.3,  extra: 1 },
    { name: 'Epic',      color: '#c070ff', ink: '#8a2fc8', mult: 1.65, extra: 2 },
    { name: 'Legendary', color: '#ffb02e', ink: '#b86a00', mult: 2.1,  extra: 3 }
  ],
  SLOTS: ['Weapon', 'Head', 'Cloak', 'Body', 'Hands', 'Feet'],
  BAG_MAX: 40,
  NOUN: {
    weapon: { zen: ['Sword', 'Blade', 'Longsword'], lyra: ['Staff', 'Rod', 'Wand'], aelric: ['Bow', 'Longbow', 'Recurve'], darius: ['Greatsword', 'Cleaver', 'Claymore'], nyx: ['Dagger', 'Kris', 'Stiletto'] },
    1: ['Helm', 'Hood', 'Circlet', 'Cap'], 2: ['Cloak', 'Mantle', 'Scarf', 'Cape'], 3: ['Armor', 'Tunic', 'Robe', 'Mail'],
    4: ['Gloves', 'Gauntlets', 'Grips', 'Bracers'], 5: ['Boots', 'Greaves', 'Treads', 'Sandals']
  },
  ADJ: [['Iron', 'Sturdy', 'Plain', 'Worn', 'Traveler\'s'], ['Gleaming', 'Runed', 'Swift', 'Hunter\'s', 'Silver'],
    ['Arcane', 'Stormforged', 'Shadow', 'Frostbound', 'Ember'], ['Dragonbone', 'Celestial', 'Voidborn', 'Sunforged', 'Zenith']],
  // main stats and possible extra stats per slot
  MAIN: [['atk'], ['def', 'maxhp'], ['eva', 'resfire'], ['def', 'maxhp'], ['atk', 'acc'], ['spd', 'eva']],
  EXTRA: [['crit', 'acc', 'maxmp'], ['maxmp', 'resice', 'resfire', 'eva'], ['def', 'maxhp', 'maxmp', 'resice'],
    ['resfire', 'resice', 'maxmp', 'atk'], ['crit', 'maxhp', 'atk'], ['def', 'maxhp', 'crit']],
  PCT: { crit: 1, acc: 1, eva: 1, resfire: 1, resice: 1 },
  uid: function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
  pick: function (a) { return a[Math.floor(Math.random() * a.length)]; },

  // value of one stat on an item of level lv; main stats are stronger than extras
  stat: function (k, slot, lv, main) {
    var f = 1 + 0.2 * (lv - 1);
    switch (k) {
      case 'atk': return Math.round((slot === 0 ? 12 : main ? 3.5 : 2.5) * f);
      case 'def': return Math.round((slot === 3 ? 6 : main ? 4 : 2) * f);
      case 'maxhp': return Math.round((slot === 3 ? 50 : main ? 30 : 22) * f);
      case 'maxmp': return Math.round(18 * f);
      case 'spd': return Math.min(18, Math.round(8 + lv * 0.5));
      case 'crit': return Math.min(0.10, 0.03 + 0.004 * lv);
      case 'acc': return Math.min(0.08, 0.03 + 0.003 * lv);
      case 'eva': return Math.min(0.07, (main ? 0.04 : 0.02) + 0.002 * lv);
      default: return Math.min(0.15, 0.05 + 0.005 * lv);    // resistances
    }
  },
  // a new item; cls: whose weapon it is (only for slot 0)
  make: function (slot, lv, r, cls) {
    lv = Math.max(1, Math.round(lv)); r = r || 0;
    var R = this.RAR[r], it = { uid: this.uid(), slot: slot, r: r, lv: lv, bonus: {} };
    if (slot === 0) it.cls = cls || 'zen';
    var self = this, scale = function (k, v) { return self.PCT[k] ? Math.round(v * (1 + (R.mult - 1) * 0.5) * 1000) / 1000 : Math.round(v * R.mult); };
    this.MAIN[slot].forEach(function (k) { it.bonus[k] = scale(k, self.stat(k, slot, lv, true)); });
    var pool = this.EXTRA[slot].filter(function (k) { return !it.bonus[k]; });
    for (var i = 0; i < R.extra && pool.length; i++) {
      var k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      it.bonus[k] = scale(k, this.stat(k, slot, lv, false));
    }
    var noun = slot === 0 ? this.pick(this.NOUN.weapon[it.cls]) : this.pick(this.NOUN[slot]);
    it.name = this.pick(this.ADJ[r]) + ' ' + noun;
    return it;
  },
  // a hero's starting gear piece (the named item from CLASSES[cls].equip)
  starter: function (cls, slot) {
    var e = CLASSES[cls].equip[slot], it = { uid: this.uid(), slot: slot, r: 0, lv: 1, bonus: JSON.parse(JSON.stringify(e.bonus)), name: e.name, desc: e.desc };
    if (slot === 0) it.cls = cls;
    return it;
  },
  rollRarity: function (luck) {
    var x = Math.random() / (luck || 1);
    return x < 0.006 ? 3 : x < 0.08 ? 2 : x < 0.33 ? 1 : 0;
  },
  fits: function (it, cls) { return it.slot !== 0 || it.cls === cls; },
  // gold the merchant pays / asks
  value: function (it) { return Math.round(8 * it.lv * [1, 2.2, 4.5, 9][it.r]); },
  price: function (it) { return this.value(it) * 4; },
  icon: function (it, cls) { return 'assets/ui/cs/' + CLASSES[it.slot === 0 ? it.cls : cls || 'zen'].equip[it.slot].icon + '.png'; },
  bonusText: function (b, sep) {
    var names = { atk: 'ATK', def: 'DEF', maxhp: 'HP', maxmp: 'MP', spd: 'SPD', crit: 'CRIT', acc: 'ACC', eva: 'EVA', resfire: 'Fire RES', resice: 'Ice RES' };
    var out = [];
    for (var k in b) out.push(names[k] + ' +' + (this.PCT[k] ? Math.round(b[k] * 100) + '%' : b[k]));
    return out.join(sep || ', ');
  },
  // what changes if a hero swaps `cur` for `it`: [{k, d}] (only stats that change)
  diff: function (it, cur) {
    var a = (it && it.bonus) || {}, b = (cur && cur.bonus) || {}, keys = {}, out = [];
    for (var k in a) keys[k] = 1; for (var k2 in b) keys[k2] = 1;
    for (var s in keys) { var d = (a[s] || 0) - (b[s] || 0); if (Math.abs(d) > 1e-6) out.push({ k: s, d: d }); }
    return out;
  },
  diffText: function (it, cur) {
    var names = { atk: 'ATK', def: 'DEF', maxhp: 'HP', maxmp: 'MP', spd: 'SPD', crit: 'CRIT', acc: 'ACC', eva: 'EVA', resfire: 'Fire RES', resice: 'Ice RES' }, self = this;
    return this.diff(it, cur).map(function (x) {
      var v = self.PCT[x.k] ? Math.round(x.d * 100) + '%' : x.d;
      return '<span class="' + (x.d > 0 ? 'up' : 'down') + '">' + names[x.k] + ' ' + (x.d > 0 ? '+' : '') + v + '</span>';
    }).join(' ') || '<span>same stats</span>';
  },
  // into the party's bag; a full bag sells the item on the spot
  toBag: function (it) {
    if (G.bag.length >= this.BAG_MAX) { var v = this.value(it); G.gold += v; return v; }
    G.bag.push(it); return 0;
  },
  // item level for drops here: the area's level, or the party's if higher
  areaLevel: function () {
    var base = [2, 5, 8, 11][Math.max(0, G.levelIndex)] || 2, top = 1;
    G.heroes.forEach(function (h) { top = Math.max(top, h.lvl); });
    return Math.max(base, top - 1) + Math.floor(Math.random() * 3) - 1;
  }
};

// ------------------------------------------------------------------ saving
// Three save slots in localStorage. A save holds the party (every hero's level, gear, skills, potions), the heroes
// resting in town, the story progress, the gold and the bag. The game saves itself in town.
var Save = {
  N: 3, slot: 0,
  key: function (n) { return 'zc-save-' + n; },
  read: function (n) {
    try { var s = localStorage.getItem(this.key(n)); return s ? this.migrate(JSON.parse(s)) : null; } catch (e) { return null; }
  },
  // older saves: Kael (the Shadow Berserker) has left; Darius takes his place with the same level and gear.
  // His learned skills become skill points to spend on Darius's own.
  migrate: function (d) {
    var gear = function (it) {
      if (!it || it.cls !== 'kael') return;
      it.cls = 'darius';
      if (it.name === 'Dreadcleaver') { it.name = CLASSES.darius.equip[0].name; it.desc = CLASSES.darius.equip[0].desc; }
    };
    var hero = function (h) {
      if (!h) return;
      (h.gear || []).forEach(gear);
      if (h.cls !== 'kael') return;
      var back = 0, id;
      for (id in h.learned || {}) if (h.learned[id]) back += id === 'roar' ? 2 : 1;
      for (id in h.rank || {}) back += h.rank[id] || 0;
      h.cls = 'darius'; h.sp = (h.sp || 0) + back; h.learned = {}; h.rank = {}; h.loadout = CLASSES.darius.start.slice();
    };
    (d.party || []).forEach(hero);
    if (d.bench && d.bench.kael) { d.bench.darius = d.bench.darius || d.bench.kael; delete d.bench.kael; }
    for (var c in d.bench || {}) hero(d.bench[c]);
    (d.bag || []).forEach(gear);
    return d;
  },
  write: function (party) {
    if (!this.slot) return false;
    var data = { v: 1, at: Date.now(), party: party, bench: G.bench, progress: Town.progress, gold: G.gold, bag: G.bag };
    try { localStorage.setItem(this.key(this.slot), JSON.stringify(data)); return true; } catch (e) { return false; }
  },
  // one line about a slot for the slot screen
  summary: function (n) {
    var d = this.read(n);
    if (!d) return null;
    var P = d.progress || {}, areas = ['ruins', 'temple', 'peaks', 'abyss'].filter(function (k) { return P[k]; }).length;
    var heroes = (d.party || []).map(function (h) { return CLASSES[h.cls].name + ' Lv ' + h.lvl + (h.slot < 0 ? '' : ' (P' + (h.slot + 1) + ')'); });
    var t = new Date(d.at), pad = function (x) { return (x < 10 ? '0' : '') + x; };
    return { heroes: heroes.join(' · '), areas: areas, gold: d.gold || 0,
      when: t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()) + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) };
  }
};
