// Character screen (opens with the Menu button): the hero's art, stats, equipment and skills,
// with the Equipment / Skills / Stats / Items / Quests / Options tabs on the left.
// The ◀ ▶ arrows on the name plate go through the heroes (Zen, Lyra, Aelric, Kael): a companion's or the other
// player's hero shows its own stats, and ⚔ "Play as" takes that hero over (the old one carries on as a companion).
// Equipment: ⚔ on a slot lists the fitting bag items with their stat changes, ⚔ equips one.
// Skills: ⚔ on a skill's chips unlocks it with skill points, puts it on skill button 1 or 2, or ranks it up.
// Items: the party's gold and bag. Changes can be made for the viewer's own hero and the companions, not the other player's.
// Navigation: ▲▼ tabs, ▶ or ⚔ to browse a tab's items, ◀ from the tabs to the hero arrows, Menu to go back / resume.
var CharScreen = {
  TABS: ['equipment', 'skills', 'stats', 'items', 'quests', 'options'],
  tab: 0,
  focus: 'tabs',     // 'tabs' | 'right' | 'hero' (the ◀ ▶ arrows on the name plate)
  view: null,        // the hero class shown
  eqSel: 0, skSel: 0, optSel: 0,
  picking: false, pickSel: 0,     // equipment: choosing a bag item for the selected slot
  skAct: 0,                       // skills: the action chip chosen on the selected skill
  onResume: null, onQuit: null,

  STATS: [
    ['hp', 'HP', 'Health. The hero falls when it reaches 0.'],
    ['mp', 'MP', 'Mana for skills. Refills slowly over time.'],
    ['atk', 'ATK', 'Attack power for weapons and skills.'],
    ['def', 'DEF', 'Reduces damage taken.'],
    ['spd', 'SPD', 'Movement speed.'],
    ['crit', 'CRIT', 'Chance of a critical hit (×1.8 damage).'],
    ['acc', 'ACC', 'Chance that a basic attack connects (skills always hit).'],
    ['eva', 'EVA', 'Chance to dodge an enemy attack.'],
    ['resfire', 'RES', 'Fire resistance: less damage from flames.'],
    ['resice', 'RES', 'Ice resistance: less damage from frost.']
  ],

  $: function (id) { return document.getElementById(id); },
  pct: function (v) { return Math.round(v * 100) + '%'; },

  hero: null,       // the hero of the player who opened the menu
  me: function () { return (this.hero && G.heroes.indexOf(this.hero) >= 0) ? this.hero : G.heroes[0]; },
  // the hero on screen: your own, a companion or the other player's hero, or a preview at your level
  h: function () {
    var me = this.me(), v = this.view || me.cls;
    if (v === me.cls) return me;
    var other = G.heroOf(v, true) || G.heroOf(v, false);
    if (other) return other;
    if (!this.preview || this.preview.cls !== v || this.preview.lvl !== me.lvl) { this.preview = G.newHero(v, me.lvl); this.preview.preview = true; }
    return this.preview;
  },
  C: function () { return CLASSES[this.h().cls]; },
  open: function (hero) {
    this.hero = hero || G.heroes[0];
    this.view = this.hero.cls;
    this.focus = 'tabs';
    this.render();
  },
  browse: function (d) {
    var i = CLASS_ORDER.indexOf(this.view || this.me().cls);
    this.view = CLASS_ORDER[(i + d + CLASS_ORDER.length) % CLASS_ORDER.length];
    this.eqSel = 0; this.skSel = 0; this.skAct = 0; this.picking = false;
    Sfx.play('select'); this.render();
  },
  playViewed: function () {
    var me = this.me();
    if (!this.view || this.view === me.cls || G.heroOf(this.view, false)) return;
    this.hero = G.playAs(me, this.view);
    this.view = this.hero.cls;
    Sfx.play('confirm'); this.render();
  },
  tap: function (what) {
    var a = String(what).split(':');
    if (a[0] === 'play') this.playViewed();
    else if (a[0] === 'eq') { this.focus = 'right'; this.picking = false; if (this.eqSel === +a[1]) this.openPick(); else { this.eqSel = +a[1]; this.render(); } }
    else if (a[0] === 'pick') { this.pickSel = +a[1]; this.equipPicked(); }
    else if (a[0] === 'sk') { if (this.skSel !== +a[1]) { this.skSel = +a[1]; this.skAct = 0; } this.focus = 'right'; this.render(); }
    else if (a[0] === 'ska') { this.focus = 'right'; this.skAct = +a[1]; this.doSkAction(); }
    else { this.focus = 'hero'; this.browse(+a[0]); }
  },
  openPick: function () {
    if (!this.editable() || !this.candidates().length) { Sfx.play('select'); return; }
    this.picking = true; this.pickSel = 0; Sfx.play('confirm'); this.render();
  },
  equipPicked: function () {
    var it = this.candidates()[this.pickSel];
    if (it && G.equip(this.h(), it)) Sfx.play('confirm');
    this.picking = false; this.render();
  },

  statValue: function (k) {
    var h = this.h();
    if (k === 'hp') return Math.ceil(h.hp) + ' / ' + h.maxhp;
    if (k === 'mp') return Math.floor(h.mp) + ' / ' + h.maxmp;
    if (k === 'atk' || k === 'def' || k === 'spd') return h[k];
    return this.pct(h[k]);
  },

  bonusText: function (b) {
    var names = { atk: 'ATK', def: 'DEF', maxhp: 'HP', maxmp: 'MP', spd: 'SPD', crit: 'CRIT', acc: 'ACC', eva: 'EVA', resfire: 'Fire RES', resice: 'Ice RES' };
    var out = [];
    for (var k in b) out.push(names[k] + ' +' + (b[k] < 1 ? Math.round(b[k] * 100) + '%' : b[k]));
    return out.join('<br>');
  },

  skillInfo: function (i) {
    var C = this.C(), id = C.list[i], d = C.skills[id], h = this.h(), L = heroLoadout(h), on = L.indexOf(id);
    return { id: id, name: d.name, icon: d.list || d.icon, desc: d.desc, locked: !skillLearned(h, id), unlock: d.unlock,
      lv: G.skillLevel(h, id), rank: (h.rank && h.rank[id]) || 0, mp: d.mp, hp: d.hp, cd: d.cd,
      power: d.mult ? Math.round(G.skillPow(h, id) * 100) : 0, btn: on };
  },
  // heroes whose gear and skills this player may change: their own and the companions
  editable: function () { var h = this.h(); return !h.preview && (h === this.me() || h.ai); },
  // the action chips of a skill line: unlock, or put on button 1 / 2 and rank up
  skActions: function (k) {
    var h = this.h();
    if (!this.editable()) return [];
    if (k.locked) return [{ id: 'learn', t: 'Unlock · ' + k.unlock.sp + ' SP', ok: G.canLearn(h, k.id) }];
    return [{ id: 'b0', t: k.btn === 0 ? '✔ Button 1' : 'Button 1', ok: true, on: k.btn === 0 },
      { id: 'b1', t: k.btn === 1 ? '✔ Button 2' : 'Button 2', ok: true, on: k.btn === 1 },
      { id: 'rank', t: k.rank >= G.RANK_MAX ? 'Max rank' : 'Rank up · 1 SP', ok: G.canRank(h, k.id) }];
  },
  doSkAction: function () {
    var h = this.h(), k = this.skillInfo(this.skSel), a = this.skActions(k)[this.skAct];
    if (!a || !a.ok) { Sfx.play('select'); return; }
    if (a.id === 'learn') G.learn(h, k.id);
    else if (a.id === 'rank') G.rankUp(h, k.id);
    else G.setButton(h, k.id, a.id === 'b0' ? 0 : 1);
    Sfx.play('confirm'); this.render();
  },
  // bag items that fit the selected slot of the hero on screen
  candidates: function () {
    var h = this.h(), slot = this.eqSel;
    return G.bag.filter(function (it) { return it.slot === slot && Loot.fits(it, h.cls); })
      .sort(function (a, b) { return b.r - a.r || b.lv - a.lv; });
  },
  itemIcon: function (it, cls) {
    return '<img class="rar' + (it ? it.r : 0) + '" src="' + (it ? Loot.icon(it, cls) : 'assets/ui/cs/' + CLASSES[cls].equip[this.eqSel].icon + '.png') + '">';
  },

  // ------------------------------------------------------------ render
  render: function () {
    var h = this.h(), self = this;
    // tabs (button art from the UI sheet)
    var tabs = '';
    this.TABS.forEach(function (n, i) {
      var on = i === self.tab;
      tabs += '<img class="' + (on ? 'sel' : '') + (on && self.focus === 'tabs' ? ' focus' : '') + '" src="assets/ui/btn_' + n + (on ? '_on' : '') + '.png">';
    });
    this.$('cs-tabs').innerHTML = tabs;
    var C = this.C();
    document.querySelector('#pause .cs-art').src = C.art;
    var me = this.me(), who = h === me ? (G.players().length > 1 ? '  (P' + (h.slot + 1) + ')' : '') : h.preview ? '' : h.ai ? '  (CPU)' : '  (P' + (h.slot + 1) + ')';
    document.querySelector('#pause .cs-name').textContent = C.name + who;
    var play = this.$('cs-play');
    var other = h !== me && !h.ai && !h.preview;      // the other player's hero: it can't be taken
    play.className = 'cs-play' + (h !== me ? ' on' : '') + (this.focus === 'hero' ? ' focus' : '') + (other ? ' info' : '');
    play.textContent = h === me ? '' : other ? 'Player ' + (h.slot + 1) + ' plays ' + C.name
      : '⚔ Play as ' + C.name + (h.ai ? ' (take over)' : h.preview ? ' (keeps your level)' : '');
    var arrows = document.querySelectorAll('#pause .cs-arrow');
    for (var ai = 0; ai < arrows.length; ai++) arrows[ai].classList.toggle('focus', this.focus === 'hero');
    // name plate
    this.$('cs-lv').textContent = 'Lv. ' + h.lvl;
    this.$('cs-expbar').style.width = Math.round(100 * h.exp / h.next) + '%';
    this.$('cs-expnum').textContent = h.exp + ' / ' + h.next;
    // right side
    var t = this.TABS[this.tab], html = '';
    if (t === 'equipment') html = this.statsBox(false) + this.equipBox() + this.skillsRow();
    else if (t === 'skills') html = this.skillsList();
    else if (t === 'stats') html = this.statsBox(true);
    else if (t === 'items') html = this.itemsBox();
    else if (t === 'quests') html = this.questBox();
    else if (t === 'options') html = this.optionsBox();
    this.$('cs-right').innerHTML = html;
    if (t === 'options') { var b = document.querySelector('#cs-right [data-qr]'); if (b) { Net.renderQr(); } }
    this.$('cs-hint').textContent = this.focus === 'hero'
      ? '◀▶ heroes' + (h !== me && (h.ai || h.preview) ? '\n⚔ play as ' + C.name : '') + '\n▲▼ / Menu: back to tabs'
      : this.focus === 'tabs'
      ? '▲▼ choose tab' + (t === 'equipment' || t === 'skills' || t === 'options' ? '\n▶ / ⚔ browse' : '') + '\n◀ heroes · Menu: back to the game'
      : this.picking ? '▲▼ choose · ⚔ equip\nMenu: back'
      : '◀▶▲▼ browse' + (t === 'options' ? '\n⚔ select' : t === 'equipment' && this.editable() ? '\n⚔ change gear' : t === 'skills' && this.editable() ? '\n⚔ use' : '') + '\nMenu: back to tabs';
  },

  box: function (title, inner, cls) {
    return '<div class="cs-box ' + (cls || '') + '"><div class="cs-head">' + title + '</div>' + inner + '</div>';
  },

  statsBox: function (full) {
    var self = this, col = function (list) {
      return '<div class="cs-col">' + list.map(function (s) {
        return '<div class="cs-stat"><img src="assets/ui/cs/st_' + s[0] + '.png"><span>' + s[1] + '</span><b>' + self.statValue(s[0]) + '</b>' +
          (full ? '<small>' + s[2] + '</small>' : '') + '</div>';
      }).join('') + '</div>';
    };
    var inner = '<div class="cs-cols">' + col(this.STATS.slice(0, 5)) + '<i class="cs-div"></i>' + col(this.STATS.slice(5)) + '</div>';
    if (full) {
      var h = this.h();
      inner += '<div class="cs-explong"><span>EXP to next level</span><i><b style="width:' + Math.round(100 * h.exp / h.next) + '%"></b></i><em>' + h.exp + ' / ' + h.next + '</em></div>' +
        '<p class="cs-note">Each level: HP +' + this.C().grow.maxhp + ', MP +' + this.C().grow.maxmp + ', ATK +' + this.C().grow.atk + ', DEF +' + this.C().grow.def +
        ', SPD +2 and a little more CRIT, ACC and EVA. Equipment bonuses are included.</p>';
    }
    return this.box('Stats', inner, full ? 'cs-stats-full' : 'cs-stats');
  },

  equipBox: function () {
    var self = this, h = this.h(), cls = h.cls, gear = h.gear || [], it = gear[this.eqSel];
    var grid = '<div class="cs-grid">' + [0, 1, 2, 3, 4, 5].map(function (i) {
      var c = i === self.eqSel ? (self.focus === 'right' && !self.picking ? 'sel focus' : 'sel') : '', g = gear[i];
      return '<div class="cs-slot ' + c + ' rar' + (g ? g.r : 0) + '" data-tap="cs:eq:' + i + '">' + self.itemIcon(g, cls) + '</div>';
    }).join('') + '</div>';
    var detail;
    if (this.picking) {
      var list = this.candidates(), n = list.length, from = Math.max(0, Math.min(this.pickSel - 2, n - 5));
      detail = '<div class="cs-detail cs-pick"><div class="cs-dsub">' + Loot.SLOTS[this.eqSel] + ': choose from the bag (' + n + ')</div>' +
        list.slice(from, from + 5).map(function (x, j) {
          var k = from + j;
          return '<div class="cs-pline' + (k === self.pickSel ? ' focus' : '') + '" data-tap="cs:pick:' + k + '">' + self.itemIcon(x, cls) +
            '<div><b style="color:' + Loot.RAR[x.r].ink + '">' + x.name + '</b> <small>Lv ' + x.lv + '</small><p>' + Loot.diffText(x, it) + '</p></div></div>';
        }).join('') + '</div>';
    } else {
      var n2 = this.editable() ? this.candidates().length : 0;
      detail = '<div class="cs-detail"><div class="cs-dname">' + this.itemIcon(it, cls) + '<span style="color:' + (it ? Loot.RAR[it.r].ink : '#6b5a44') + '">' + (it ? it.name : 'Empty') + '</span></div>' +
        '<div class="cs-dsub">' + Loot.SLOTS[this.eqSel] + (it ? ' · ' + Loot.RAR[it.r].name + ' · Lv ' + it.lv : '') + '</div>' +
        '<div class="cs-dbonus">' + (it ? Loot.bonusText(it.bonus, '<br>') : '') + '</div><div class="cs-ddesc">' +
        (n2 ? '⚔ ' + n2 + ' item' + (n2 > 1 ? 's' : '') + ' in the bag fit here' : (it && it.desc) || (this.editable() ? 'Nothing in the bag fits here yet.' : '')) + '</div></div>';
    }
    return this.box('Equipment', '<div class="cs-eq">' + grid + detail + '</div>', 'cs-equip');
  },

  skillsRow: function () {
    var self = this;
    var row = this.C().list.map(function (id, i) {
      var k = self.skillInfo(i);
      return '<div class="cs-sk' + (k.locked ? ' locked' : '') + '"><img src="' + k.icon + '"><span>' + (k.locked ? 'Lv ' + k.unlock.lvl + '+' : (k.btn >= 0 ? '●' : '') + 'Lv.' + k.lv) + '</span></div>';
    }).join('');
    return this.box('Skills', '<div class="cs-skrow">' + row + '</div>', 'cs-skills');
  },

  skillsList: function () {
    var self = this, h = this.h();
    var list = this.C().list.map(function (id, i) {
      var k = self.skillInfo(i), sel = i === self.skSel && self.focus === 'right';
      var cost = (k.mp ? k.mp + ' MP' : '') + (k.hp ? Math.round(k.hp * 100) + '% HP' : '');
      var meta = k.locked ? '<em>Unlocks at Lv ' + k.unlock.lvl + ' for ' + k.unlock.sp + ' skill point' + (k.unlock.sp > 1 ? 's' : '') + '</em>'
        : 'Lv.' + k.lv + (k.rank ? ' (rank ' + k.rank + ')' : '') + ' · ' + cost + ' · ' + k.cd + 's cooldown' + (k.power ? ' · ' + k.power + '% power' : '') +
          (k.btn >= 0 ? ' · <b class="on">on button ' + (k.btn + 1) + '</b>' : '');
      var acts = sel ? self.skActions(k) : [];
      var chips = acts.length ? '<div class="cs-chips">' + acts.map(function (a, j) {
        return '<span class="' + (a.ok ? '' : 'off') + (a.on ? ' on' : '') + (j === self.skAct ? ' focus' : '') + '" data-tap="cs:ska:' + j + '">' + a.t + '</span>';
      }).join('') + '</div>' : '';
      return '<div class="cs-skline' + (k.locked ? ' locked' : '') + (sel ? ' focus' : '') + '" data-tap="cs:sk:' + i + '"><img src="' + k.icon + '"><div><b>' + k.name +
        '</b><small>' + meta + '</small><p>' + k.desc + '</p>' + chips + '</div></div>';
    }).join('');
    var sp = '<div class="cs-sp">Skill points: <b>' + (h.sp || 0) + '</b> <small>(one per level up)</small></div>';
    return this.box('Skills', sp + list + '<p class="cs-note">' + this.C().note + ' Skills gain a level every 3 hero levels; rank up to add more.</p>', 'cs-full cs-skills-full');
  },

  itemsBox: function () {
    var h = this.h(), self = this;
    var sorted = G.bag.slice().sort(function (a, b) { return a.slot - b.slot || b.r - a.r; }), more = sorted.length - 20;
    var bag = sorted.slice(0, 20).map(function (it) {
      return '<div class="cs-bagit">' + self.itemIcon(it, it.slot === 0 ? it.cls : h.cls) + '<div><b style="color:' + Loot.RAR[it.r].ink + '">' + it.name +
        '</b> <small>' + Loot.SLOTS[it.slot] + (it.slot === 0 ? ' · ' + CLASSES[it.cls].name : '') + ' · Lv ' + it.lv + '</small><p>' + Loot.bonusText(it.bonus) + '</p></div></div>';
    }).join('') + (more > 0 ? '<p class="cs-note">… and ' + more + ' more</p>' : '');
    return this.box('Items', '<div class="cs-skline"><img src="assets/ui/potion.png"><div><b>Red Potion × ' + h.potions +
      '</b><p>Restores 45% of max HP. Monsters sometimes drop one; the merchant sells them.</p></div></div>' +
      '<div class="cs-gold">Gold: <b>' + G.gold + ' g</b> · Bag: ' + G.bag.length + ' / ' + Loot.BAG_MAX + '</div>' +
      '<div class="cs-bag">' + (bag || '<p class="cs-note">The bag is empty. Monsters drop gear; equip it in the Equipment tab, sell it to the merchant in town.</p>') + '</div>', 'cs-full');
  },

  questBox: function () {
    var L = G.level, P = Town.progress;
    var quest = L.town ? Town.objective() + '.' : L.quest;
    var rows = L.town
      ? [['Area', L.name], ['Whispering Ruins', P.ruins ? '✔ Cleared' : 'Not cleared'], ['Sky Temple', P.temple ? '✔ Cleared' : P.ruins ? 'Not cleared' : 'Locked'],
         ['Frostfall Peaks', P.peaks ? '✔ Cleared' : P.temple ? 'Not cleared' : 'Locked']]
      : [['Area', L.name], ['Wave', Math.max(1, G.wave + 1) + ' / ' + L.waves.length], ['Monsters defeated', G.kills]];
    return this.box('Quest', '<p class="cs-quest">' + quest + '</p>' + rows.map(function (r) {
      return '<div class="cs-row"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
    }).join(''), 'cs-full');
  },

  optionsBox: function () {
    var self = this, opts = this.options();
    var list = opts.map(function (o, i) {
      return '<div class="cs-opt' + (i === self.optSel && self.focus === 'right' ? ' focus' : '') + '" data-tap="opt:' + i + '">' + o.t + '</div>';
    }).join('');
    var pair = '<div class="cs-pair"><div class="qr cs-qr" data-qr></div><p>Phone gamepad<br>Room <b data-room-code>' + (Net.roomCode || '').toUpperCase() +
      '</b></p><p class="status' + (Net.isConnected() ? ' ok' : '') + '">' + (Net.isConnected() ? '✔ Connected' : Net.statusText) + '</p></div>';
    return this.box('Options', '<div class="cs-optwrap"><div class="cs-opts">' + list + '</div>' + pair + '</div>', 'cs-full');
  },

  options: function () {
    var o = [{ id: 'sound', t: 'Sound: ' + (Sfx.on ? 'On' : 'Off') },
      { id: 'comp', t: 'Companions (computer-controlled heroes): ' + (G.companions ? 'On' : 'Off') },
      { id: 'air', t: 'Air time (hits in the air that hold you up): ' + (G.AIR_HITS ? G.AIR_HITS + ' per jump' : 'Off') }];
    if (typeof TouchPad !== 'undefined' && TouchPad.on) o.push({ id: 'pad', t: 'Edit touch controls (move / resize the buttons)' });
    o.push({ id: 'leave', t: G.level && G.level.town ? 'Return to title' : 'Retreat to town' }, { id: 'resume', t: 'Resume game' });
    return o;
  },
  // a tap on an option (touch screens): select it and use it
  tapOpt: function (i) {
    if (this.TABS[this.tab] !== 'options' || !this.options()[i]) return;
    this.focus = 'right'; this.optSel = i; this.useOpt();
  },
  useOpt: function () {
    var id = this.options()[this.optSel].id;
    Sfx.play('confirm');
    if (id === 'sound') { Sfx.on = !Sfx.on; if (typeof Music !== 'undefined') Music.setOn(Sfx.on); }
    else if (id === 'comp') {
      G.companions = !G.companions; G.syncCompanions();
      try { localStorage.setItem('zc-comp', G.companions ? 'on' : 'off'); } catch (e) {}
    }
    else if (id === 'air') {
      G.AIR_HITS = (G.AIR_HITS + 1) % 6;      // Off, 1 … 5
      try { localStorage.setItem('zc-air', String(G.AIR_HITS)); } catch (e) {}
    }
    else if (id === 'pad') TouchPad.editLayout();
    else if (id === 'leave') { this.focus = 'tabs'; if (G.level.town) { if (this.onQuit) this.onQuit(); } else if (this.onTown) this.onTown(); return; }
    else { this.focus = 'tabs'; if (this.onResume) this.onResume(); return; }
    this.render();
  },

  // ------------------------------------------------------------ input
  update: function () {
    var t = this.TABS[this.tab], nav = Input.nav, changed = false;
    if (this.focus === 'hero') {
      if (nav === 'left') { this.browse(-1); return; }
      if (nav === 'right') { this.browse(1); return; }
      if (Input.pressed('atk')) { this.playViewed(); Input.clear(); return; }
      if (nav === 'up' || nav === 'down' || Input.pressed('menu')) { this.focus = 'tabs'; this.render(); Input.clear(); return; }
      return;
    }
    if (this.focus === 'tabs') {
      if (nav === 'left') { this.focus = 'hero'; changed = true; }
      if (nav === 'up') { this.tab = (this.tab + 5) % 6; this.picking = false; changed = true; }
      if (nav === 'down') { this.tab = (this.tab + 1) % 6; this.picking = false; changed = true; }
      if ((nav === 'right' || Input.pressed('atk')) && (t === 'equipment' || t === 'skills' || t === 'options')) {
        this.focus = 'right'; this.optSel = 0; changed = true; Input.clear();
      }
      if (Input.pressed('menu')) { if (this.onResume) this.onResume(); return; }
    } else {
      if (Input.pressed('menu')) { if (this.picking) this.picking = false; else this.focus = 'tabs'; this.render(); Input.clear(); return; }
      if (t === 'equipment' && this.picking) {
        var NP = this.candidates().length;
        if (nav === 'up' && this.pickSel > 0) { this.pickSel--; changed = true; }
        if (nav === 'down' && this.pickSel < NP - 1) { this.pickSel++; changed = true; }
        if (nav === 'left') { this.picking = false; changed = true; }
        if (Input.pressed('atk')) { Input.clear(); this.equipPicked(); return; }
      } else if (t === 'equipment') {
        if (Input.pressed('atk')) { Input.clear(); this.openPick(); return; }
        var c = this.eqSel % 3, r = Math.floor(this.eqSel / 3);
        if (nav === 'left') { if (c === 0) this.focus = 'tabs'; else this.eqSel--; changed = true; }
        if (nav === 'right' && c < 2) { this.eqSel++; changed = true; }
        if ((nav === 'up' && r === 1) || (nav === 'down' && r === 0)) { this.eqSel = (this.eqSel + 3) % 6; changed = true; }
      } else if (t === 'skills') {
        var SL = this.C().list.length, NA = this.skActions(this.skillInfo(this.skSel)).length;
        if (nav === 'up') { this.skSel = (this.skSel + SL - 1) % SL; this.skAct = 0; changed = true; }
        if (nav === 'down') { this.skSel = (this.skSel + 1) % SL; this.skAct = 0; changed = true; }
        if (nav === 'left') { if (this.skAct > 0) this.skAct--; else this.focus = 'tabs'; changed = true; }
        if (nav === 'right' && this.skAct < NA - 1) { this.skAct++; changed = true; }
        if (Input.pressed('atk')) { Input.clear(); this.doSkAction(); return; }
      } else if (t === 'options') {
        var NO = this.options().length;
        if (this.optSel >= NO) this.optSel = NO - 1;
        if (nav === 'up') { this.optSel = (this.optSel + NO - 1) % NO; changed = true; }
        if (nav === 'down') { this.optSel = (this.optSel + 1) % NO; changed = true; }
        if (nav === 'left') { this.focus = 'tabs'; changed = true; }
        if (Input.pressed('atk')) { Input.clear(); this.useOpt(); return; }
      }
    }
    if (changed) { Sfx.play('select'); this.render(); }
  }
};
