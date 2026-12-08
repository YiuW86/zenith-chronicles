// Zenithia Town: the hub between adventures. Villagers to talk to, the healer, and two exits:
// the bridge (south) to the Whispering Ruins and the castle gate (north-east) to the Sky Temple.
// The villagers are part of the background picture; this file knows where they stand.
var Town = {
  level: { name: 'Zenithia Town', bg: 'town', sheets: [], town: true, waves: [], quest: '' },

  // where Zen's feet may go (screen pixels of the 1280x720 background)
  walk: [
    [200, 285], [480, 285], [850, 285], [940, 250], [975, 198], [1062, 198], [1060, 330], [1045, 405],
    [1000, 415], [995, 520], [942, 600], [938, 720], [768, 720], [762, 640], [600, 612], [400, 562],
    [268, 545], [262, 392], [200, 330]
  ],
  // things to walk around: [x, y, radiusX, radiusY]
  blocks: [
    [664, 326, 190, 86],     // fountain
    [315, 468, 34, 22],      // signpost
    [392, 484, 50, 18],      // little fence
    [719, 628, 16, 12]       // post by the bridge
  ],

  npcs: [
    { id: 'pip',  name: 'Pip',      x: 410, y: 387, portrait: 'assets/ui/npc_pip.png' },
    { id: 'hood', name: '???',      x: 890, y: 312, portrait: 'assets/ui/npc_hood.png' },
    { id: 'mira', name: 'Healer Mira', x: 981, y: 430, portrait: 'assets/ui/npc_mira.png' },
    { id: 'bram', name: 'Guard Bram',  x: 892, y: 586, portrait: 'assets/ui/npc_bram.png' }
  ],
  // things to look at
  spots: [
    { id: 'stall',  name: 'Market stall', x: 215, y: 455, r: 80 },
    { id: 'statue', name: 'Winged Guardian', x: 664, y: 418, r: 70 },
    { id: 'sign',   name: 'Signpost', x: 315, y: 500, r: 55 }
  ],

  progress: { ruins: false, temple: false, gift: false, healed: false, met: {} },
  near: null,
  exitLock: 0,

  enter: function () { this.progress.healed = false; this.exitLock = 0.6; this.near = null; },

  // ---------------------------------------------------------------- walking
  inPoly: function (x, y) {
    var p = this.walk, inside = false;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
      if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside;
    }
    return inside;
  },
  free: function (x, y) {
    if (!this.inPoly(x, y)) return false;
    for (var i = 0; i < this.blocks.length; i++) {
      var b = this.blocks[i], dx = (x - b[0]) / b[2], dy = (y - b[1]) / b[3];
      if (dx * dx + dy * dy < 1) return false;
    }
    // villagers are part of the picture, so keep Zen out of the space just above them
    // (he would otherwise be drawn over their heads)
    for (var n = 0; n < this.npcs.length; n++) {
      var c = this.npcs[n];
      if (Math.abs(x - c.x) < 62 && y > c.y - 92 && y < c.y + 14) return false;
    }
    return true;
  },
  // slide along walls: try the full move, then each axis
  constrain: function (e) {
    if (this.free(e.x, e.y)) return;
    var px = e.px === undefined ? e.x : e.px, py = e.py === undefined ? e.y : e.py;
    if (this.free(e.x, py)) { e.y = py; return; }
    if (this.free(px, e.y)) { e.x = px; return; }
    e.x = px; e.y = py;
  },

  // ---------------------------------------------------------------- talking
  closest: function () {
    var h = G.hero, best = null, bd = 1e9;
    this.npcs.forEach(function (n) {
      var dx = h.x - n.x, dy = (h.y - n.y) * 1.4, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 120 && d < bd) { bd = d; best = n; }
    });
    this.spots.forEach(function (s) {
      var dx = h.x - s.x, dy = (h.y - s.y) * 1.4, d = Math.sqrt(dx * dx + dy * dy);
      if (d < s.r && d < bd) { bd = d; best = s; }
    });
    return best;
  },

  tryTalk: function () {
    var n = this.closest(); if (!n) return false;      // G.hero is the hero who pressed ⚔
    var h = G.hero;
    if (n.x !== undefined && n.portrait) h.face = n.x > h.x ? 1 : -1;
    Dialog.open(this.script(n.id));
    this.progress.met[n.id] = true;
    return true;
  },

  // conversations change as the story moves on
  script: function (id) {
    var P = this.progress, self = this;
    var pip = { name: 'Pip', portrait: 'assets/ui/npc_pip.png' };
    var hood = { name: P.met.hood ? 'Hooded Stranger' : '???', portrait: 'assets/ui/npc_hood.png' };
    var mira = { name: 'Healer Mira', portrait: 'assets/ui/npc_mira.png' };
    var bram = { name: 'Guard Bram', portrait: 'assets/ui/npc_bram.png' };
    var me = G.hero, N = CLASSES[me.cls].name, zen = { name: N, portrait: me.cls }, ly = me.cls === 'lyra', ae = me.cls === 'aelric', da = me.cls === 'darius', ny = me.cls === 'nyx';
    var say = function (who, text, extra) { var o = { name: who.name, portrait: who.portrait, text: text }; for (var k in extra) o[k] = extra[k]; return o; };

    if (id === 'pip') {
      if (P.temple) return [say(pip, 'Everyone\'s talking about the dragon! You\'re a real legend now, ' + N + '!'), say(zen, 'Just doing my job, Pip.')];
      if (P.ruins) return [say(pip, 'You beat the King Slime?! Was it really as big as a house?'), say(zen, 'Bigger.'),
        say(pip, ly ? 'Whoa… can you teach me magic one day?' : ae ? 'Whoa… can you teach me to shoot a bow? I\'ll practise on apples!' : da ? 'Whoa… can I hold your sword? …Maybe when I\'m bigger.' : ny ? 'Whoa… how do you just disappear like that? Teach me!' : 'Whoa… I\'m going to be a knight just like you one day!')];
      return [say(pip, '' + N + '! ' + N + '! Slimes crawled out of the Whispering Ruins again!'),
        say(pip, 'Mom says their king is as big as a house. Is that true?'),
        say(zen, 'Only one way to find out.'),
        say(pip, 'The ruins are across the bridge to the south. Be careful!')];
    }
    if (id === 'hood') {
      if (P.abyss) return [say(hood, 'The Sorcerer is gone, and the void is quiet. You did what I could not, ' + N + '.'), say(hood, 'Rest now. Zenithia owes you everything.')];
      if (P.peaks) return [say(hood, 'The Colossus is ice and dust. Now the one who woke it: the Dark Sorcerer.'),
        say(hood, 'He waits in the Godless Arena, deep in the Violet Abyss below the castle road.'),
        say(hood, 'His arena floats over nothing. Jump from stone to stone – one careless step and the void will not give you back.'),
        say(hood, 'When he rises high, you cannot reach him. Keep moving, and strike when he comes down.')];
      if (P.temple) return [say(hood, 'The dragon has fallen… yet the cold on the peaks is no natural winter.'),
        say(hood, 'A Frost Colossus wakes at Frostfall. When the ground glows blue, jump: the ice comes from below.'),
        say(zen, 'Who are you, really?'), say(hood, 'Someone who has waited a long time for a hero. We will meet again, ' + N + '.')];
      if (P.ruins) return [say(hood, 'The King Slime fell. Good.'),
        say(hood, 'But the Ancient Dragon guards the Sky Temple. Its breath is fire, its claws are stone.'),
        say(hood, 'Jump over the flames, or dash straight through them. Do not stand and trade blows.')];
      return [say(hood, ly ? '…A Wizard\'s Staff. Few still know how to wield one.' : ae ? '…A bow of the old forest. The elves have not come down from the woods in a hundred years.' : da ? '…A Berserker\'s Greatsword. It hungers, that blade. Do not let it feed on you.' : ny ? '…You move like the shadows themselves. Even I did not hear you come.' : '…You carry the Knight\'s Blade. So the old tales are true.'),
        say(zen, 'Who are you?'),
        say(hood, 'A friend… for now. The slimes are only a symptom. Something stirs above the clouds.')];
    }
    if (id === 'mira') {
      var lines = [say(mira, 'Welcome back, ' + N + '. Let me look at those wounds.')];
      if (!P.healed) {
        lines.push(say(mira, 'There. Good as new.', { onShow: function () {
          G.heroes.forEach(function (h) { h.hp = h.maxhp; h.mp = h.maxmp; G.text(h.x, h.y - 130, 'Fully healed', '#6dff8a', 26); });
          Sfx.play('potion');
        } }));
        if (G.heroes.some(function (h) { return h.potions < 3 || !(h.mpots > 0); })) lines.push(say(mira, 'And take these potions: red for your wounds, blue when your magic runs dry.', { onShow: function () {
          G.heroes.forEach(function (h) { h.potions = Math.max(3, h.potions); h.mpots = Math.max(1, h.mpots || 0); G.text(h.x, h.y - 160, 'Potions refilled', '#ff8fb0', 22); });
        } }));
        P.healed = true;
      } else lines.push(say(mira, 'You are already in fine shape. Go on, the town is counting on you.'));
      return lines;
    }
    if (id === 'bram') {
      if (P.peaks && !P.abyss) return [say(bram, 'Strange violet light from the old mine shafts below the castle road. The miners won\'t go near it.'),
        say(bram, 'If you go down there – watch your footing. Folk say the deep caves just… end, over nothing.')];
      if (P.temple) return [say(bram, 'Past the castle the road forks: up to the Sky Temple, or north into the snow at Frostfall Peaks.'),
        say(bram, 'Golems of ice up there. Hit hard, and don\'t stand still when the ground turns blue.')];
      if (P.ruins) return [say(bram, 'The captain has opened the castle gate for you. The road up to the Sky Temple starts there.'),
        say(bram, 'Old soldier\'s advice: when something big winds up, dash. Don\'t be there when it lands.')];
      return [say(bram, 'Halt— oh, it\'s you, ' + N + '. The bridge behind me leads to the Whispering Ruins.'),
        say(bram, 'Tip from an old soldier: dash to slip through an attack, and jump over shockwaves.'),
        say(bram, 'And keep your potions handy.')];
    }
    if (id === 'stall') {
      if (!P.gift) {
        P.gift = true;
        return [{ name: 'Merchant', portrait: null, text: 'Fresh bread! Sweet apples! …Oh, ' + N + '! Here, a Red Potion on the house.', onShow: function () {
          G.hero.potions = Math.min(9, G.hero.potions + 1); G.text(G.hero.x, G.hero.y - 130, 'Potion +1', '#ff8fb0', 22); Sfx.play('potion');
        } }];
      }
      return [{ name: 'Merchant', portrait: null, text: 'Potions, blades, boots – and I buy what you find out there. Take a look!', choices: [
        { label: 'Shop', fn: function () { if (Town.onShop) Town.onShop(G.hero); } },
        { label: 'Later', fn: function () {} }
      ] }];
    }
    if (id === 'statue') return [{ name: 'Winged Guardian', portrait: null, text: 'An old statue of the Winged Guardian. Legend says she protects Zenithia from the dark.' }];
    if (id === 'sign') return [{ name: 'Signpost', portrait: null, text: '↓ South bridge: Whispering Ruins      ↗ Castle gate: Sky Temple · Frostfall Peaks · Violet Abyss' }];
    return [];
  },

  objective: function () {
    var P = this.progress;
    if (P.abyss) return 'Zenithia is free – the Sorcerer is gone';
    if (P.peaks) return 'Take the castle road down into the Violet Abyss';
    if (P.temple) return 'Take the castle road north to Frostfall Peaks';
    if (P.ruins) return 'Go through the castle gate to the Sky Temple';
    return 'All roads are open: the south bridge or the castle gate';
  },

  // ---------------------------------------------------------------- exits
  update: function (dt) {
    var self = this;
    this.near = null;
    var pl = G.players();     // companions follow along; only players talk and take exits
    if (!Dialog.active) pl.forEach(function (x) { G.hero = x; if (!self.near) self.near = self.closest(); });
    G.hero = G.heroes[0];
    if (this.exitLock > 0) { this.exitLock -= dt; return; }
    if (Dialog.active) return;
    // whoever walks into an exit asks for the whole party
    var h = null;
    pl.forEach(function (x) { if ((x.y > 690 && x.x > 760 && x.x < 945) || (x.y < 214 && x.x > 970 && x.x < 1068)) h = x; });
    if (!h) return;
    G.hero = h;
    if (h.y > 690 && h.x > 760 && h.x < 945) {
      this.ask('Cross the bridge to the Whispering Ruins?', 0, function () { h.y = 660; });
    } else if (h.y < 214 && h.x > 970 && h.x < 1068) {
      // every level is open from the start: the castle road leads to all of them (the bridge goes to the ruins)
      Dialog.open([{ name: CLASSES[h.cls].name, portrait: h.cls, text: 'The castle road. Where to?', choices: [
        { label: 'Sky Temple', fn: function () { if (self.onTravel) self.onTravel(1); } },
        { label: 'Frostfall Peaks', fn: function () { if (self.onTravel) self.onTravel(2); } },
        { label: 'Violet Abyss', fn: function () { if (self.onTravel) self.onTravel(3); } },
        { label: 'Not yet', fn: function () { h.y = 240; self.exitLock = 0.4; } }
      ] }]);
    }
  },
  ask: function (q, level, back) {
    var self = this;
    Dialog.open([{ name: CLASSES[G.hero.cls].name, portrait: G.hero.cls, text: q, choices: [
      { label: 'Set out', fn: function () { if (self.onTravel) self.onTravel(level); } },
      { label: 'Not yet', fn: function () { back(); self.exitLock = 0.4; } }
    ] }]);
  },
  onTravel: null, onShop: null,

  // ---------------------------------------------------------------- drawing (speech bubbles and prompts)
  draw: function (ctx) {
    var t = G.time, near = this.near;
    ctx.textAlign = 'center';
    for (var i = 0; i < this.npcs.length; i++) {
      var n = this.npcs[i], bob = Math.sin(t * 3 + i) * 4, y = n.y - 112 + bob;
      var isNear = near === n;
      ctx.fillStyle = isNear ? 'rgba(255,240,190,0.95)' : 'rgba(255,250,235,0.85)';
      ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 2;
      G.round(ctx, n.x - 22, y - 16, 44, 26, 10); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(n.x - 5, y + 10); ctx.lineTo(n.x, y + 17); ctx.lineTo(n.x + 5, y + 10); ctx.fill();
      ctx.fillStyle = '#6e4a26'; ctx.font = 'bold 20px Georgia';
      ctx.fillText(this.progress.met[n.id] ? '…' : '!', n.x, y + 4);
    }
    if (near && !Dialog.active) {
      var px = near.x, py = (near.portrait ? near.y - 150 : near.y - 70);
      var label = '⚔ ' + (near.portrait ? 'Talk' : 'Look');
      ctx.font = 'bold 22px Georgia';
      var w = ctx.measureText(label).width + 26;
      ctx.fillStyle = 'rgba(60,40,20,0.9)'; G.round(ctx, px - w / 2, py - 22, w, 32, 14); ctx.fill();
      ctx.strokeStyle = '#e8c27a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffe9b8'; ctx.fillText(label, px, py + 2);
    }
    // exit markers
    var a = 0.5 + 0.3 * Math.sin(t * 4);
    ctx.fillStyle = 'rgba(255,230,150,' + a + ')';
    ctx.beginPath(); ctx.moveTo(835, 700); ctx.lineTo(865, 700); ctx.lineTo(850, 716); ctx.fill();
    { ctx.beginPath(); ctx.moveTo(1005, 214); ctx.lineTo(1035, 214); ctx.lineTo(1020, 198); ctx.fill(); }
  }
};
