// Character screen (opens with the Menu button): the hero's art, stats, equipment and skills,
// with the Equipment / Skills / Stats / Items / Quests / Options tabs on the left.
// The ◀ ▶ arrows on the name plate go through the heroes (Zen, Lyra, Aelric, Kael): a companion's or the other
// player's hero shows its own stats, and ⚔ "Play as" takes that hero over (the old one carries on as a companion).
// Navigation: ▲▼ tabs, ▶ or ⚔ to browse a tab's items, ◀ from the tabs to the hero arrows, Menu to go back / resume.
var CharScreen = {
  TABS: ['equipment', 'skills', 'stats', 'items', 'quests', 'options'],
  tab: 0,
  focus: 'tabs',     // 'tabs' | 'right' | 'hero' (the ◀ ▶ arrows on the name plate)
  view: null,        // the hero class shown
  eqSel: 0, skSel: 0, optSel: 0,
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
    this.eqSel = 0; this.skSel = 0;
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
    if (what === 'play') this.playViewed(); else { this.focus = 'hero'; this.browse(+what); }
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
    var C = this.C(), s = C.list[i], h = this.h();
    if (s.locked) return { name: s.name, icon: s.icon, desc: s.desc, locked: true };
    var d = C.skills[s.key];
    return { name: d.name, icon: s.icon, desc: d.desc, lv: G.skillLevel(h), mp: d.mp, cd: d.cd,
      power: Math.round(G.skillMult(s.key, h) * 100), btn: s.key === 'sk1' ? 'skill button 1' : 'skill button 2' };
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
      : '◀▶▲▼ browse' + (t === 'options' ? '\n⚔ select' : '') + '\nMenu: back to tabs';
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
    var self = this, EQ = this.C().equip, it = EQ[this.eqSel];
    var grid = '<div class="cs-grid">' + EQ.map(function (e, i) {
      var c = i === self.eqSel ? (self.focus === 'right' ? 'sel focus' : 'sel') : '';
      return '<div class="cs-slot ' + c + '"><img src="assets/ui/cs/' + e.icon + '.png"></div>';
    }).join('') + '</div>';
    var detail = '<div class="cs-detail"><div class="cs-dname"><img src="assets/ui/cs/' + it.icon + '.png">' + it.name + '</div>' +
      '<div class="cs-dbonus">' + this.bonusText(it.bonus) + '</div><div class="cs-ddesc">' + it.desc + '</div></div>';
    return this.box('Equipment', '<div class="cs-eq">' + grid + detail + '</div>', 'cs-equip');
  },

  skillsRow: function () {
    var self = this;
    var row = this.C().list.map(function (s, i) {
      var k = self.skillInfo(i);
      return '<div class="cs-sk' + (k.locked ? ' locked' : '') + '"><img src="' + k.icon + '"><span>' + (k.locked ? 'Soon' : 'Lv.' + k.lv) + '</span></div>';
    }).join('');
    return this.box('Skills', '<div class="cs-skrow">' + row + '</div>', 'cs-skills');
  },

  skillsList: function () {
    var self = this;
    var list = this.C().list.map(function (s, i) {
      var k = self.skillInfo(i), sel = i === self.skSel && self.focus === 'right';
      var meta = k.locked ? '<em>Not in the prototype yet</em>'
        : 'Lv.' + k.lv + ' · ' + k.mp + ' MP · ' + k.cd + 's cooldown · ' + k.power + '% power · ' + k.btn;
      return '<div class="cs-skline' + (k.locked ? ' locked' : '') + (sel ? ' focus' : '') + '"><img src="' + k.icon + '"><div><b>' + k.name +
        '</b><small>' + meta + '</small><p>' + k.desc + '</p></div></div>';
    }).join('');
    var note = this.C().note;
    return this.box('Skills', list + '<p class="cs-note">' + note + ' Active skills gain a level every 3 hero levels.</p>', 'cs-full');
  },

  itemsBox: function () {
    var h = this.h();
    return this.box('Items', '<div class="cs-skline"><img src="assets/ui/potion.png"><div><b>Red Potion × ' + h.potions +
      '</b><p>Restores 45% of max HP. Monsters sometimes drop one. Use it with the potion button.</p></div></div>', 'cs-full');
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
      { id: 'comp', t: 'Companions (computer-controlled heroes): ' + (G.companions ? 'On' : 'Off') }];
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
      if (nav === 'up') { this.tab = (this.tab + 5) % 6; changed = true; }
      if (nav === 'down') { this.tab = (this.tab + 1) % 6; changed = true; }
      if ((nav === 'right' || Input.pressed('atk')) && (t === 'equipment' || t === 'skills' || t === 'options')) {
        this.focus = 'right'; this.optSel = 0; changed = true; Input.clear();
      }
      if (Input.pressed('menu')) { if (this.onResume) this.onResume(); return; }
    } else {
      if (Input.pressed('menu')) { this.focus = 'tabs'; this.render(); Input.clear(); return; }
      if (t === 'equipment') {
        var c = this.eqSel % 3, r = Math.floor(this.eqSel / 3);
        if (nav === 'left') { if (c === 0) this.focus = 'tabs'; else this.eqSel--; changed = true; }
        if (nav === 'right' && c < 2) { this.eqSel++; changed = true; }
        if ((nav === 'up' && r === 1) || (nav === 'down' && r === 0)) { this.eqSel = (this.eqSel + 3) % 6; changed = true; }
      } else if (t === 'skills') {
        var SL = this.C().list.length;
        if (nav === 'up') { this.skSel = (this.skSel + SL - 1) % SL; changed = true; }
        if (nav === 'down') { this.skSel = (this.skSel + 1) % SL; changed = true; }
        if (nav === 'left') { this.focus = 'tabs'; changed = true; }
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
