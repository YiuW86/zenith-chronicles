// The merchant's shop in Zenithia Town: buy potions and gear, sell gear from the party's bag.
// ◀ ▶ switch between Buy and Sell, ▲ ▼ choose, ⚔ buy / sell, Menu leaves. Touch: tap a row, tap again to buy / sell.
// The stock is new every time the party comes back to town, at the party's level.
var Shop = {
  hero: null, col: 0, sel: [0, 0], stock: [], onClose: null, msg: '',
  POTION: 40, MPOTION: 45,
  $: function (id) { return document.getElementById(id); },

  restock: function () {
    var top = 1, classes = [];
    G.heroes.forEach(function (h) { top = Math.max(top, h.lvl); if (classes.indexOf(h.cls) < 0) classes.push(h.cls); });
    if (!classes.length) classes = ['zen'];
    var lv = Math.max(2, top), out = [];
    // a weapon for every hero in the party, then three other pieces; better pieces as the story goes on
    classes.forEach(function (c) { out.push(Loot.make(0, lv, Math.random() < 0.5 ? 1 : 0, c)); });
    for (var i = 0; i < 3; i++) out.push(Loot.make(1 + Math.floor(Math.random() * 5), lv, Math.random() < 0.25 ? 2 : Math.random() < 0.6 ? 1 : 0));
    this.stock = out;
  },
  open: function (hero) {
    this.hero = hero || G.heroes[0]; this.col = 0; this.sel = [0, 0]; this.msg = 'Welcome! Have a look around.';
    if (!this.stock.length) this.restock();
    this.render();
  },
  buyList: function () { return [{ potion: true }, { potion: true, mp: true }].concat(this.stock); },
  sellList: function () { return G.bag.slice().sort(function (a, b) { return a.slot - b.slot || b.r - a.r; }); },

  row: function (x, i, col) {
    var h = this.hero, on = i === this.sel[col] && col === this.col, tap = 'shop:' + col + ':' + i;
    if (x.potion) {
      return '<div class="sh-row' + (on ? ' focus' : '') + '" data-tap="' + tap + '"><img src="assets/ui/' + (x.mp ? 'mpotion' : 'potion') + '.png"><div><b>' + (x.mp ? 'Blue' : 'Red') +
        ' Potion</b> <small>for ' + CLASSES[h.cls].name + ' · ' + (x.mp ? h.mpots || 0 : h.potions) + ' / 9</small><p>Restores ' + (x.mp ? '50% of max MP' : '45% of max HP') + '.</p></div><em>' +
        (x.mp ? this.MPOTION : this.POTION) + ' g</em></div>';
    }
    var fits = Loot.fits(x, h.cls), cmp = fits ? Loot.diffText(x, h.gear[x.slot]) : '<span>' + CLASSES[x.cls].name + '\'s weapon</span>';
    var price = col === 0 ? Loot.price(x) : Loot.value(x);
    return '<div class="sh-row' + (on ? ' focus' : '') + '" data-tap="' + tap + '"><img class="rar' + x.r + '" src="' + Loot.icon(x, h.cls) + '"><div><b style="color:' + Loot.RAR[x.r].ink + '">' + x.name +
      '</b> <small>' + Loot.SLOTS[x.slot] + ' · Lv ' + x.lv + '</small><p>' + Loot.bonusText(x.bonus) + '</p><p class="cmp">' + cmp + '</p></div><em>' + price + ' g</em></div>';
  },
  list: function (items, col) {
    var self = this, n = items.length, from = Math.max(0, Math.min(this.sel[col] - 2, n - 5));
    if (!n) return '<p class="sh-empty">' + (col ? 'The bag is empty.' : 'Sold out!') + '</p>';
    return (from > 0 ? '<p class="sh-more">▲ ' + from + ' more</p>' : '') +
      items.slice(from, from + 5).map(function (x, j) { return self.row(x, from + j, col); }).join('') +
      (from + 5 < n ? '<p class="sh-more">▼ ' + (n - from - 5) + ' more</p>' : '');
  },
  render: function () {
    var buy = this.buyList(), sell = this.sellList();
    this.sel[0] = Math.min(this.sel[0], buy.length - 1); this.sel[1] = Math.max(0, Math.min(this.sel[1], sell.length - 1));
    this.$('shop-gold').textContent = G.gold + ' g';
    this.$('shop-who').textContent = 'Shopping for ' + CLASSES[this.hero.cls].name + ' · Bag ' + G.bag.length + ' / ' + Loot.BAG_MAX;
    this.$('shop-buy').innerHTML = this.list(buy, 0);
    this.$('shop-sell').innerHTML = this.list(sell, 1);
    this.$('shop-buyh').className = 'sh-col-h' + (this.col === 0 ? ' on' : '');
    this.$('shop-sellh').className = 'sh-col-h' + (this.col === 1 ? ' on' : '');
    this.$('shop-msg').textContent = this.msg;
  },
  act: function () {
    var h = this.hero;
    if (this.col === 0) {
      var x = this.buyList()[this.sel[0]]; if (!x) return;
      if (x.potion) {
        var key = x.mp ? 'mpots' : 'potions', cost = x.mp ? this.MPOTION : this.POTION;
        if ((h[key] || 0) >= 9) { this.msg = CLASSES[h.cls].name + ' can\'t carry more of those.'; Sfx.play('select'); }
        else if (G.gold < cost) { this.msg = 'Not enough gold.'; Sfx.play('select'); }
        else { G.gold -= cost; h[key] = (h[key] || 0) + 1; this.msg = 'A ' + (x.mp ? 'Blue' : 'Red') + ' Potion for ' + CLASSES[h.cls].name + '!'; Sfx.play('potion'); }
      } else {
        var p = Loot.price(x);
        if (G.gold < p) { this.msg = 'Not enough gold.'; Sfx.play('select'); }
        else if (G.bag.length >= Loot.BAG_MAX) { this.msg = 'The bag is full – sell something first.'; Sfx.play('select'); }
        else {
          G.gold -= p; this.stock.splice(this.stock.indexOf(x), 1); G.bag.push(x);
          this.msg = x.name + ' is in the bag. Equip it from the menu (Equipment).'; Sfx.play('confirm');
        }
      }
    } else {
      var it = this.sellList()[this.sel[1]]; if (!it) return;
      var v = Loot.value(it); G.gold += v; G.bag.splice(G.bag.indexOf(it), 1);
      this.msg = 'Sold ' + it.name + ' for ' + v + ' g.'; Sfx.play('potion');
    }
    this.render();
  },
  tap: function (col, i) {
    if (this.col === col && this.sel[col] === i) { this.act(); return; }
    this.col = col; this.sel[col] = i; Sfx.play('select'); this.render();
  },
  update: function () {
    var nav = Input.nav, changed = false, n = (this.col ? this.sellList() : this.buyList()).length;
    if (Input.pressed('menu')) { Input.clear(); if (this.onClose) this.onClose(); return; }
    if (nav === 'left' && this.col === 1) { this.col = 0; changed = true; }
    if (nav === 'right' && this.col === 0) { this.col = 1; changed = true; }
    if (nav === 'up' && this.sel[this.col] > 0) { this.sel[this.col]--; changed = true; }
    if (nav === 'down' && this.sel[this.col] < n - 1) { this.sel[this.col]++; changed = true; }
    if (Input.pressed('atk')) { Input.clear(); this.act(); return; }
    if (changed) { Sfx.play('select'); this.render(); }
  }
};
