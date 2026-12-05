// Screens and the main loop: title (with pairing QR) -> town hub <-> levels; pause = character screen.
(function () {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d', { alpha: false });
  var $ = function (id) { return document.getElementById(id); };
  var screen = 'boot';
  var heroAtLevelStart = null;

  function fit() {
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    var st = document.getElementById('stage').style;
    st.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit); fit();

  function show(id) {
    ['title', 'loading', 'pause', 'over', 'clear', 'ending'].forEach(function (n) {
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
    if (s === 'pause') CharScreen.open();
    Net.send({ m: 'screen', s: s });
  }

  // ---------------------------------------------------------- flow
  var SPAWN = { start: { x: 600, y: 470, face: 1 }, bridge: { x: 850, y: 655, face: -1 }, gate: { x: 1018, y: 250, face: -1 } };
  function snapshot() {
    var keep = {}, h = G.hero;
    STAT_KEYS.forEach(function (k) { keep[k] = h[k]; });
    return keep;
  }
  function startGame() {
    heroAtLevelStart = G.newHero();
    Town.progress = { ruins: false, temple: false, gift: false, healed: false, met: {} };
    loadTown(SPAWN.start);
  }
  function loadTown(spawn) {
    go('loading');
    $('loading-name').textContent = Town.level.name;
    Assets.loadLevel(Town.level).then(function () {
      G.startTown(heroAtLevelStart, spawn);
      go('play');
    }).catch(function (e) { $('loading-name').textContent = 'Could not load: ' + e.message; });
  }
  function exitSpawn(levelIndex) { return levelIndex === 1 ? SPAWN.gate : SPAWN.bridge; }
  Town.onTravel = function (i) { heroAtLevelStart = snapshot(); loadLevel(i); };
  function loadLevel(i) {
    go('loading');
    $('loading-name').textContent = LEVELS[i].name;
    Assets.loadLevel(LEVELS[i]).then(function () {
      G.startLevel(i, heroAtLevelStart);
      go('play');
    }).catch(function (e) { $('loading-name').textContent = 'Could not load: ' + e.message; });
  }
  G.onLevelClear = function () {
    var h = G.hero;
    heroAtLevelStart = snapshot();
    if (G.levelIndex === 0) Town.progress.ruins = true;
    if (G.levelIndex === 1) Town.progress.temple = true;
    var last = G.levelIndex >= LEVELS.length - 1;
    $('clear-title').textContent = G.level.name + ' cleared!';
    $('clear-stats').innerHTML = 'Monsters defeated: <b>' + G.kills + '</b><br>Zen is now <b>Lv. ' + h.lvl + '</b>';
    $('clear-next').textContent = last ? 'Press ⚔ to continue' : 'Press ⚔ to return to Zenithia Town';
    go('clear');
  };
  G.onGameOver = function () { go('over'); };

  // pause menu = character screen (js/charscreen.js)
  CharScreen.onResume = function () { go('play'); };
  CharScreen.onQuit = function () { Assets.releaseLevel(); go('title'); };
  CharScreen.onTown = function () {   // leave a level early (Options): back to town with the stats it started with
    loadTown(exitSpawn(G.levelIndex));
  };

  // ---------------------------------------------------------- phone status
  function phoneStatus() {
    var on = Net.isConnected();
    var t = on ? '✔ Phone gamepad connected' : Net.statusText || 'Connecting…';
    var els = document.querySelectorAll('[data-phone-status]');
    for (var i = 0; i < els.length; i++) { els[i].textContent = t; els[i].classList.toggle('ok', on); }
  }
  Net.onStatus = function () { phoneStatus(); };

  var hudT = 0;
  function sendHud(dt) {
    hudT -= dt;
    if (hudT > 0 || !Net.isConnected()) return;
    hudT = 0.2;
    var h = G.hero;
    if (!h) { Net.send({ m: 'hud', s: screen }); return; }
    Net.send({ m: 'hud', s: screen, hp: Math.ceil(h.hp), mhp: h.maxhp, mp: Math.floor(h.mp), mmp: h.maxmp, pot: h.potions,
      c1: +(h.cd1 / SKILLS.sk1.cd).toFixed(2), c2: +(h.cd2 / SKILLS.sk2.cd).toFixed(2),
      n1: h.mp < SKILLS.sk1.mp, n2: h.mp < SKILLS.sk2.mp, lvl: h.lvl, cd: +((h.dashCd || 0) / 0.65).toFixed(2) });
  }

  // ---------------------------------------------------------- loop
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    Input.update(dt);
    TouchPad.update(dt);
    switch (screen) {
      case 'title':
        if (Input.pressed('atk')) { Sfx.unlock(); Sfx.play('confirm'); startGame(); }
        break;
      case 'play':
        if (!Dialog.active && Input.pressed('menu')) { Sfx.play('select'); go('pause'); break; }
        // pause automatically if the phone drops mid-fight
        if (wasConnected && !Net.isConnected()) { CharScreen.tab = 5; go('pause'); break; }  // Options shows the QR code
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
        if (Input.pressed('atk')) {
          Sfx.play('confirm');
          if (G.levelIndex + 1 < LEVELS.length) loadTown(exitSpawn(G.levelIndex));
          else { Assets.releaseLevel(); go('ending'); }
        }
        break;
      case 'ending':
        if (Input.pressed('atk')) loadTown(SPAWN.gate);
        if (Input.pressed('menu')) go('title');
        break;
    }
    wasConnected = Net.isConnected();
    sendHud(dt);
    requestAnimationFrame(frame);
  }
  var wasConnected = false;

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
