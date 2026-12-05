// Screens and the main loop: title (with pairing QR) -> loading -> play <-> pause menu -> clear / game over.
(function () {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d', { alpha: false });
  var $ = function (id) { return document.getElementById(id); };
  var screen = 'boot';
  var heroAtLevelStart = null;
  var menuItems = ['equipment', 'skills', 'stats', 'items', 'quests', 'options'];
  var menuSel = 2, optSel = -1;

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
    screen = s; Input.clear();
    if (s === 'title') show('title');
    else if (s === 'play') show(null);
    else show(s);
    if (s === 'pause') renderMenu();
    Net.send({ m: 'screen', s: s });
  }

  // ---------------------------------------------------------- flow
  function startGame() {
    heroAtLevelStart = G.newHero();
    loadLevel(0);
  }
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
    var keep = {};
    ['lvl', 'exp', 'next', 'maxhp', 'maxmp', 'atk', 'def', 'crit', 'potions'].forEach(function (k) { keep[k] = h[k]; });
    keep.potions = Math.max(keep.potions, 2);
    heroAtLevelStart = keep;
    var last = G.levelIndex >= LEVELS.length - 1;
    $('clear-title').textContent = G.level.name + ' cleared!';
    $('clear-stats').innerHTML = 'Monsters defeated: <b>' + G.kills + '</b><br>Zen is now <b>Lv. ' + h.lvl + '</b>';
    $('clear-next').textContent = last ? 'Press ⚔ to continue' : 'Press ⚔ to travel to ' + LEVELS[G.levelIndex + 1].name;
    go('clear');
  };
  G.onGameOver = function () { go('over'); };

  // ---------------------------------------------------------- pause menu
  function renderMenu() {
    var list = $('menu-list');
    list.innerHTML = '';
    menuItems.forEach(function (n, i) {
      var img = document.createElement('img');
      img.src = 'assets/ui/btn_' + n + (i === menuSel ? '_on' : '') + '.png';
      img.className = i === menuSel ? 'sel' : '';
      list.appendChild(img);
    });
    $('menu-panel').innerHTML = panelHtml(menuItems[menuSel]);
  }
  function stat(label, val) { return '<div class="row"><span>' + label + '</span><b>' + val + '</b></div>'; }
  function panelHtml(n) {
    var h = G.hero;
    if (n === 'stats') return '<h2>Stats</h2><div class="cols"><div>' +
      stat('❤ HP', Math.ceil(h.hp) + ' / ' + h.maxhp) + stat('◆ MP', Math.floor(h.mp) + ' / ' + h.maxmp) +
      stat('⚔ ATK', h.atk) + stat('⛨ DEF', h.def) + '</div><div>' + stat('✦ CRIT', Math.round(h.crit * 100) + '%') +
      stat('Level', h.lvl) + stat('EXP', h.exp + ' / ' + h.next) + stat('Potions', h.potions) + '</div></div>' +
      '<div class="xp"><i style="width:' + Math.round(h.exp / h.next * 100) + '%"></i></div>';
    if (n === 'equipment') return '<h2>Equipment</h2>' +
      stat('Knight\'s Blade', 'ATK ' + h.atk) + stat('Steel Helm', 'DEF +' + Math.round(h.def * 0.3)) +
      stat('Crimson Scarf', 'CRIT ' + Math.round(h.crit * 100) + '%') + stat('Iron Cuirass', 'DEF +' + Math.round(h.def * 0.5)) +
      '<p class="flavor">A blade passed down through generations.</p>';
    if (n === 'skills') return '<h2>Skills</h2>' +
      '<div class="skill"><img src="assets/ui/ctl_sk1.png"><div><b>' + SKILLS.sk1.name + '</b> · ' + SKILLS.sk1.mp + ' MP<br>' + SKILLS.sk1.desc + '</div></div>' +
      '<div class="skill"><img src="assets/ui/ctl_sk2.png"><div><b>' + SKILLS.sk2.name + '</b> · ' + SKILLS.sk2.mp + ' MP<br>' + SKILLS.sk2.desc + '</div></div>' +
      '<p class="flavor">Basic attack: press ⚔ up to three times for a combo.</p>';
    if (n === 'items') return '<h2>Items</h2><div class="skill"><img src="assets/ui/ctl_pot.png"><div><b>Red Potion × ' + h.potions +
      '</b><br>Restores 45% HP. Monsters sometimes drop one.</div></div>';
    if (n === 'quests') return '<h2>Quest</h2><p>' + G.level.quest + '</p>' +
      stat('Area', G.level.name) + stat('Wave', Math.max(1, G.wave + 1) + ' / ' + G.level.waves.length) + stat('Defeated', G.kills);
    if (n === 'options') {
      var opts = ['Sound: ' + (Sfx.on ? 'On' : 'Off'), 'Return to title', 'Resume game'];
      return '<h2>Options</h2>' + opts.map(function (o, i) {
        return '<div class="opt' + (i === optSel ? ' sel' : '') + '">' + o + '</div>';
      }).join('') + '<p class="flavor">' + (optSel < 0 ? 'Press ⚔ to choose an option.' : 'Press ⚔ to select, Menu to go back.') + '</p>';
    }
    return '';
  }
  function updateMenu() {
    if (optSel >= 0) {
      if (Input.nav === 'up') { optSel = (optSel + 2) % 3; Sfx.play('select'); renderMenu(); }
      if (Input.nav === 'down') { optSel = (optSel + 1) % 3; Sfx.play('select'); renderMenu(); }
      if (Input.pressed('atk')) {
        Sfx.play('confirm');
        if (optSel === 0) { Sfx.on = !Sfx.on; renderMenu(); }
        else if (optSel === 1) { optSel = -1; Assets.releaseLevel(); go('title'); }
        else { optSel = -1; go('play'); }
      }
      if (Input.pressed('menu')) { optSel = -1; renderMenu(); Input.clear(); }
      return;
    }
    if (Input.nav === 'up') { menuSel = (menuSel + menuItems.length - 1) % menuItems.length; Sfx.play('select'); renderMenu(); }
    if (Input.nav === 'down') { menuSel = (menuSel + 1) % menuItems.length; Sfx.play('select'); renderMenu(); }
    if (Input.pressed('atk') && menuItems[menuSel] === 'options') { optSel = 0; Sfx.play('confirm'); renderMenu(); }
    if (Input.pressed('menu')) go('play');
  }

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
      n1: h.mp < SKILLS.sk1.mp, n2: h.mp < SKILLS.sk2.mp, lvl: h.lvl });
  }

  // ---------------------------------------------------------- loop
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    Input.update(dt);
    switch (screen) {
      case 'title':
        if (Input.pressed('atk')) { Sfx.unlock(); Sfx.play('confirm'); startGame(); }
        break;
      case 'play':
        if (Input.pressed('menu')) { Sfx.play('select'); menuSel = 2; go('pause'); break; }
        // pause automatically if the phone drops mid-fight
        if (wasConnected && !Net.isConnected()) { menuSel = 2; go('pause'); }
        G.update(dt);
        G.draw(ctx);
        break;
      case 'pause': updateMenu(); break;
      case 'over':
        if (Input.pressed('atk')) { Sfx.play('confirm'); loadLevel(G.levelIndex); }
        if (Input.pressed('menu')) { Assets.releaseLevel(); go('title'); }
        break;
      case 'clear':
        if (Input.pressed('atk')) {
          Sfx.play('confirm');
          if (G.levelIndex + 1 < LEVELS.length) loadLevel(G.levelIndex + 1);
          else { Assets.releaseLevel(); go('ending'); }
        }
        break;
      case 'ending':
        if (Input.pressed('atk') || Input.pressed('menu')) go('title');
        break;
    }
    wasConnected = Net.isConnected();
    sendHud(dt);
    requestAnimationFrame(frame);
  }
  var wasConnected = false;

  // ---------------------------------------------------------- boot
  Input.init();
  Net.start();
  Assets.loadCore().then(function () {
    go('title');
    phoneStatus();
    requestAnimationFrame(frame);
  }).catch(function (e) { $('loading-name').textContent = 'Could not load: ' + e.message; show('loading'); });
  show('loading');
  document.addEventListener('click', function () { Sfx.unlock(); });
})();
