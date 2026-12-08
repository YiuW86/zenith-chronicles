// Companion AI: heroes that no player has chosen still fight at the party's side.
// Each companion has a virtual PlayerInput (h.inp); every frame the AI decides the stick and the buttons,
// and the hero then runs through exactly the same code as a player's hero (G.updateHero).
//  - picks the nearest monster; Zen closes in with his sword, Lyra and Aelric keep their distance and shoot
//  - uses skills when they pay off (several foes close together, a boss, a clean line)
//  - steps out of telegraphed areas, jumps ice spikes, dashes away from wind-ups (not always: it is a helper, not a robot)
//  - drinks a potion when low (HP first, then MP), follows player 1 between fights and around town, never takes exits or talks to villagers
var AI = {
  think: function (h, dt) {
    var b = h.brain || (h.brain = {});
    b.tx = undefined;
    this.decide(h, dt);
    this.edges(h, b);
  },

  // floating islands: jump a gap when the place the companion is heading for lies beyond it, otherwise stop at the edge;
  // never dash toward an edge; keep pushing the same way while in the air
  edges: function (h, b) {
    var P = h.inp;
    if (!G.level || !G.level.islands || h.state === 'dead' || h.state === 'fall') return;
    if (h.state === 'jump') { if (b.jumpDir) { P.x = b.jumpDir; P.y = 0; } return; }
    b.jumpDir = 0;
    var dir = Math.abs(P.x) > 0.12 ? (P.x > 0 ? 1 : -1) : h.face;
    if (P.held.dash && G.gapAhead(h.x, dir, 240)) P.held.dash = false;
    if (Math.abs(P.x) <= 0.12) return;
    var g = G.gapAhead(h.x, dir, 50);
    if (!g) return;
    var beyond = b.tx !== undefined && (dir > 0 ? b.tx > g[1] : b.tx < g[0]);
    var dist = dir > 0 ? g[0] - h.x : h.x - g[1];
    if (beyond && (h.state === 'idle' || h.state === 'walk') && dist < 40) {
      P.held = { jump: true }; P.x = dir; P.y = 0; b.jumpDir = dir;
    } else if (!beyond && dist < 30) P.x = 0;
  },

  decide: function (h, dt) {
    var P = h.inp, b = h.brain || (h.brain = {});
    P.prev = P.held; P.held = {}; P.x = 0; P.y = 0;
    if (h.state === 'dead' || typeof G === 'undefined' || !G.level) return;
    b.tick = (b.tick || 0) - dt; b.atkT = (b.atkT || 0) - dt; b.dodgeT = (b.dodgeT || 0) - dt; b.potT = (b.potT || 0) - dt;
    var lead = G.players()[0] || G.heroes[0];

    if (G.level.town) { this.follow(h, lead, P, b, dt); return; }

    // potion when low
    if (h.hp < h.maxhp * 0.35 && h.potions > 0 && b.potT <= 0 && h.potCd <= 0) { P.held.pot = true; b.potT = 2; }
    else if (h.mp < h.maxmp * 0.2 && h.mpots > 0 && b.potT <= 0 && h.potCd <= 0 && G.enemies.length) { P.held.mpot = true; b.potT = 4; }

    // 1. danger first
    if (this.avoid(h, P, b)) return;

    // 2. target
    if (!b.tgt || b.tgt.state === 'dead' || G.enemies.indexOf(b.tgt) < 0 || b.tick <= 0) {
      b.tgt = this.pickTarget(h);
      b.tick = 0.4 + Math.random() * 0.3;
      b.skillCheck = true;
    }
    var e = b.tgt;
    if (!e) { this.follow(h, lead, P, b, dt); return; }

    var C = CLASSES[h.cls], melee = !!C.melee, dx = e.x - h.x, dy = e.y - h.y, adx = Math.abs(dx), side = dx >= 0 ? 1 : -1;
    var r = e.d.r || 40, lift = e.d.lift || 0;
    // where to stand
    var tx, ty = e.y;
    if (melee) tx = e.x - side * (50 + r * 0.6 + (e.d.boss ? 70 : 0));
    else {
      var want = e.d.boss ? 360 : 300;
      tx = adx < 200 || adx > 460 ? e.x - side * want : h.x;
    }
    if (!G.level.town) { var xr = G.floorX(ty); tx = clamp(tx, xr[0] + 30, xr[1] - 30); }
    if (G.level.islands) { tx = G.safeX(tx, G.islandAt(tx, 0) >= 0 ? undefined : G.islandAt(e.x, 0)); b.tx = tx; }
    // spread out a little from other heroes
    for (var i = 0; i < G.heroes.length; i++) {
      var o = G.heroes[i]; if (o === h || o.state === 'dead') continue;
      if (Math.abs(o.x - h.x) < 45 && Math.abs(o.y - h.y) < 25) ty += (h.y >= o.y ? 1 : -1) * 40;
    }
    var mx = tx - h.x, my = (ty - h.y) * 1.6, m = Math.sqrt(mx * mx + my * my);
    if (m > 14) { P.x = mx / m; P.y = my / m; if (m < 60) { P.x *= 0.6; P.y *= 0.6; } }

    // 3. attack when lined up
    var aligned = Math.abs(dy) < 24 + r * 0.25;
    var inRange = melee ? adx < 105 + r * 0.8 : adx < 600;
    var free = h.state === 'idle' || h.state === 'walk' || h.state === 'attack';
    if (aligned && inRange && free && e.state !== 'enter') {
      if (h.face !== side) P.x = side * 0.4;           // turn to face it
      if (b.skillCheck && this.useSkill(h, P, e, side)) { b.skillCheck = false; return; }
      b.skillCheck = false;
      if (b.atkT <= 0) { P.held.atk = true; b.atkT = 0.16 + Math.random() * 0.08; }
      if (melee && adx < 90 + r * 0.6) { P.x *= 0.2; P.y *= 0.5; }      // stand and swing
    }
  },

  pickTarget: function (h) {
    var best = null, bd = 1e9;
    for (var i = 0; i < G.enemies.length; i++) {
      var e = G.enemies[i];
      if (!G.hittable(e)) continue;
      var d = Math.abs(e.x - h.x) + Math.abs(e.y - h.y) * 1.6 - (e.d.boss ? 120 : 0);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  },

  // count monsters inside an ellipse
  crowd: function (x, y, R) {
    var n = 0, boss = false;
    for (var i = 0; i < G.enemies.length; i++) {
      var e = G.enemies[i]; if (!G.hittable(e)) continue;
      var dx = e.x - x, dy = (e.y - y) * 2;
      if (Math.sqrt(dx * dx + dy * dy) < R + e.d.r) { n++; if (e.d.boss) boss = true; }
    }
    return { n: n, boss: boss };
  },

  useSkill: function (h, P, e, side) {
    var SK = heroSkills(h), c1 = h.cd1 <= 0 && h.mp >= SK.sk1.mp, c2 = h.cd2 <= 0 && h.mp >= SK.sk2.mp;
    var reserve = h.mp >= SK.sk1.mp + SK.sk2.mp * 0.6;    // keep mana for the big skill
    if (c2) {
      var at = h.cls === 'aelric' ? this.crowd(h.x + side * 250, h.y, 175) : this.crowd(h.x, h.y, 240);
      if (at.n >= 2 || at.boss || (at.n >= 1 && h.mp > h.maxmp * 0.9)) { if (h.cls === 'aelric') h.face = side; P.held.sk2 = true; return true; }
    }
    if (c1 && reserve && Math.random() < 0.55) {
      if (h.cls === 'lyra') {
        var v = this.crowd(h.x + side * 230, h.y, 230);
        if (v.n >= 2 || v.boss) { P.held.sk1 = true; return true; }
      } else { P.held.sk1 = true; return true; }
    }
    return false;
  },

  // step out of telegraphed areas, jump ice spikes, dash away from wind-ups and shots
  avoid: function (h, P, b) {
    var free = h.state === 'idle' || h.state === 'walk';
    for (var i = 0; i < G.marks.length; i++) {
      var k = G.marks[i], dx = (h.x - k.x) / (k.rx + 45), dy = (h.y - k.y) / (k.ry + 30);
      if (dx * dx + dy * dy > 1) continue;
      if (k.spikes && k.life < 0.32 && free) { P.held.jump = true; return true; }
      var ax = h.x - k.x || (Math.random() - 0.5), ay = (h.y - k.y) * 2 || (Math.random() - 0.5), am = Math.sqrt(ax * ax + ay * ay);
      P.x = ax / am; P.y = ay / am;
      if (k.life < 0.3 && b.dodgeT <= 0) { P.held.dash = true; b.dodgeT = 0.9; }
      return true;
    }
    if (b.dodgeT > 0) return false;
    for (var j = 0; j < G.enemies.length; j++) {
      var e = G.enemies[j], d = e.d;
      var winding = e.state === 'windup' || (d.boss && e.t < 0.4 && /^(claw|punch|fire)$/.test(e.state));
      if (!winding) continue;
      var fx = (h.x - e.x) * e.face, reach = (d.boss ? 360 : d.r + 90) + (d.ai === 'beam' ? 380 : 0);
      if (fx > -30 && fx < reach && Math.abs(h.y - e.y) < 60 + d.r * 0.4) {
        if (!e.aiRoll) e.aiRoll = {};
        if (e.aiRoll[h.cls] === undefined) e.aiRoll[h.cls] = Math.random() < (d.boss ? 0.75 : 0.55);
        if (e.aiRoll[h.cls] && (free || h.state === 'attack')) {
          var vy = h.y > (G.level.floor.top + G.level.floor.bot) / 2 ? -1 : 1;
          P.x = e.face * 0.7; P.y = vy * 0.7; P.held.dash = true; b.dodgeT = 0.8;
          return true;
        }
      }
    }
    for (var s = 0; s < G.shots.length; s++) {
      var sh = G.shots[s]; if (sh.team !== 'enemy') continue;
      var toward = (h.x - sh.x) * sh.vx > 0, dist = Math.abs(h.x - sh.x);
      if (toward && dist < 170 && Math.abs(h.y - sh.y) < 34 && free && Math.random() < 0.5) { P.held.jump = true; b.dodgeT = 0.5; return true; }
    }
    // clear the per-windup rolls once a monster is back to chasing
    for (var q = 0; q < G.enemies.length; q++) if (G.enemies[q].state === 'chase' && G.enemies[q].aiRoll) G.enemies[q].aiRoll = null;
    return false;
  },

  // walk behind player 1 (also used between waves); far behind for a while -> catch up at once
  follow: function (h, lead, P, b, dt) {
    if (!lead || lead === h) return;
    var k = G.heroes.indexOf(h), tx = lead.x - lead.face * (70 + 45 * (k % 3)), ty = lead.y + (k % 2 ? 32 : -28);
    if (!G.level.town) { var xr = G.floorX(ty); tx = clamp(tx, xr[0] + 20, xr[1] - 20); ty = clamp(ty, G.level.floor.top, G.level.floor.bot); }
    if (G.level.islands) { tx = G.safeX(tx, G.islandAt(lead.x, 0) >= 0 ? G.islandAt(lead.x, 0) : undefined); b.tx = tx; }
    var mx = tx - h.x, my = (ty - h.y) * 1.5, m = Math.sqrt(mx * mx + my * my);
    if (m > 40) { P.x = mx / m; P.y = my / m; if (m < 120) { P.x *= 0.55; P.y *= 0.55; } }
    else if (h.state === 'idle') h.face = lead.face;
    // stuck behind a wall in town: catch up
    var far = Math.abs(lead.x - h.x) + Math.abs(lead.y - h.y);
    b.farT = far > 260 && Math.abs(h.x - (h.px || h.x)) + Math.abs(h.y - (h.py || h.y)) < 0.5 ? (b.farT || 0) + dt : 0;
    if (b.farT > 1.2 || far > 900) {
      h.x = lead.x - lead.face * 60; h.y = lead.y + 20; b.farT = 0;
      if (G.level.islands) h.x = G.safeX(h.x, G.islandAt(lead.x));
      if (G.level.scroll) h.y = clamp(h.y, G.level.floor.top, G.level.floor.bot);
      if (G.level.town && !Town.free(h.x, h.y)) { h.x = lead.x; h.y = lead.y; }
      G.addFx('star', h.x, h.y - 60, 0.6, 0.4);
    }
  }
};
