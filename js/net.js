// TV side of the phone-as-gamepad link.
// The TV hosts a PeerJS "room"; the phone opens controller.html?room=CODE (from the QR code)
// and connects straight to the TV over WebRTC. PeerJS's free cloud server is only used
// for the handshake; button presses then go phone -> TV directly.
var Net = {
  peer: null,
  conn: null,
  roomCode: null,
  status: 'off',      // off | starting | waiting | connected | lost | error
  statusText: '',
  onData: null,       // function(msg)
  onStatus: null,     // function(status, text)

  makeCode: function () {
    var chars = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alike characters
    var s = '';
    for (var i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  },

  controllerUrl: function () {
    if (location.protocol === 'file:') return '';
    return new URL('controller.html?room=' + this.roomCode, location.href).href;
  },

  start: function () {
    var self = this;
    if (this.peer && !this.peer.destroyed) return;
    if (typeof Peer === 'undefined') { this.setStatus('error', 'Connection library missing'); return; }
    var saved = null;
    try { saved = sessionStorage.getItem('zc-room'); } catch (e) {}
    this.roomCode = saved || this.makeCode();
    this.setStatus('starting', 'Setting up connection…');
    this.renderQr();   // the address is known already; it works as soon as the server answers
    this.peer = new Peer('zc-' + this.roomCode, { debug: 1 });

    this.peer.on('open', function () {
      try { sessionStorage.setItem('zc-room', self.roomCode); } catch (e) {}
      if (!self.isConnected()) self.setStatus('waiting', 'Scan the QR code with your phone');
      self.renderQr();
    });
    this.peer.on('connection', function (c) { self.accept(c); });
    this.peer.on('disconnected', function () {
      // lost the handshake server only (an open phone link keeps working); retry gently
      setTimeout(function () { if (self.peer && !self.peer.destroyed && self.peer.disconnected) self.peer.reconnect(); }, 4000);
    });
    this.peer.on('error', function (err) {
      if (err.type === 'unavailable-id') {
        try { sessionStorage.removeItem('zc-room'); } catch (e) {}
        self.peer.destroy(); self.peer = null; self.start();
      } else if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') {
        self.setStatus('error', 'Can\'t reach the connection server. Keyboard / remote still work.');
      } else { console.warn('Peer error', err); }
    });
  },

  // Two phones can join: each gets a player slot. A phone that reconnects (same phone id) gets its slot back.
  accept: function (c) {
    var self = this;
    c.on('open', function () {
      var pid = (c.metadata && c.metadata.pid) || c.peer, slot = -1, i;
      for (i = 0; i < 2; i++) if (self.pids[i] === pid) slot = i;            // the same phone coming back
      if (slot < 0) {
        // with on-screen touch controls player 1 is the person holding the device, so phones start at player 2
        var order = (typeof TouchPad !== 'undefined' && TouchPad.on) ? [1, 0] : [0, 1];
        for (i = 0; i < 2 && slot < 0; i++) if (!self.isConnected(order[i])) slot = order[i];
      }
      if (slot < 0) { try { c.send({ m: 'full' }); } catch (e) {} setTimeout(function () { c.close(); }, 500); return; }
      var old = self.conns[slot];
      if (old && old !== c) { try { old.close(); } catch (e) {} }
      self.conns[slot] = c; self.pids[slot] = pid;
      self.updateStatus();
      try { c.send({ m: 'welcome', p: slot + 1 }); } catch (e) {}
      if (self.onJoin) self.onJoin(slot);
    });
    c.on('data', function (d) { var s = self.conns.indexOf(c); if (s >= 0 && self.onData) self.onData(d, s); });
    var gone = function () {
      var s = self.conns.indexOf(c);
      if (s < 0) return;
      self.conns[s] = null;
      self.updateStatus();
      if (self.onLeave) self.onLeave(s);
    };
    c.on('close', gone);
    c.on('error', gone);
  },
  conns: [null, null], pids: [null, null],
  onJoin: null, onLeave: null,

  updateStatus: function () {
    var n = this.count();
    if (n === 2) this.setStatus('connected', 'Two phones connected');
    else if (n === 1) this.setStatus('connected', 'Phone connected (P' + (this.isConnected(0) ? 1 : 2) + ') – a second phone can join');
    else this.setStatus('lost', 'Phone disconnected – scan again to reconnect');
  },

  // slot given: that phone; no slot: any phone
  isConnected: function (slot) {
    if (slot === undefined) return this.isConnected(0) || this.isConnected(1);
    var c = this.conns[slot];
    return !!(c && c.open);
  },
  count: function () { return (this.isConnected(0) ? 1 : 0) + (this.isConnected(1) ? 1 : 0); },

  send: function (msg, slot) {
    for (var i = 0; i < 2; i++) {
      if (slot !== undefined && slot !== i) continue;
      if (this.isConnected(i)) { try { this.conns[i].send(msg); } catch (e) {} }
    }
  },

  setStatus: function (s, text) {
    this.status = s; this.statusText = text;
    if (this.onStatus) this.onStatus(s, text);
  },

  // Fills every [data-qr] box and [data-room-code] on the page
  renderQr: function () {
    if (!this.roomCode) return;
    var url = this.controllerUrl();
    var code = this.roomCode.toUpperCase();
    var els = document.querySelectorAll('[data-room-code]');
    for (var i = 0; i < els.length; i++) els[i].textContent = code;
    var boxes = document.querySelectorAll('[data-qr]');
    for (var j = 0; j < boxes.length; j++) {
      var box = boxes[j];
      if (box.getAttribute('data-made') === this.roomCode) continue;
      if (!url) { box.textContent = 'Host online to get a QR code'; continue; }
      var qr = qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      box.innerHTML = '<img alt="QR code" src="' + qr.createDataURL(8, 2) + '">';
      box.setAttribute('data-made', this.roomCode);
    }
    var u = document.querySelectorAll('[data-room-url]');
    for (var k = 0; k < u.length; k++) u[k].textContent = url;
  }
};
