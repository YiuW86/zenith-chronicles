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

  accept: function (c) {
    var self = this;
    c.on('open', function () {
      // Newest phone wins: a reconnecting phone replaces the old link.
      if (self.conn && self.conn !== c) { try { self.conn.close(); } catch (e) {} }
      self.conn = c;
      self.setStatus('connected', 'Phone connected');
      self.send({ m: 'welcome' });
    });
    c.on('data', function (d) { if (c === self.conn && self.onData) self.onData(d); });
    var gone = function () {
      if (c !== self.conn) return;
      self.conn = null;
      self.setStatus('lost', 'Phone disconnected – scan again to reconnect');
    };
    c.on('close', gone);
    c.on('error', gone);
  },

  isConnected: function () { return !!(this.conn && this.conn.open); },

  send: function (msg) {
    if (this.isConnected()) { try { this.conn.send(msg); } catch (e) {} }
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
