// Phone gamepad: connects to the TV's room over WebRTC (PeerJS) and streams the stick + buttons.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var peer = null, conn = null, code = null, retryT = null;
  var state = { x: 0, y: 0, b: 0 };
  var lastSent = '';

  // ------------------------------------------------ connect
  var params = new URLSearchParams(location.search);
  var initial = (params.get('room') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!initial) { try { var last = localStorage.getItem('zc-last-room'); if (last) $('code').value = last.toUpperCase(); } catch (e) {} }
  if (initial) $('code').value = initial.toUpperCase();

  function setConn(text, ok) {
    $('conn').textContent = text; $('conn').className = ok ? 'ok' : '';
    $('join-msg').textContent = ok ? '' : text;
  }

  function connect(c) {
    code = c.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (code.length < 4) { $('join-msg').textContent = 'Enter the code shown on the TV'; return; }
    try { history.replaceState(null, '', '?room=' + code); localStorage.setItem('zc-last-room', code); } catch (e) {}
    $('join').style.display = 'none';
    $('pad').classList.add('on');
    setConn('Connecting to ' + code.toUpperCase() + '…');
    if (!peer || peer.destroyed) {
      peer = new Peer({ debug: 1 });
      peer.on('open', open);
      peer.on('disconnected', function () { setTimeout(function () { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 3000); });
      peer.on('error', function (err) {
        if (err.type === 'peer-unavailable') setConn('No game with code ' + code.toUpperCase() + ' – is the TV on the title screen?');
        else setConn('Connection problem – retrying…');
        retry();
      });
    } else if (peer.open) open();
  }

  function open() {
    if (conn) { try { conn.close(); } catch (e) {} }
    conn = peer.connect('zc-' + code, { reliable: false, serialization: 'json', metadata: { pid: phoneId() } });
    conn.on('open', function () { setConn('Connected', true); vibrate(40); send(true); });
    conn.on('data', onData);
    conn.on('close', function () { setConn('Disconnected – reconnecting…'); retry(); });
    conn.on('error', function () { retry(); });
  }

  // a stable id for this phone, so after a reconnect the TV gives it the same player slot
  function phoneId() {
    var id = null;
    try { id = localStorage.getItem('zc-pid'); if (!id) { id = Math.random().toString(36).slice(2, 10); localStorage.setItem('zc-pid', id); } } catch (e) {}
    return id || 'p' + Math.random().toString(36).slice(2, 8);
  }

  function retry() {
    clearTimeout(retryT);
    retryT = setTimeout(function () { if (!conn || !conn.open) { if (peer && peer.open) open(); else if (peer) peer.reconnect(); } }, 2500);
  }

  $('go').onclick = function () { $('start').classList.add('off'); connect($('code').value); goFullscreen(); };
  if (initial) connect(initial);

  // ------------------------------------------------ TV -> phone
  function onData(d) {
    if (!d) return;
    if (d.m === 'buzz') vibrate(d.ms || 40);
    if (d.m === 'full') setConn('This game already has two players.');
    if (d.m === 'welcome' && d.p) showPlayer(d.p);
    if (d.m === 'hud' && d.p) showPlayer(d.p);
    if (d.m === 'hud' && d.cls) showHero(d.cls);
    if (d.m === 'hud' && d.hp !== undefined) {
      $('hp').style.width = (100 * d.hp / d.mhp) + '%'; $('hpt').textContent = 'HP ' + d.hp + ' / ' + d.mhp;
      $('mp').style.width = (100 * d.mp / d.mmp) + '%'; $('mpt').textContent = 'MP ' + d.mp + ' / ' + d.mmp;
      $('potc').textContent = d.pot; $('mpotc').textContent = d.mpot || 0;
      cd('b-sk1', d.c1, d.n1); cd('b-sk2', d.c2, d.n2);
    }
    if (d.m === 'hud' && d.i1) skillIcons(d.i1, d.i2);     // the skills the hero has on its two buttons
  }
  function cd(id, frac, nomp) {
    var el = $(id), c = el.querySelector('.cd');
    el.classList.toggle('nomp', !!nomp);
    if (frac > 0) {
      c.style.display = 'block';
      var deg = Math.round(frac * 360);
      c.style.background = 'conic-gradient(rgba(0,0,0,0.65) ' + deg + 'deg, transparent ' + deg + 'deg)';
    } else c.style.display = 'none';
  }
  function showPlayer(p) { var el = $('player'); el.textContent = 'P' + p; el.className = p === 2 ? 'p2' : ''; el.style.display = 'inline-block'; }
  // hero buttons: the chosen hero is highlighted, and the skill buttons show that hero's skills
  var curHero = null;
  var ICONS = { zen: ['assets/ui/ctl_sk1.png', 'assets/ui/ctl_sk2.png'], lyra: ['assets/ui/cs/lsk0.png', 'assets/ui/cs/lsk1.png'], aelric: ['assets/ui/cs/ask0.png', 'assets/ui/cs/ask1.png'], darius: ['assets/ui/cs/dsk0.png', 'assets/ui/cs/dsk1.png'], nyx: ['assets/ui/cs/nsk0.png', 'assets/ui/cs/nsk2.png'] };
  function showHero(c) {
    if (c === curHero || !ICONS[c]) return;
    curHero = c;
    var bs = document.querySelectorAll('#heroes .hero');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-c') === c);
    skillIcons(ICONS[c][0], ICONS[c][1]);
  }
  var curIcons = '';
  function skillIcons(a, b) {
    if (a + b === curIcons) return; curIcons = a + b;
    $('b-sk1').style.backgroundImage = 'url(' + a + ')'; $('b-sk2').style.backgroundImage = 'url(' + b + ')';
  }
  function pickHero(c) { if (conn && conn.open) try { conn.send({ m: 'pick', c: c }); } catch (e) {} showHero(c); vibrate(15); }
  var hb = document.querySelectorAll('#heroes .hero');
  for (var hi = 0; hi < hb.length; hi++) (function (b) {
    b.addEventListener('touchstart', function (e) { e.preventDefault(); e.stopPropagation(); pickHero(b.getAttribute('data-c')); }, { passive: false });
    b.addEventListener('click', function () { pickHero(b.getAttribute('data-c')); });
  })(hb[hi]);

  // under ~25 ms many phone motors don't spin up at all, so shorter pulses are raised to that
  function vibrate(ms) { if (navigator.vibrate) try { navigator.vibrate(Math.max(25, ms)); } catch (e) {} }

  // ------------------------------------------------ phone -> TV
  function send(force) {
    if (!conn || !conn.open) return;
    var msg = { m: 's', x: +state.x.toFixed(2), y: +state.y.toFixed(2), b: state.b };
    var key = msg.x + ',' + msg.y + ',' + msg.b;
    if (!force && key === lastSent) return;
    lastSent = key;
    try { conn.send(msg); } catch (e) {}
  }
  // Steady 30 Hz stream (the channel is unreliable, so state is resent rather than events)
  setInterval(function () { lastSent = ''; send(true); }, 33);

  // ------------------------------------------------ touch handling
  var stick = $('stick'), knob = $('knob');
  var stickId = null;
  var touchBtn = {};       // touch id -> button bit
  var menuDown = false;

  // editable layout (✎ Layout): drag / resize the stick and the buttons, saved on this phone (js/padlayout.js)
  var layout = new PadEditor({ key: 'zc-pad-phone', ids: ['stick', 'b-atk', 'b-dash', 'b-jump', 'b-sk1', 'b-sk2', 'b-pot', 'b-mpot'],
    onStart: function () { releaseStick(); touchBtn = {}; menuDown = false; refreshButtons(); } });
  layout.apply(); window.zcPadLayout = layout;
  function editLayout(e) { if (e) { e.preventDefault(); e.stopPropagation(); } layout.start(); vibrate(20); }
  $('layout').addEventListener('touchstart', editLayout, { passive: false });
  $('layout').addEventListener('click', editLayout);
  $('layout').addEventListener('mousedown', function (e) { e.stopPropagation(); });
  // the stick works anywhere on its side of the screen (left by default, or wherever it was moved)
  function inStickZone(x) {
    var c = layout.home('stick'), w = window.innerWidth;
    return c && c.x > w / 2 ? x > w * 0.55 : x < w * 0.45;
  }

  function stickCenter() { var r = stick.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; }

  function moveStick(t) {
    var c = stickCenter();
    var dx = t.clientX - c.x, dy = t.clientY - c.y;
    var max = c.r * 0.75, d = Math.sqrt(dx * dx + dy * dy);
    if (d > max) { dx *= max / d; dy *= max / d; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    var nx = dx / max, ny = dy / max;
    if (Math.sqrt(nx * nx + ny * ny) < 0.18) { nx = 0; ny = 0; }
    state.x = nx; state.y = ny;
  }
  function releaseStick() { stickId = null; state.x = state.y = 0; knob.style.transform = ''; }

  function btnAt(x, y) {
    var el = document.elementFromPoint(x, y);
    while (el && el !== document.body) { if (el.dataset && el.dataset.b) return el; el = el.parentNode; }
    return null;
  }
  function refreshButtons() {
    var b = menuDown ? 16 : 0;
    var els = document.querySelectorAll('.btn');
    for (var i = 0; i < els.length; i++) els[i].classList.remove('down');
    for (var id in touchBtn) if (touchBtn[id]) { b |= +touchBtn[id].dataset.b; touchBtn[id].classList.add('down'); }
    if ((b & ~state.b) & 111) vibrate(12);
    state.b = b;
    send();
  }

  function onTouch(e) {
    e.preventDefault();
    if (layout.editing) return;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (e.type === 'touchstart') {
        if (t.target.id === 'menu') { menuDown = true; continue; }
        var onBtn = btnAt(t.clientX, t.clientY);
        if (!onBtn && stickId === null && inStickZone(t.clientX)) { stickId = t.identifier; moveStick(t); }
        else touchBtn[t.identifier] = onBtn;
      } else if (e.type === 'touchmove') {
        if (t.identifier === stickId) moveStick(t);
        else if (t.identifier in touchBtn) touchBtn[t.identifier] = btnAt(t.clientX, t.clientY); // slide between buttons
      } else { // end / cancel
        if (t.identifier === stickId) releaseStick();
        if (t.target.id === 'menu') menuDown = false;
        delete touchBtn[t.identifier];
      }
    }
    refreshButtons(); send();
  }
  var pad = $('pad');
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (n) { pad.addEventListener(n, onTouch, { passive: false }); });
  // the start overlay: one tap -> fullscreen + landscape lock + screen wake lock
  var startEl = $('start');
  var standalone = (window.matchMedia && matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) || navigator.standalone;
  var canFs = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  if (!canFs && !standalone) $('ios-tip').classList.add('on');
  function begin(e) { if (e) e.preventDefault(); e && e.stopPropagation(); startEl.classList.add('off'); goFullscreen(); }
  startEl.addEventListener('touchend', begin, { passive: false });
  startEl.addEventListener('click', begin);
  startEl.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
  // if fullscreen was left (swipe, back gesture), the next touch goes back in
  pad.addEventListener('touchend', function () { if (!isFullscreen() && !standalone && !layout.editing) goFullscreen(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

  // mouse fallback for testing on a computer
  var mouseDown = false;
  pad.addEventListener('mousedown', function (e) {
    if (layout.editing) return;
    mouseDown = true;
    if (e.target.id === 'menu') { menuDown = true; refreshButtons(); return; }
    var onBtn = btnAt(e.clientX, e.clientY);
    if (!onBtn && inStickZone(e.clientX)) { stickId = 'm'; moveStick(e); send(); }
    else { touchBtn.m = onBtn; refreshButtons(); }
  });
  window.addEventListener('mousemove', function (e) { if (mouseDown && stickId === 'm') { moveStick(e); send(); } });
  window.addEventListener('mouseup', function () {
    mouseDown = false; menuDown = false;
    if (stickId === 'm') releaseStick();
    delete touchBtn.m; refreshButtons();
  });

  // keep the screen on and go fullscreen landscape when possible
  function goFullscreen() {
    var de = document.documentElement;
    if (isFullscreen()) { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () {}); return; }
    var p = de.requestFullscreen ? de.requestFullscreen() : de.webkitRequestFullscreen ? de.webkitRequestFullscreen() : null;
    if (p && p.then) p.then(function () {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
    }).catch(function () {});
    if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () {});
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () {});
  });
})();
