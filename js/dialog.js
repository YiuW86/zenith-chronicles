// Conversation box: portrait, name and text that types out; ⚔ continues (or finishes the line),
// and the last line may offer choices (◀▶ / ▲▼ to pick, ⚔ to choose, Menu = last choice).
var Dialog = {
  active: false, lines: [], i: 0, shown: 0, choice: 0, onDone: null, typeT: 0,

  open: function (lines, onDone) {
    if (!lines || !lines.length) return;
    this.lines = lines; this.i = 0; this.onDone = onDone || null; this.active = true;
    document.getElementById('dialog').classList.add('on');
    this.show();
    Net.send({ m: 'screen', s: 'talk' });
  },
  show: function () {
    var L = this.lines[this.i];
    this.shown = 0; this.choice = 0; this.typeT = 0;
    var p = document.getElementById('dlg-portrait');
    if (L.portrait === 'zen' || L.portrait === 'lyra') { p.style.display = ''; p.className = L.portrait; p.style.backgroundImage = ''; }
    else if (L.portrait) { p.style.display = ''; p.className = ''; p.style.backgroundImage = 'url(' + L.portrait + ')'; }
    else p.style.display = 'none';
    document.getElementById('dlg-name').textContent = L.name || '';
    document.getElementById('dlg-text').textContent = '';
    document.getElementById('dlg-choices').innerHTML = '';
    document.getElementById('dlg-next').style.visibility = 'hidden';
    if (L.onShow) L.onShow();
  },
  finishLine: function () {
    var L = this.lines[this.i];
    this.shown = L.text.length;
    document.getElementById('dlg-text').textContent = L.text;
    if (L.choices) this.renderChoices();
    else document.getElementById('dlg-next').style.visibility = 'visible';
  },
  renderChoices: function () {
    var L = this.lines[this.i], self = this;
    document.getElementById('dlg-choices').innerHTML = L.choices.map(function (c, k) {
      return '<span class="' + (k === self.choice ? 'sel' : '') + '">' + c.label + '</span>';
    }).join('');
  },
  close: function (fn) {
    this.active = false;
    document.getElementById('dialog').classList.remove('on');
    Input.clear();
    Net.send({ m: 'screen', s: 'play' });
    if (fn) fn();
    if (this.onDone) { var d = this.onDone; this.onDone = null; d(); }
  },

  update: function (dt) {
    var L = this.lines[this.i];
    if (this.shown < L.text.length) {
      this.typeT += dt;
      var n = Math.min(L.text.length, Math.floor(this.typeT * 55));
      if (n !== this.shown) {
        if (n % 3 === 0) Sfx.play('talk');
        this.shown = n;
        document.getElementById('dlg-text').textContent = L.text.slice(0, n);
        if (n >= L.text.length) this.finishLine();
      }
      if (Input.pressed('atk')) this.finishLine();
      return;
    }
    if (L.choices) {
      var nav = Input.nav;
      if (nav === 'left' || nav === 'up') { this.choice = (this.choice + L.choices.length - 1) % L.choices.length; Sfx.play('select'); this.renderChoices(); }
      if (nav === 'right' || nav === 'down') { this.choice = (this.choice + 1) % L.choices.length; Sfx.play('select'); this.renderChoices(); }
      if (Input.pressed('atk')) { Sfx.play('confirm'); this.close(L.choices[this.choice].fn); }
      else if (Input.pressed('menu')) this.close(L.choices[L.choices.length - 1].fn);
      return;
    }
    if (Input.pressed('atk')) {
      if (this.i < this.lines.length - 1) { this.i++; this.show(); Sfx.play('select'); }
      else this.close();
    } else if (Input.pressed('menu')) this.close();
  }
};
