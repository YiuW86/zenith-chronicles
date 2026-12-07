// Screens and the main loop: title (with pairing QR) -> hero select -> town hub <-> levels; pause = character screen.
// Up to two players: player 1 (keyboard / remote / touch / first phone) and player 2 (second phone or gamepad),
// who can join at any time. Each picks Zen, Lyra, Aelric or Kael (the same hero twice is fine); the heroes nobody
// picked come along as computer-controlled companions (js/ai.js), unless they are switched off in Options.
(function () {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d', { alpha: false });
  var $ = function (id) { return document.getElementById(id); };
  var screen = 'boot';
  var party = null;        // the players' stats at the start of the current area (retry / travel use them)
  var parked = [null, null];   // stats of a player who left, restored when they come back

  function fit() {
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    var st = document.getElementById('stage').style;
    st.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit); fit();

  function show(id) {
    ['title', 'select', 'loading', 'pause', 'over', 'clear', 'ending'].forEach(function (n) {
      $(n).classList.toggle('on', n === id);
    });
  }

  function go(s) {
    window.zcScreen = s;
    document.body.classList.toggle('menu', s !== 'play');
    screen = s; Input.clear();
    if (s === 'title') show('title');
    else if (s === 'play') show(null);
    else show(s);
    Net.send({ m: 'screen', s: s });
  }

  // ---------------------------------------------------------- players
  function padCount() {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], n = 0;
    for (var i = 0; i < pads.length; i++) if (pads[i]) n++;
    return n;
  }
  // player 2 is in the game while their phone (or a second gamepad) is connected
  function present(slot) { return slot === 0 || Net.isConnected(1) || padCount() >= 2; }
  function snap(h) {
    var keep = { slot: h.ai ? -1 : h.slot };
    STAT_KEYS.forEach(function (k) { keep[k] = h[k]; });
    return keep;
  }
  function snapshot() { return G.heroes.map(snap); }

  // ---------------------------------------------------------- hero select
  var pick = [{ cls: 'zen', ready: false }, { cls: 'lyra', ready: false }];
  function openSelect() { pick[0].ready = pick[1].ready = false; go('select'); renderSelect(); }
  function cycle(cls, d) { var i = CLASS_ORDER.indexOf(cls); return CLASS_ORDER[(i + d + CLASS_ORDER.length) % CLASS_ORDER.length]; }
  // the players never pick the same hero: skip the one the other player has
  function takenBy(slot, cls) { var o = 1 - slot; return (o === 0 || present(1)) && pick[o].cls === cls; }
  function step(slot, d) { var c = pick[slot].cls; do { c = cycle(c, d); } while (takenBy(slot, c) && c !== pick[slot].cls); pick[slot].cls = c; }
  function fixPicks() { if (present(1) && pick[1].cls === pick[0].cls) { pick[1].ready = false; step(1, 1); } }
  function renderSelect() {
    fixPicks();
    var p2 = present(1), box = $('sel-cards');
    if (!box.children.length) {      // one card per hero, built once from CLASSES
      box.innerHTML = CLASS_ORDER.map(function (c) {
        var C = CLASSES[c];
        return '<div class="sel-card" id="sel-' + c + '" data-tap="pick:' + c + '"><img src="' + C.card + '" alt="' + C.name + '"><div class="tags"></div><span class="cpu"></span>' +
          '<h3>' + C.name + ' <small>' + C.title + '</small></h3><p>' + C.blurb + '</p></div>';
      }).join('');
    }
    var room = G.PARTY_MAX - (p2 ? 2 : 1), comps = {};      // the free places go to the first heroes nobody picked
    CLASS_ORDER.forEach(function (c) { if (room > 0 && pick[0].cls !== c && !(p2 && pick[1].cls === c)) { comps[c] = true; room--; } });
    CLASS_ORDER.forEach(function (c) {
      var tags = '', mine = pick[0].cls === c || (p2 && pick[1].cls === c);
      for (var s = 0; s < 2; s++) {
        if (s === 1 && !p2) continue;
        if (pick[s].cls === c) tags += '<span class="ptag p' + (s + 1) + (pick[s].ready ? ' ready' : '') + '">P' + (s + 1) + (pick[s].ready ? ' ✔' : '') + '</span>';
      }
      var card = $('sel-' + c);
      card.querySelector('.tags').innerHTML = tags;
      card.classList.toggle('picked', mine);
      var cpu = card.querySelector('.cpu');
      cpu.textContent = comps[c] && G.companions ? 'Companion' : '';
      cpu.style.display = comps[c] && G.companions ? '' : 'none';
    });
    $('sel-comp').textContent = G.companions ? 'Up to 3 heroes fight together: companions controlled by the game fill the free places (Options: Companions)'
      : 'Companions are off: only the heroes you pick take part (Options: Companions)';
    $('sel-p2').innerHTML = p2 ? 'Player 2 is here – ◀▶ to choose, ⚔ when ready'
      : 'Player 2: scan the QR code with a second phone to join <div class="qr sel-qr" data-qr></div><b data-room-code></b>';
    Net.renderQr();
  }
  function updateSelect() {
    var changed = false, p2 = present(1);
    for (var s = 0; s < 2; s++) {
      if (s === 1 && !p2) { pick[1].ready = false; continue; }
      var P = Input.pl[s];
      if (!pick[s].ready && (P.pressed('dash') || (Math.abs(P.x) > 0.5 && !P.navLock))) {
        step(s, P.pressed('dash') || P.x > 0 ? 1 : -1); changed = true; Sfx.play('select');
      }
      P.navLock = Math.abs(P.x) > 0.5;
      if (P.pressed('atk')) { pick[s].ready = true; changed = true; Sfx.play('confirm'); }
      if (P.pressed('menu')) { if (pick[s].ready) { pick[s].ready = false; changed = true; } else if (s === 0) { go('title'); return; } }
    }
    if (changed) renderSelect();
    if (pick[0].ready && (!p2 || pick[1].ready)) startGame(p2);
  }
  Input.onPick = function (slot, cls) {
    if (!CLASSES[cls]) return;
    if (screen === 'select') { if (!takenBy(slot, cls)) pick[slot].cls = cls; renderSelect(); return; }
    var h = G.heroFor(slot);
    if (h && h.cls !== cls && (screen === 'play' || screen === 'pause')) {
      var n = G.playAs(h, cls);
      if (screen === 'pause') { CharScreen.hero = n; CharScreen.view = cls; CharScreen.render(); }
    } else if (!h && !G.heroOf(cls, false)) pick[slot].cls = cls;
  };
  // taps (touch screens) and clicks on anything marked data-tap
  window.zcTap = function (what) {
    var a = what.split(':');
    if (screen === 'select') {
      if (a[0] === 'sel') { pick[0].ready = false; step(0, +a[1]); Sfx.play('select'); renderSelect(); }
      if (a[0] === 'pick' && takenBy(0, a[1])) { Sfx.play('select'); return; }       // player 2 has that hero
      if (a[0] === 'pick') {
        pick[0].cls = a[1]; pick[0].ready = true; Sfx.play('confirm');     // tapping a card chooses that hero
        renderSelect();
      }
    } else if (screen === 'pause' && a[0] === 'cs') CharScreen.tap(a[1]);
    else if (screen === 'pause' && a[0] === 'opt') CharScreen.tapOpt(+a[1]);
  };
  document.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el !== document.body) { if (el.getAttribute && el.getAttribute('data-tap')) { window.zcTap(el.getAttribute('data-tap')); return; } el = el.parentNode; }
  });

  // ---------------------------------------------------------- flow
  var SPAWN = { start: { x: 600, y: 470, face: 1 }, bridge: { x: 850, y: 655, face: -1 }, gate: { x: 1018, y: 250, face: -1 } };
  function startGame(withP2) {
    party = [G.newHero(pick[0].cls)];
    party[0].slot = 0;
    if (withP2) { var p = G.newHero(pick[1].cls); p.slot = 1; party.push(p); }
    parked = [null, null];
    G.bench = {};
    Town.progress = { ruins: false, temple: false, peaks: false, abyss: false, gift: false, healed: false, met: {} };
    loadTown(SPAWN.start);
  }
  function loadTown(spawn) {
    Music.stop();
    go('loading');
    $('loading-name').textContent = Town.level.name;
    Assets.loadLevel(Town.level).then(function () {
      G.startTown(party, spawn);
      go('play');
    }).catch(function (e) { $('loading-name').textContent = 'Could not load: ' + e.message; });
  }
  function exitSpawn(levelIndex) { return levelIndex >= 1 ? SPAWN.gate : SPAWN.bridge; }
  Town.onTravel = function (i) { party = snapshot(); loadLevel(i); };
  function loadLevel(i) {
    go('loading');
    $('loading-name').textContent = LEVELS[i].name;
    Assets.loadLevel(LEVELS[i]).then(function () {
      G.startLevel(i, party);
      go('play');
    }).catch(function (e) { $('loading-name').textContent = 'Could not load: ' + e.message; });
  }
  G.onLevelClear = function () {
    party = snapshot();
    var P = Town.progress;
    if (G.levelIndex === 0) P.ruins = true;
    if (G.levelIndex === 1) P.temple = true;
    if (G.levelIndex === 2) P.peaks = true;
    if (G.levelIndex === 3) P.abyss = true;
    var last = G.levelIndex >= 1 && G.levelIndex <= 2 && P.temple && P.peaks && !P.ended;    // both peaks and temple done: the ending
    if (last) P.ended = true;
    if (G.levelIndex === 3) last = true;                                  // the Sorcerer is gone: the final ending
    $('ending-title').textContent = G.levelIndex === 3 ? 'The Dark Sorcerer has fallen!' : 'The Dragon and the Colossus have fallen!';
    $('ending-text').innerHTML = G.levelIndex === 3
      ? 'The Godless Arena crumbles into the void, and the violet light fades from the caves.<br>Zenithia is free – its heroes come home.'
      : 'Fire and frost are quiet, and peace returns to Zenithia… for now.<br>A darker power stirs below the castle, in the Violet Abyss.';
    $('clear-title').textContent = G.level.name + ' cleared!';
    $('clear-stats').innerHTML = 'Monsters defeated: <b>' + G.kills + '</b><br>' + G.heroes.map(function (h) {
      return CLASSES[h.cls].name + (h.ai ? ' (companion)' : '') + ' is now <b>Lv. ' + h.lvl + '</b>';
    }).join(' · ');
    $('clear-next').textContent = last ? 'Press ⚔ to continue' : 'Press ⚔ to return to Zenithia Town';
    G.lastClear = last;
    clearWait = 1.0;
    go('clear');
  };
  G.onGameOver = function () { Music.stopBoss(); Music.fadeOut(1.5); go('over'); };

  // pause menu = character screen (js/charscreen.js)
  CharScreen.onResume = function () { Music.resume(); go('play'); };
  CharScreen.onQuit = function () { Music.stop(); Assets.releaseLevel(); go('title'); };
  CharScreen.onTown = function () {   // leave a level early (Options): back to town with the stats it started with
    loadTown(exitSpawn(G.levelIndex));
  };

  // player 2 drops in / leaves during play
  function syncPlayers() {
    if (!G.level) return;
    var h2 = G.heroFor(1);
    if (present(1) && !h2) {
      var p1 = G.heroes[0];
      var st = parked[1] || G.newHero(pick[1].cls, p1.lvl);
      G.addPlayer(1, st);
    } else if (!present(1) && h2) {
      if ((h2.goneT = (h2.goneT || 0) + 1 / 60) > 4) { parked[1] = snap(h2); G.removePlayer(1); }
    } else if (h2) h2.goneT = 0;
  }

  // ---------------------------------------------------------- phone status
  function phoneStatus() {
    var on = Net.isConnected();
    var t = on ? '✔ ' + Net.statusText : Net.statusText || 'Connecting…';
    var els = document.querySelectorAll('[data-phone-status]');
    for (var i = 0; i < els.length; i++) { els[i].textContent = t; els[i].classList.toggle('ok', on); }
    if (screen === 'select') renderSelect();
  }
  Net.onStatus = function () { phoneStatus(); };

  // each phone gets its own player's bars, cooldowns and hero
  var hudT = 0;
  function sendHud(dt) {
    hudT -= dt;
    if (hudT > 0 || !Net.isConnected()) return;
    hudT = 0.2;
    for (var slot = 0; slot < 2; slot++) {
      if (!Net.isConnected(slot)) continue;
      var h = (screen === 'play' || screen === 'pause') ? G.heroFor(slot) : null;
      if (!h) { Net.send({ m: 'hud', s: screen, p: slot + 1, cls: pick[slot].cls }, slot); continue; }
      var SK = heroSkills(h);
      Net.send({ m: 'hud', s: screen, p: slot + 1, cls: h.cls, hp: Math.ceil(h.hp), mhp: h.maxhp, mp: Math.floor(h.mp), mmp: h.maxmp, pot: h.potions,
        c1: +(h.cd1 / SK.sk1.cd).toFixed(2), c2: +(h.cd2 / SK.sk2.cd).toFixed(2),
        n1: h.mp < SK.sk1.mp, n2: h.mp < SK.sk2.mp, lvl: h.lvl, cd: 0 }, slot);
    }
  }

  // ---------------------------------------------------------- loop
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    Input.update(dt);
    TouchPad.update(dt);
    switch (screen) {
      case 'title':
        if (Input.pressed('atk')) { Sfx.unlock(); Sfx.play('confirm'); openSelect(); }
        break;
      case 'select': updateSelect(); break;
      case 'play':
        syncPlayers();
        if (!Dialog.active) {
          var who = Input.pl[0].pressed('menu') ? 0 : Input.pl[1].pressed('menu') ? 1 : -1;
          if (who >= 0) { Sfx.play('select'); Music.pause(); go('pause'); CharScreen.open(G.heroFor(who) || G.heroes[0]); break; }
        }
        // pause automatically if the only phone drops mid-fight (with two players the other keeps going)
        if (wasConnected && !Net.isConnected() && !TouchPad.on) { CharScreen.tab = 5; Music.pause(); go('pause'); CharScreen.open(G.heroes[0]); break; }
        if (Dialog.active) Dialog.update(dt);
        else G.update(dt);
        G.draw(ctx);
        break;
      case 'pause': CharScreen.update(); break;
      case 'over':
        if (Input.pressed('atk')) { Sfx.play('confirm'); loadLevel(G.levelIndex); }
        if (Input.pressed('menu')) loadTown(exitSpawn(G.levelIndex));
        break;
      case 'clear':
        clearWait -= dt;
        if (Input.pressed('atk') && clearWait <= 0) {     // a short wait: an attack still being mashed doesn't skip it
          Sfx.play('confirm');
          if (!G.lastClear) loadTown(exitSpawn(G.levelIndex));
          else { Assets.releaseLevel(); go('ending'); }
        }
        break;
      case 'ending':
        if (Input.pressed('atk')) loadTown(SPAWN.gate);
        if (Input.pressed('menu')) { Music.stop(); go('title'); }
        break;
    }
    wasConnected = Net.isConnected();
    Music.update(dt);
    sendHud(dt);
    requestAnimationFrame(frame);
  }
  var wasConnected = false, clearWait = 0;

  // ---------------------------------------------------------- boot
  Input.init();
  TouchPad.init();
  Net.start();
  Assets.loadCore().then(function () {
    go('title');
    phoneStatus();
    requestAnimationFrame(frame);
  }).catch(function (e) { $('loading-name').textContent = 'Could not load: ' + e.message; show('loading'); });
  show('loading');
  document.addEventListener('click', function () { Sfx.unlock(); });
})();
