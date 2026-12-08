// Zenith Chronicles – core gameplay: hero, monsters, bosses, waves, effects, HUD.
// Fixed 1280x720 canvas. Each level is one arena (its background loads once per level);
// monsters arrive in waves and the last wave is a boss.
var W = 1280, H = 720;

// ---------------------------------------------------------------- data
var LEVELS = [
  {
    name: 'Whispering Ruins', bg: 'forest',
    sheets: ['slime_blue', 'slime_green', 'mobs1', 'sprout', 'flytrap', 'eyeflower', 'cactus'],
    floor: { top: 470, bot: 695, tl: 30, tr: 1250, bl: 20, br: 1260 },
    quest: 'Clear the slimes and the wild plants from the old forest ruins and defeat the King Slime.',
    waves: [
      [['slime', 2], ['sprout', 2]],
      [['sprout', 2], ['gslime', 2], ['cactus', 1]],
      [['wolf', 2], ['bee', 2], ['eyeflower', 1]],
      [['flytrap', 2], ['eyeflower', 2], ['sprout', 1]],
      [['mushroom', 2], ['cactus', 2], ['gslime', 1], ['wolf', 1]],
      [['kingslime', 1], ['sprout', 2]]
    ]
  },
  {
    name: 'Sky Temple', bg: 'temple',
    sheets: ['slime_purple', 'mobs2', 'dragon', 'imp', 'batdemon', 'brute', 'eyeorb'],
    floor: { top: 360, bot: 695, tl: 300, tr: 980, bl: 90, br: 1190 },
    quest: 'Climb to the Sky Temple, drive out the demons and face the Ancient Dragon.',
    waves: [
      [['skeleton', 2], ['imp', 2]],
      [['skeleton', 2], ['archer', 1], ['batdemon', 2]],
      [['ghost', 2], ['bat', 2], ['pslime', 2]],
      [['brute', 1], ['imp', 2], ['eyeorb', 1]],
      [['golem', 1], ['archer', 2], ['eyeorb', 1], ['batdemon', 1]],
      [['dragon', 1], ['imp', 1]]
    ]
  },
  {
    name: 'Frostfall Peaks', bg: 'snow',
    sheets: ['wind', 'frostgolem'],
    floor: { top: 485, bot: 695, tl: 40, tr: 1240, bl: 20, br: 1260 },
    quest: 'Brave the frozen pass and shatter the Frost Colossus.',
    waves: [
      [['wind', 3]],
      [['wind', 2], ['frostgolem', 1]],
      [['frostgolem', 2], ['wind', 2]],
      [['wind', 3], ['frostgolem', 2]],
      [['colossus', 1], ['wind', 2]]
    ]
  },
  {
    // side-scrolling: a long cave (background in 1024 px tiles), fights where the camera stops,
    // then floating islands (falling between them is fatal) and the Godless Arena, where the Dark Sorcerer waits
    name: 'The Violet Abyss', bg: 'abyss', tiles: 6, tileW: 1024, worldW: 5869, scroll: true, music: 'violet_arch',
    sheets: ['imp', 'batdemon', 'brute', 'eyeorb', 'slime_purple', 'mobs2', 'sorcerer'],
    floor: { top: 574, bot: 602 },
    islands: [[0, 4139], [4229, 4479], [4569, 4989], [5079, 5399], [5489, 5869]],   // solid ground (x ranges)
    room: 4589,       // the camera stops here for the boss
    quest: 'Descend into the Violet Abyss, cross the floating stones and defeat the Dark Sorcerer in the Godless Arena.',
    // cam: where the camera stops for a fight
    segs: [
      { cam: 500, waves: [[['imp', 2], ['pslime', 2]], [['skeleton', 2], ['batdemon', 1], ['imp', 1]]] },
      { cam: 1700, waves: [[['brute', 1], ['imp', 2]], [['eyeorb', 2], ['archer', 1], ['ghost', 2]]] },
      { cam: 2850, waves: [[['batdemon', 2], ['pslime', 2], ['skeleton', 1]], [['brute', 1], ['eyeorb', 1], ['ghost', 2], ['archer', 1]]] }
    ],
    waves: []
  }
];

// face: which way the art looks (1 = right, -1 = left). ai: hop | melee | fly | ranged | king | dragon
var MOBS = {
  slime:    { name: 'Slime',        sheet: 'slime_blue',   slime: true, hp: 70,  atk: 22, def: 2,  spd: 80,  exp: 14, scale: 1.0, r: 34, ai: 'hop' },
  gslime:   { name: 'Poison Slime', sheet: 'slime_green',  slime: true, hp: 110, atk: 28, def: 4,  spd: 90,  exp: 20, scale: 1.05, r: 34, ai: 'hop' },
  pslime:   { name: 'Dark Slime',   sheet: 'slime_purple', slime: true, hp: 220, atk: 48, def: 10, spd: 100, exp: 40, scale: 1.1, r: 36, ai: 'hop' },
  wolf:     { name: 'Grey Wolf',    sheet: 'mobs1', img: 'wolf',     face: 1,  hp: 150, atk: 32, def: 6,  spd: 170, exp: 26, scale: 1.0,  r: 50, ai: 'melee' },
  bee:      { name: 'Stinger Bee',  sheet: 'mobs1', img: 'bee',      face: -1, hp: 80,  atk: 24, def: 2,  spd: 140, exp: 18, scale: 0.85, r: 32, ai: 'fly' },
  mushroom: { name: 'Shroomling',   sheet: 'mobs1', img: 'mushroom', face: -1, hp: 140, atk: 30, def: 8,  spd: 60,  exp: 22, scale: 0.95, r: 36, ai: 'melee' },
  kingslime:{ name: 'King Slime',   sheet: 'mobs1', img: 'kingslime', face: 1, hp: 1100, atk: 45, def: 8, spd: 90,  exp: 200, scale: 2.4, r: 95, ai: 'king', boss: true },
  skeleton: { name: 'Skeleton',     sheet: 'mobs2', img: 'skeleton', face: -1, hp: 230, atk: 46, def: 12, spd: 110, exp: 40, scale: 1.0, r: 44, ai: 'melee' },
  archer:   { name: 'Bone Archer',  sheet: 'mobs2', img: 'archer',   face: -1, hp: 170, atk: 40, def: 8,  spd: 100, exp: 40, scale: 1.0, r: 40, ai: 'ranged' },
  ghost:    { name: 'Wisp Ghost',   sheet: 'mobs2', img: 'ghost',    face: 1,  hp: 180, atk: 42, def: 20, spd: 90,  exp: 44, scale: 0.95, r: 40, ai: 'fly', ghost: true },
  bat:      { name: 'Imp Bat',      sheet: 'mobs2', img: 'bat',      face: 1,  hp: 150, atk: 40, def: 6,  spd: 170, exp: 36, scale: 0.9, r: 44, ai: 'fly' },
  golem:    { name: 'Stone Golem',  sheet: 'mobs2', img: 'golem',    face: -1, hp: 700, atk: 75, def: 25, spd: 55,  exp: 120, scale: 1.35, r: 66, ai: 'melee', heavy: true },
  dragon:   { name: 'Ancient Dragon', sheet: 'dragon', dragon: true, face: 1, hp: 4200, atk: 70, def: 18, spd: 85, exp: 800, scale: 2.5, r: 165, ai: 'dragon', boss: true },
  // animated monsters (sheets with idle / walk / attack / hurt / defeat)
  wind:     { name: 'Gale Spirit',  sheet: 'wind', anims: true, face: 1, hp: 300, atk: 52, def: 10, spd: 150, exp: 60, scale: 1.0, r: 42, ai: 'ranged', shot: 'gust' },
  frostgolem:{ name: 'Frost Golem', sheet: 'frostgolem', anims: true, face: 1, hp: 650, atk: 72, def: 24, spd: 62, exp: 120, scale: 1.0, r: 56, ai: 'melee', heavy: true, element: 'ice' },
  colossus: { name: 'Frost Colossus', sheet: 'frostgolem', anims: true, face: 1, hp: 6000, atk: 82, def: 22, spd: 72, exp: 1200, scale: 2.1, r: 120, ai: 'colossus', boss: true, element: 'ice' },
  // fully animated monsters (idle / walk / run / attack / hurt / defeat, plus their projectile 'shot' and its 'impact')
  //  ai 'hybrid': bites up close, shoots from afar · 'beam': a straight beam down a line · lift: floats above the ground
  sprout:   { name: 'Sproutling', sheet: 'sprout',    full: true, face: 1, hp: 90,  atk: 24, def: 3,  spd: 115, exp: 18, scale: 0.95, r: 34, ai: 'ranged', mshot: true },
  flytrap:  { name: 'Snapjaw',    sheet: 'flytrap',   full: true, face: 1, hp: 260, atk: 40, def: 8,  spd: 72,  exp: 40, scale: 1.0, r: 46, ai: 'hybrid', mshot: true },
  eyeflower:{ name: 'Gazebloom',  sheet: 'eyeflower', full: true, face: 1, hp: 170, atk: 36, def: 5,  spd: 85,  exp: 32, scale: 1.0, r: 38, ai: 'ranged', mshot: true },
  cactus:   { name: 'Pricklet',   sheet: 'cactus',    full: true, face: 1, hp: 230, atk: 34, def: 12, spd: 80,  exp: 34, scale: 1.0, r: 42, ai: 'hybrid', mshot: true },
  imp:      { name: 'Fire Imp',   sheet: 'imp',       full: true, face: 1, hp: 210, atk: 44, def: 8,  spd: 185, exp: 38, scale: 1.0, r: 38, ai: 'melee', element: 'fire' },
  batdemon: { name: 'Dusk Bat',   sheet: 'batdemon',  full: true, face: 1, hp: 190, atk: 42, def: 6,  spd: 150, exp: 42, scale: 0.95, r: 44, ai: 'ranged', mshot: true, lift: 42 },
  brute:    { name: 'Skull Brute', sheet: 'brute',    full: true, face: 1, hp: 820, atk: 80, def: 26, spd: 64,  exp: 140, scale: 1.25, r: 60, ai: 'hybrid', heavy: true, mshot: true },
  eyeorb:   { name: 'Void Eye',   sheet: 'eyeorb',    full: true, face: 1, hp: 260, atk: 50, def: 14, spd: 72,  exp: 50, scale: 1.0, r: 40, ai: 'beam', lift: 24 },
  // the Dark Sorcerer: floats, teleports to either side or high above the heroes (out of reach up there)
  sorcerer: { name: 'The Dark Sorcerer', sheet: 'sorcerer', face: 1, hp: 26700, atk: 84, def: 22, spd: 150, exp: 1600, scale: 1.05, r: 80, ai: 'sorcerer', boss: true, mp: 300 },
  shade:    { name: 'Shade', sheet: 'sorcerer', img: 'shade', face: 1, hp: 170, atk: 42, def: 6, spd: 165, exp: 26, scale: 1.45, r: 34, ai: 'fly', ghost: true }
};

// Playable heroes. A hero's stats = base + level growth + the gear it wears (G.calcStats). Each player picks a different hero.
// equip: the starting gear (one piece per slot: weapon, head, cloak, body, hands, feet).
var CLASSES = {
  zen: {
    name: 'Zen', title: 'Knight', sheet: 'hero', portraits: 'portraits', art: 'assets/ui/cs/zen_full.jpg', card: 'assets/ui/zen.jpg',
    base: { maxhp: 240, maxmp: 120, atk: 18, def: 2, spd: 100, crit: 0.05, acc: 0.92, eva: 0.05, resfire: 0.05, resice: 0.10 },
    grow: { maxhp: 55, maxmp: 14, atk: 7, def: 3 },
    weapon: 'sword', blurb: 'Sword knight. Three-hit combos up close, an ice wave and a ring of fire.',
    melee: true, regen: 4,
    // which frames of the sheet play for each action, and the portrait faces [normal, hurt, low HP]
    look: { walk: 6, attack: [[0, 1], [2, 3], [4, 5]], sk1: [2, 3], skill: [0, 1, 1], hurt: [0, 1], down: [2, 3], death: [0, 1, 2],
      face: [0, 1, 2], faceY: 150, faceS: 0.95 },
    note: 'Sword: press ⚔ up to three times for a combo.',
    equip: [
      { name: 'Knight\'s Blade',   icon: 'eq0', bonus: { atk: 12, crit: 0.05 }, desc: 'A blade passed down through generations.' },
      { name: 'Steel Helm',       icon: 'eq1', bonus: { def: 4, maxhp: 30 },   desc: 'Dented, but it has never failed.' },
      { name: 'Crimson Scarf',    icon: 'eq2', bonus: { eva: 0.05, resfire: 0.05 }, desc: 'Woven with ember thread. It flutters even without wind.' },
      { name: 'Knight Cuirass',   icon: 'eq3', bonus: { def: 6, maxhp: 50 },   desc: 'Light plate worn by the old order of knights.' },
      { name: 'Iron Gauntlets',   icon: 'eq4', bonus: { atk: 4, acc: 0.03 },   desc: 'A steady grip for a steady blade.' },
      { name: 'Swift Greaves',    icon: 'eq5', bonus: { spd: 10, eva: 0.02 },  desc: 'Boots that seem to know the way.' }
    ],
    // every skill: kind 'sk1' (quick cast) or 'sk2' (big cast) sets the timing and animation; unlock: hero level and
    // skill points needed. start: the skills on the two skill buttons for a new hero.
    skills: {
      slash:  { name: 'Crescent Slash', kind: 'sk1', mp: 18, cd: 1.0, mult: 1.7, icon: 'assets/ui/ctl_sk1.png', list: 'assets/ui/cs/sk0.png', desc: 'A frozen crescent wave that pierces every foe in a line.' },
      burst:  { name: 'Flame Burst',    kind: 'sk2', mp: 35, cd: 4.0, mult: 2.4, icon: 'assets/ui/ctl_sk2.png', desc: 'A ring of fire bursts out around Zen, knocking foes back.' },
      fvortex: { name: 'Frost Vortex', kind: 'sk2', mp: 30, cd: 6.0, mult: 0.5, icon: 'assets/ui/cs/sk1.png', unlock: { lvl: 4, sp: 1 },
        desc: 'A whirling storm of ice ahead of Zen that drags foes into its centre and hits them again and again.' },
      valor:  { name: 'Rising Valor',   kind: 'sk2', mp: 30, cd: 18, mult: 0, icon: 'assets/ui/cs/sk2.png', unlock: { lvl: 7, sp: 2 }, buff: 10,
        desc: 'A battle cry: the whole party deals 30% more damage for 10 s (+2 s per skill level).' },
      pact:   { name: 'Shadow Pact',    kind: 'sk1', mp: 0, hp: 0.2, cd: 20, mult: 0, icon: 'assets/ui/cs/sk3.png', unlock: { lvl: 10, sp: 2 }, buff: 8,
        desc: 'Costs 20% of Zen\'s HP: for 8 s he deals 50% more damage and lands more critical hits.' }
    },
    list: ['slash', 'burst', 'fvortex', 'valor', 'pact'], start: ['slash', 'burst']
  },
  lyra: {
    name: 'Lyra', title: 'Arcanist', sheet: 'lyra', portraits: 'lyra_portraits', art: 'assets/ui/cs/lyra_full.jpg', card: 'assets/ui/lyra.jpg',
    base: { maxhp: 200, maxmp: 170, atk: 17, def: 1, spd: 104, crit: 0.08, acc: 0.95, eva: 0.07, resfire: 0.05, resice: 0.05 },
    grow: { maxhp: 45, maxmp: 20, atk: 7, def: 2 },
    weapon: 'staff', blurb: 'Battle mage. Magic bolts from range, a vortex that pulls foes in and a crystal storm.',
    regen: 6,
    look: { walk: 7, attack: [[1, 2], [3, 4], [4, 5]], sk1: [3, 4], skill: [0, 1, 2], hurt: [0, 1], down: [1, 2], death: [0, 1, 2, 3],
      face: [0, 3, 2], faceY: 146, faceS: 1.0 },
    note: 'Staff: ⚔ fires magic bolts; the third press in a row sends a wide piercing arc.',
    equip: [
      { name: 'Wizard\'s Staff',   icon: 'leq0', bonus: { atk: 12, maxmp: 20 }, desc: 'A staff that channels ancient magic.' },
      { name: 'Arcane Hat',       icon: 'leq1', bonus: { maxmp: 20, resice: 0.05 }, desc: 'Wide-brimmed and humming with old spells.' },
      { name: 'Starweave Mantle', icon: 'leq2', bonus: { eva: 0.04, def: 2 }, desc: 'Threads of starlight turn aside a careless blow.' },
      { name: 'Mystic Robe',      icon: 'leq3', bonus: { def: 4, maxhp: 30 }, desc: 'Layered silk, warded against frost and flame.' },
      { name: 'Velvet Gloves',    icon: 'leq4', bonus: { acc: 0.03, crit: 0.03 }, desc: 'Steady fingers for precise spellwork.' },
      { name: 'Moonstep Boots',   icon: 'leq5', bonus: { spd: 8, eva: 0.02 }, desc: 'Light as a whisper on snow.' }
    ],
    skills: {
      vortex: { name: 'Arcane Vortex', kind: 'sk1', mp: 22, cd: 1.6, mult: 0.55, icon: 'assets/ui/cs/lsk0.png', desc: 'A violet vortex that pulls foes into its centre and grinds them down.' },
      storm:  { name: 'Crystal Storm', kind: 'sk2', mp: 38, cd: 4.0, mult: 2.3, icon: 'assets/ui/cs/lsk1.png', desc: 'Crystal shards erupt all around Lyra, throwing foes back.' },
      sigil:  { name: 'Sun Sigil',     kind: 'sk2', mp: 40, cd: 14, mult: 0.06, icon: 'assets/ui/cs/lsk2.png', unlock: { lvl: 4, sp: 1 },
        desc: 'A golden circle at Lyra\'s feet: for 4 s it heals every ally standing inside (6% of max HP twice a second, more per skill level).' },
      familiar: { name: 'Shadow Familiar', kind: 'sk1', mp: 35, cd: 16, mult: 0.8, icon: 'assets/ui/cs/lsk3.png', unlock: { lvl: 7, sp: 2 },
        desc: 'Summons a shade that hunts the nearest foe for 10 s, biting it over and over.' }
    },
    list: ['vortex', 'storm', 'sigil', 'familiar'], start: ['vortex', 'storm']
  },
  aelric: {
    name: 'Aelric', title: 'Ranger', sheet: 'aelric', portraits: 'aelric_portraits', art: 'assets/ui/cs/aelric_full.jpg', card: 'assets/ui/aelric.jpg',
    base: { maxhp: 215, maxmp: 140, atk: 17, def: 1, spd: 110, crit: 0.10, acc: 0.95, eva: 0.08, resfire: 0.05, resice: 0.05 },
    grow: { maxhp: 48, maxmp: 16, atk: 7, def: 2 },
    weapon: 'bow', blurb: 'Elf archer. Fast arrows from afar, a piercing gale arrow and a rain of arrows.',
    regen: 5,
    look: { walk: 6, attack: [[1, 2], [2, 3], [3, 4]], sk1: [3, 4], skill: [0, 1, 2], hurt: [0, 1], down: [1, 2], death: [1, 2, 3],
      face: [0, 3, 2], faceY: 146, faceS: 1.0 },
    note: 'Bow: ⚔ looses arrows; the third press in a row fires a glowing charged arrow that pierces.',
    equip: [
      { name: 'Forest Bow',     icon: 'aeq0', bonus: { atk: 12, crit: 0.05 }, desc: 'A bow made from ancient forest wood.' },
      { name: 'Ranger Hood',    icon: 'aeq1', bonus: { eva: 0.03, maxhp: 20 }, desc: 'Deep green, for hiding among the leaves.' },
      { name: 'Leafweave Cloak', icon: 'aeq2', bonus: { eva: 0.04, resice: 0.05 }, desc: 'Light as a leaf, warm as moss.' },
      { name: 'Ranger Tunic',   icon: 'aeq3', bonus: { def: 4, maxhp: 30 }, desc: 'Soft leather stitched with elven thread.' },
      { name: 'Archer Gloves',  icon: 'aeq4', bonus: { acc: 0.03, atk: 3 }, desc: 'Worn smooth by ten thousand bowstrings.' },
      { name: 'Wayfinder Boots', icon: 'aeq5', bonus: { spd: 10, eva: 0.02 }, desc: 'They never lose the trail.' }
    ],
    skills: {
      gale:   { name: 'Gale Arrow',  kind: 'sk1', mp: 20, cd: 1.2, mult: 1.6, icon: 'assets/ui/cs/ask0.png', desc: 'A whirling arrow of wind and leaves that pierces every foe in a line.' },
      rain:   { name: 'Arrow Rain',  kind: 'sk2', mp: 36, cd: 4.5, mult: 0.75, icon: 'assets/ui/cs/ask1.png', desc: 'Marks a spot ahead; arrows rain down on it, hitting everything inside again and again.' },
      step:   { name: 'Shadow Step', kind: 'sk1', mp: 22, cd: 3.0, mult: 2.2, icon: 'assets/ui/cs/ask2.png', unlock: { lvl: 4, sp: 1 },
        desc: 'Aelric vanishes into the leaves and reappears behind the nearest foe with a point-blank shot.' },
      ascent: { name: 'Nature\'s Ascent', kind: 'sk2', mp: 40, cd: 9.0, mult: 1.1, icon: 'assets/ui/cs/ask3.png', unlock: { lvl: 7, sp: 2 },
        desc: 'The forest lifts Aelric high into the air, and he looses a fan of seven glowing arrows.' }
    },
    list: ['gale', 'rain', 'step', 'ascent'], start: ['gale', 'rain']
  },
  darius: {
    name: 'Darius', title: 'Abyssal Berserker', sheet: 'darius', portraits: 'darius_portraits', art: 'assets/ui/cs/darius_full.jpg', card: 'assets/ui/darius.jpg',
    base: { maxhp: 290, maxmp: 100, atk: 21, def: 4, spd: 92, crit: 0.10, acc: 0.88, eva: 0.03, resfire: 0.05, resice: 0.15 },
    grow: { maxhp: 64, maxmp: 11, atk: 8, def: 4 },
    weapon: 'greatsword', blurb: 'Abyssal greatsword. Heavy sweeping blows, a shadow cleave that cuts the whole line and an eruption of the abyss.',
    melee: true, fury: true, regen: 4,
    // idle / jump: frame orders for sheets with 4 frames; dashAtk: the attack out of a dash (a spinning slash)
    look: { idle: [0, 1, 2, 3, 2, 1], walk: 6, jump: [0, 1, 2, 3], attack: [[0, 1, 2], [3, 4], [5, 7, 8]], hurt: [0, 1], down: [2, 3], death: [0, 1, 2, 3, 4],
      dashAtk: { anim: 'spin', seq: [0, 1, 2, 3] }, face: [0, 2, 1], faceY: 140, faceS: 1.05 },
    note: 'Greatsword: wide, heavy swings; the third press in a row brings the blade down in a crystal eruption. Attack out of a dash for a spinning slash. Fury: below half HP his blows hit harder.',
    equip: [
      { name: 'Berserker\'s Greatsword', icon: 'deq0', bonus: { atk: 15, crit: 0.05 }, desc: 'A blade that hungers for more blood.' },
      { name: 'Abyssal Helm',    icon: 'deq1', bonus: { def: 5, maxhp: 30 },   desc: 'Black iron, cold as the deep it was forged in.' },
      { name: 'Bloodied Scarf',  icon: 'deq2', bonus: { eva: 0.02, resice: 0.05 }, desc: 'Torn and stained; he will not take it off.' },
      { name: 'Dread Plate',     icon: 'deq3', bonus: { def: 7, maxhp: 60 },   desc: 'Heavy plate that drinks the light.' },
      { name: 'Iron Grips',      icon: 'deq4', bonus: { atk: 4, acc: 0.03 },   desc: 'They never let go of the blade. Perhaps they cannot.' },
      { name: 'Warlord Greaves', icon: 'deq5', bonus: { spd: 6, def: 2 },      desc: 'Every step a promise of violence.' }
    ],
    // anim / seq: the skill's own animation, its frames spread over the cast
    skills: {
      cleave: { name: 'Shadow Cleave', kind: 'sk1', mp: 20, cd: 1.3, mult: 1.9, anim: 'cleave', seq: [1, 2, 2, 3], icon: 'assets/ui/cs/dsk0.png',
        desc: 'A crescent of shadow torn from the blade, cutting through every foe in a line.' },
      wrath:  { name: 'Wrath of the Abyss', kind: 'sk2', mp: 38, cd: 4.5, mult: 2.7, anim: 'wrath', seq: [0, 1, 2, 3], icon: 'assets/ui/cs/dsk1.png',
        desc: 'The abyss erupts around Darius: a demon of shadow rises and blasts every foe nearby away.' },
      earth:  { name: 'Earthbreaker', kind: 'sk2', mp: 30, cd: 6, mult: 1.6, anim: 'earth', seq: [1, 2, 3, 3, 4], icon: 'assets/ui/cs/dsk2.png', unlock: { lvl: 4, sp: 1 },
        desc: 'Darius smashes the ground: crystal spikes burst up one after another in a line ahead, throwing foes into the air.' },
      fury:   { name: 'Berserker\'s Fury', kind: 'sk2', mp: 0, hp: 0.12, cd: 16, mult: 0, anim: 'fury', seq: [0, 1, 2, 3], icon: 'assets/ui/cs/dsk3.png', unlock: { lvl: 7, sp: 2 }, buff: 8,
        desc: 'Costs 12% of Darius\'s HP: a shadow aura for 8 s (+1 s per skill level); he swings 35% faster and hits 30% harder.' },
      rage:   { name: 'Rage Slash', kind: 'sk2', mp: 45, cd: 10, mult: 3.2, anim: 'rage', seq: [0, 1, 1, 2], icon: 'assets/ui/cs/dsk4.png', unlock: { lvl: 10, sp: 2 },
        desc: 'One enormous crescent of abyssal flame that tears through everything ahead.' }
    },
    list: ['cleave', 'wrath', 'earth', 'fury', 'rage'], start: ['cleave', 'wrath']
  },
  nyx: {
    name: 'Nyx', title: 'Shadow Assassin', sheet: 'nyx', portraits: 'nyx_portraits', art: 'assets/ui/cs/nyx_full.jpg', card: 'assets/ui/nyx.jpg',
    base: { maxhp: 215, maxmp: 115, atk: 19, def: 2, spd: 124, crit: 0.14, acc: 0.95, eva: 0.12, resfire: 0.05, resice: 0.08 },
    grow: { maxhp: 47, maxmp: 14, atk: 7, def: 2 },
    weapon: 'daggers', blurb: 'Twin daggers. Lightning-fast combos, a dash that cuts through foes and strikes from the shadows.',
    melee: true, backstab: true, regen: 5,
    look: { idle: [0, 1, 2, 3, 2, 1], walk: 6, jump: [0, 1, 2, 3], attack: [[0, 1, 2], [4, 3], [5, 8, 9]], hurt: [0, 1], down: [2, 2], death: [0, 1, 2, 3, 4],
      dashAtk: { anim: 'sdash', seq: [0, 1, 2, 3, 4] }, dash: { anim: 'step', seq: [1, 1, 2] }, face: [0, 2, 1], faceY: 140, faceS: 1.05 },
    note: 'Daggers: quick, short cuts; the third press in a row is a rising double slash. Dash to melt into smoke, attack out of a dash to slash through. Backstab: a hit on a foe\'s back is always critical.',
    equip: [
      { name: 'Assassin\'s Dagger', icon: 'neq0', bonus: { atk: 13, crit: 0.04 }, desc: 'A blade for those who strike from the shadows.' },
      { name: 'Shadow Hood',     icon: 'neq1', bonus: { eva: 0.03, maxhp: 20 }, desc: 'Deep enough to hide a glance.' },
      { name: 'Crimson Wrap',    icon: 'neq2', bonus: { eva: 0.04, resfire: 0.05 }, desc: 'It moves like smoke, and so does she.' },
      { name: 'Night Leathers',  icon: 'neq3', bonus: { def: 4, maxhp: 30 },  desc: 'Soft, dark and silent.' },
      { name: 'Silent Gloves',   icon: 'neq4', bonus: { crit: 0.03, acc: 0.02 }, desc: 'No print, no sound, no second chance.' },
      { name: 'Shade Boots',     icon: 'neq5', bonus: { spd: 10, eva: 0.02 },  desc: 'Each step lands where the light is not.' }
    ],
    skills: {
      sslash: { name: 'Shadow Slash', kind: 'sk1', mp: 18, cd: 1.2, mult: 1.7, anim: 'sslash', seq: [0, 1, 2, 3], icon: 'assets/ui/cs/nsk0.png',
        desc: 'Nyx dashes forward in a streak of shadow, cutting every foe she passes.' },
      twin:   { name: 'Twin Execution', kind: 'sk2', mp: 32, cd: 4.0, mult: 1.3, anim: 'twin', seq: [0, 1, 2, 3], icon: 'assets/ui/cs/nsk2.png',
        desc: 'Two whirling crescents of both daggers: every foe around Nyx is cut twice.' },
      vanish: { name: 'Vanish', kind: 'sk1', mp: 20, cd: 12, mult: 0, anim: 'vanish', seq: [0, 1, 2, 2], icon: 'assets/ui/cs/nsk3.png', unlock: { lvl: 4, sp: 1 }, buff: 4,
        desc: 'Nyx melts into smoke for 4 s (+0.5 s per skill level): nothing can touch her, and her next hit is a critical strike for 50% more.' },
      nightfall: { name: 'Nightfall', kind: 'sk2', mp: 42, cd: 10, mult: 0.9, anim: 'nightfall', seq: [0, 1, 2, 3, 4], icon: 'assets/ui/cs/nsk1.png', unlock: { lvl: 7, sp: 2 },
        desc: 'Shadow clones of Nyx rise around her and strike every foe nearby three times with a storm of daggers.' },
      blink:  { name: 'Blink Strike', kind: 'sk1', mp: 30, cd: 5, mult: 2.6, anim: 'blink', seq: [0, 1, 2, 3], icon: 'assets/ui/cs/nsk4.png', unlock: { lvl: 10, sp: 2 },
        desc: 'Nyx steps through a rift and appears behind the nearest foe, striking its back (always a critical hit).' }
    },
    list: ['sslash', 'twin', 'vanish', 'nightfall', 'blink'], start: ['sslash', 'twin']
  }
};
var CLASS_ORDER = ['zen', 'lyra', 'aelric', 'darius', 'nyx'];
var STAT_KEYS = ['cls', 'ai', 'lvl', 'exp', 'next', 'maxhp', 'maxmp', 'atk', 'def', 'spd', 'crit', 'acc', 'eva', 'resfire', 'resice', 'potions', 'mpots',
  'sp', 'learned', 'rank', 'loadout', 'gear'];
var GEAR_STATS = ['maxhp', 'maxmp', 'atk', 'def', 'spd', 'crit', 'acc', 'eva', 'resfire', 'resice'];
(function () { for (var c in CLASSES) for (var id in CLASSES[c].skills) CLASSES[c].skills[id].id = id; })();
// the skills on a hero's two skill buttons (ids), and their definitions as { sk1: button 1, sk2: button 2 }
function heroLoadout(h) {
  var C = CLASSES[(h && h.cls) || 'zen'], L = h && h.loadout;
  return L && C.skills[L[0]] && C.skills[L[1]] ? L : C.start;
}
function heroSkills(h) { var C = CLASSES[(h && h.cls) || 'zen'], L = heroLoadout(h); return { sk1: C.skills[L[0]], sk2: C.skills[L[1]] }; }
// a skill the hero can use: the starting ones, or one unlocked with skill points
function skillLearned(h, id) { var d = CLASSES[h.cls].skills[id]; return !!d && (!d.unlock || !!(h.learned && h.learned[id])); }

// ---------------------------------------------------------------- helpers
function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }

var G = {
  level: null, levelIndex: 0,
  hero: null, heroes: [], enemies: [], shots: [], fx: [], texts: [], marks: [], drops: [], sparks: [],
  gold: 0, bag: [],   // the party's purse and bag (js/loot.js)
  companions: !(window.localStorage && localStorage.getItem('zc-comp') === 'off'),   // computer-controlled allies on/off
  bench: {},     // stats of companions that stepped out (a player took their hero, or companions were switched off)
  wave: 0, waveT: 0, spawnQueue: [], boss: null,
  shake: 0, hitStop: 0, banner: null, time: 0,
  onLevelClear: null, onGameOver: null,

  PARTY_MAX: 3,    // heroes on the field at once (players + companions)
  // air time: a hit landed in the air lifts the hero a little and holds them up for a moment, up to AIR_HITS times
  // before they touch the ground again. An attack in the air that hits nothing (or a hit past the limit) drops the hero at once.
  AIR_HITS: 4, AIR_POP: 300, AIR_HOLD: 0.35, AIR_DROP: 420,
  GRAVITY: 2300, JUMP_V: 820, JUMP_V2: 760,    // jump: about 145 px high, double jump about 125 px more
  camX: 0,        // side-scrolling levels: left edge of the view in the level
  floorX: function (y) {
    if (this.level.scroll) return [this.camX + 30, this.camX + W - 30];
    var f = this.level.floor, t = clamp((y - f.top) / (f.bot - f.top), 0, 1);
    return [lerp(f.tl, f.bl, t), lerp(f.tr, f.br, t)];
  },
  // floating islands: index of the island under x (a few px of grace at the edges), or -1 over the void
  islandAt: function (x, grace) {
    var is = this.level && this.level.islands; if (!is) return 0;
    var g = grace === undefined ? 14 : grace;
    for (var i = 0; i < is.length; i++) if (x >= is[i][0] - g && x <= is[i][1] + g) return i;
    return -1;
  },
  // the nearest solid x (on island i if given)
  safeX: function (x, i) {
    var is = this.level && this.level.islands; if (!is) return x;
    if (i === undefined || i < 0) { if (this.islandAt(x, 0) >= 0) return x; var bd = 1e9; for (var k = 0; k < is.length; k++) { var d = Math.min(Math.abs(x - is[k][0]), Math.abs(x - is[k][1])); if (d < bd) { bd = d; i = k; } } }
    return clamp(x, is[i][0] + 24, is[i][1] - 24);
  },
  // a gap starting within `ahead` px in direction dir from x: its [x0, x1], or null
  gapAhead: function (x, dir, ahead) {
    var is = this.level && this.level.islands; if (!is) return null;
    for (var i = 0; i < is.length - 1; i++) {
      var g0 = is[i][1], g1 = is[i + 1][0];
      if (dir > 0 && x <= g0 && g0 - x < ahead) return [g0, g1];
      if (dir < 0 && x >= g1 && x - g1 < ahead) return [g0, g1];
    }
    return null;
  },
  // out of the heroes' reach (the Sorcerer high in the air or fading away) or not targetable at all
  // z: how high the attacker is (a hero jumping reaches him higher up)
  hittable: function (e, z) {
    if (e.state === 'dead' || e.state === 'enter') return false;
    if (e.d.ai === 'sorcerer') return (e.lift || 0) < 150 + (z || 0) && (e.alpha === undefined || e.alpha > 0.5);
    return true;
  },
  depthScale: function (y) {
    if (this.level.town) return 0.8;     // top-down town: no perspective scaling
    if (this.level.scroll) return 1.0;   // side view: no perspective
    var f = this.level.floor;
    return 0.8 + 0.3 * clamp((y - f.top) / (f.bot - f.top), 0, 1);
  },
  clampFloor: function (e) {
    if (this.level.town) { Town.constrain(e); return; }
    var f = this.level.floor;
    e.y = clamp(e.y, f.top, f.bot);
    var xr = this.floorX(e.y);
    e.x = clamp(e.x, xr[0], xr[1]);
  },

  newHero: function (cls, lvl) {
    cls = cls || 'zen';
    var C = CLASSES[cls], h = { cls: cls, lvl: 1, exp: 0, next: 60, potions: 3, mpots: 1, cd1: 0, cd2: 0, potCd: 0,
      sp: 0, learned: {}, rank: {}, loadout: C.start.slice(), gear: [] };
    for (var i = 0; i < 6; i++) h.gear.push(Loot.starter(cls, i));
    while (h.lvl < (lvl || 1)) this.levelUp(h);
    this.calcStats(h);
    h.hp = h.maxhp; h.mp = h.maxmp;
    return h;
  },
  // stats from the hero's level and the gear it wears
  calcStats: function (h) {
    var C = CLASSES[h.cls], g = C.grow, L = h.lvl - 1, b = C.base;
    h.maxhp = b.maxhp + g.maxhp * L; h.maxmp = b.maxmp + g.maxmp * L; h.atk = b.atk + g.atk * L; h.def = b.def + g.def * L;
    h.spd = b.spd + 2 * L; h.crit = Math.min(0.3, b.crit + 0.01 * L); h.acc = Math.min(0.99, b.acc + 0.005 * L); h.eva = Math.min(0.25, b.eva + 0.005 * L);
    h.resfire = b.resfire; h.resice = b.resice;
    (h.gear || []).forEach(function (it) { if (it) for (var k in it.bonus) h[k] += it.bonus[k]; });
    h.crit = Math.min(0.6, h.crit); h.acc = Math.min(1, h.acc); h.eva = Math.min(0.4, h.eva); h.resfire = Math.min(0.75, h.resfire); h.resice = Math.min(0.75, h.resice);
    GEAR_STATS.forEach(function (k) { if (k !== 'crit' && k !== 'acc' && k !== 'eva' && k.indexOf('res') !== 0) h[k] = Math.round(h[k]); else h[k] = Math.round(h[k] * 1000) / 1000; });
    if (h.hp !== undefined) { h.hp = Math.min(h.hp, h.maxhp); h.mp = Math.min(h.mp, h.maxmp); }
  },
  levelUp: function (h) {
    h.lvl++;
    h.next = Math.round(60 * Math.pow(h.lvl, 1.55));
    h.sp = (h.sp || 0) + 1;          // a skill point every level
    this.calcStats(h);
  },
  // put a bag item on a hero (the old piece goes into the bag)
  equip: function (h, it) {
    var i = this.bag.indexOf(it); if (i < 0 || !Loot.fits(it, h.cls)) return false;
    var old = h.gear[it.slot];
    this.bag.splice(i, 1); h.gear[it.slot] = it;
    if (old) this.bag.push(old);
    var hp = h.hp / h.maxhp, mp = h.mp / h.maxmp;
    this.calcStats(h);
    if (h.hp !== undefined) { h.hp = Math.max(1, Math.round(h.maxhp * hp)); h.mp = Math.round(h.maxmp * mp); }
    return true;
  },
  // skills: unlock with skill points, rank up (max 3), put on a skill button
  canLearn: function (h, id) {
    var d = CLASSES[h.cls].skills[id];
    return !!d && !!d.unlock && !skillLearned(h, id) && h.lvl >= d.unlock.lvl && (h.sp || 0) >= d.unlock.sp;
  },
  learn: function (h, id) {
    if (!this.canLearn(h, id)) return false;
    var d = CLASSES[h.cls].skills[id];
    h.sp -= d.unlock.sp; h.learned = h.learned || {}; h.learned[id] = true;
    var L = heroLoadout(h);
    if (L === CLASSES[h.cls].start) h.loadout = L.slice();
    return true;
  },
  RANK_MAX: 3,
  canRank: function (h, id) { return skillLearned(h, id) && (h.sp || 0) >= 1 && ((h.rank && h.rank[id]) || 0) < this.RANK_MAX; },
  rankUp: function (h, id) {
    if (!this.canRank(h, id)) return false;
    h.sp--; h.rank = h.rank || {}; h.rank[id] = (h.rank[id] || 0) + 1; return true;
  },
  setButton: function (h, id, b) {
    if (!skillLearned(h, id)) return false;
    var L = heroLoadout(h).slice(), o = L.indexOf(id);
    if (o === b) return true;
    if (o >= 0) { L[o] = L[b]; var c = h.cd1; h.cd1 = h.cd2; h.cd2 = c; }    // swap the two buttons
    else if (b === 0) h.cd1 = 0; else h.cd2 = 0;
    L[b] = id; h.loadout = L;
    return true;
  },
  // same player, other hero: that hero's own build if it rested in town, else a new one at this level
  switchClass: function (h, cls) {
    var st = this.bench[cls]; delete this.bench[cls];
    var n = st ? JSON.parse(JSON.stringify(st)) : this.newHero(cls, h.lvl);
    if (st) { while (n.lvl < h.lvl) this.levelUp(n); if (n.lvl === h.lvl) n.exp = Math.max(n.exp, h.exp); this.calcStats(n); }
    else n.exp = h.exp;
    var keep = ['x', 'y', 'face', 'slot', 'inp', 'ai', 'brain'];
    keep.forEach(function (k) { n[k] = h[k]; });
    n.hp = Math.max(1, Math.round(n.maxhp * h.hp / h.maxhp)); n.mp = Math.round(n.maxmp * h.mp / h.maxmp);
    this.resetHero(n);
    var i = this.heroes.indexOf(h); if (i >= 0) this.heroes[i] = n;
    if (this.hero === h) this.hero = n;
    this.addFx('star', n.x, n.y - 60, 1.0, 0.5);
    return n;
  },
  resetHero: function (h) {
    h.state = 'idle'; h.t = 0; h.anim = 0; h.inv = 0; h.combo = 0; h.queued = false; h.hitDone = false; h.air = false;
    h.z = 0; h.vz = 0; h.jumps = 0; h.airDash = false; h.airHits = 0; h.hoverT = 0; h.missAt = 0;
    h.cd1 = h.cd2 = h.potCd = 0; h.reviveT = 0; h.buffs = {};
  },
  // stats -> a hero standing at x, y for player `slot`
  placeHero: function (stats, slot, x, y, face) {
    var h = JSON.parse(JSON.stringify(stats));
    if (!h.cls) h.cls = 'zen';
    if (!h.gear) { h.gear = []; for (var gi = 0; gi < 6; gi++) h.gear.push(Loot.starter(h.cls, gi)); }
    if (h.sp === undefined) h.sp = h.lvl - 1;
    if (h.mpots === undefined) h.mpots = 1;      // saves from before the MP potion
    h.learned = h.learned || {}; h.rank = h.rank || {};
    this.calcStats(h);
    if (stats.ai || slot < 0) { h.ai = true; h.slot = -1; h.inp = new PlayerInput(); h.brain = {}; }
    else { h.ai = false; h.slot = slot; h.inp = Input.pl[slot]; }
    h.x = x; h.y = y; h.face = face || 1;
    this.resetHero(h);
    h.hp = h.maxhp; h.mp = h.maxmp;
    return h;
  },
  placeAll: function (statsList, x, y, face) {
    var self = this;
    var OX = [0, -75, -60, -140], OY = [0, 35, -35, 10];
    this.heroes = statsList.map(function (st, i) { return self.placeHero(st, st.ai ? -1 : st.slot || 0, x + OX[i % 4] * (face || 1), y + OY[i % 4], face); });
    this.sortHeroes();
    this.heroes.forEach(function (h) { self.clampFloor(h); });
    this.syncCompanions();
  },
  // players first (P1, P2), then the computer-controlled companions
  sortHeroes: function () {
    this.heroes.sort(function (a, b) { return (a.ai ? 9 : a.slot) - (b.ai ? 9 : b.slot); });
    this.hero = this.heroes[0];
  },
  players: function () { return this.heroes.filter(function (h) { return !h.ai; }); },
  heroOf: function (cls, ai) { for (var i = 0; i < this.heroes.length; i++) if (this.heroes[i].cls === cls && !!this.heroes[i].ai === ai) return this.heroes[i]; return null; },
  // the party is at most PARTY_MAX heroes: the players, and computer-controlled companions in the free places
  // (heroes that no player has chosen; companions already in the party keep their place, the rest rest in town)
  syncCompanions: function () {
    if (!this.level) return;
    var self = this, taken = {}, have = {}, lvl = 1, kept = 0;
    this.players().forEach(function (p) { taken[p.cls] = true; lvl = Math.max(lvl, p.lvl); });
    var room = this.PARTY_MAX - this.players().length;
    for (var i = 0; i < this.heroes.length; ) {
      var h = this.heroes[i];
      if (h.ai && (!this.companions || taken[h.cls] || have[h.cls] || kept >= room)) { this.bench[h.cls] = this.stats(h); this.heroes.splice(i, 1); continue; }
      if (h.ai) { have[h.cls] = true; kept++; }
      i++;
    }
    var order = (this.nextComp || []).concat(CLASS_ORDER); this.nextComp = null;
    if (this.companions) order.forEach(function (c) {
      if (taken[c] || have[c] || kept >= room) return;
      have[c] = true; kept++;
      var st = self.bench[c] || self.newHero(c, Math.max(1, lvl - 1));
      while (st.lvl < lvl - 1) self.levelUp(st);
      st.ai = true; delete self.bench[c];
      var lead = self.heroes[0];
      var h = self.placeHero(st, -1, lead ? lead.x - 90 * lead.face : W / 2, lead ? lead.y + rand(-30, 30) : 560, lead ? lead.face : 1);
      self.clampFloor(h); self.heroes.push(h);
      self.addFx('star', h.x, h.y - 60, 0.8, 0.5);
    });
    this.sortHeroes();
  },
  stats: function (h) { var o = {}; STAT_KEYS.forEach(function (k) { o[k] = h[k]; }); o.hp = h.hp; o.mp = h.mp; return o; },
  // a player picks another hero: they take over that hero if a companion is playing it (their old hero becomes the companion)
  playAs: function (h, cls) {
    if (!h || h.cls === cls) return h;
    var other = this.heroOf(cls, false);      // two players never play the same hero
    if (other) { this.text(h.x, h.y - 150, 'Player ' + (other.slot + 1) + ' plays ' + CLASSES[cls].name, '#ffb07a', 22, 1.2); return h; }
    var a = this.heroOf(cls, true), n;
    if (a) {
      a.ai = false; a.slot = h.slot; a.inp = h.inp; a.brain = null;
      h.ai = true; h.slot = -1; h.inp = new PlayerInput(); h.brain = {};
      a.queued = h.queued = false;
      this.addFx('star', a.x, a.y - 60, 1.0, 0.5);
      this.text(a.x, a.y - 150, 'Now playing ' + CLASSES[cls].name, '#ffe27a', 24, 1.2);
      n = a;
    } else {         // a hero from the bench: the old one may join as a companion
      this.bench[h.cls] = this.stats(h); this.bench[h.cls].ai = true;
      n = this.switchClass(h, cls);
      this.nextComp = [this.bench[h.cls].cls];
    }
    this.syncCompanions();
    return n;
  },
  // player 2 drops in (or comes back) next to player 1
  addPlayer: function (slot, stats) {
    if (this.heroFor(slot) || !this.level) return null;
    if (this.heroOf(stats.cls, false)) { stats = this.newHero(this.freeClass(), stats.lvl); }   // that hero is taken
    var p1 = this.heroes[0], h = this.heroOf(stats.cls, true);
    if (h) {        // the companion playing this hero hands it to the new player
      h.ai = false; h.slot = slot; h.inp = Input.pl[slot]; h.brain = null;
    } else {
      h = this.placeHero(stats, slot, p1 ? p1.x - 70 * p1.face : W / 2, p1 ? p1.y + 20 : 560, p1 ? p1.face : 1);
      this.clampFloor(h);
      this.heroes.push(h);
    }
    this.sortHeroes();
    this.syncCompanions();
    this.addFx('star', h.x, h.y - 60, 1.0, 0.6);
    this.text(h.x, h.y - 150, 'Player ' + (slot + 1) + ' joined!', '#ffe27a', 26, 1.4);
    return h;
  },
  removePlayer: function (slot) {
    var h = this.heroFor(slot);
    if (!h || this.heroes.length < 2) return null;
    var others = this.players().filter(function (p) { return p !== h && p.cls === h.cls; });
    if (this.companions && !others.length && !this.heroOf(h.cls, true)) {
      h.ai = true; h.slot = -1; h.inp = new PlayerInput(); h.brain = {};   // their hero carries on as a companion
      this.sortHeroes();
      return h;
    }
    this.heroes.splice(this.heroes.indexOf(h), 1);
    this.sortHeroes();
    this.syncCompanions();     // their hero carries on as a companion
    return h;
  },
  // a hero no player plays (one a companion plays first: the new player takes it over)
  freeClass: function () {
    var self = this, free = CLASS_ORDER.filter(function (c) { return !self.heroOf(c, false); });
    for (var i = 0; i < free.length; i++) if (this.heroOf(free[i], true)) return free[i];
    return free[0];
  },
  heroFor: function (slot) { for (var i = 0; i < this.heroes.length; i++) if (!this.heroes[i].ai && this.heroes[i].slot === slot) return this.heroes[i]; return null; },
  alive: function () { return this.heroes.filter(function (h) { return h.state !== 'dead'; }); },
  nearestHero: function (x, y) {
    var best = null, bd = 1e9;
    for (var i = 0; i < this.heroes.length; i++) {
      var h = this.heroes[i]; if (h.state === 'dead') continue;
      var d = Math.abs(h.x - x) + Math.abs(h.y - y) * 1.5;
      if (d < bd) { bd = d; best = h; }
    }
    return best || this.heroes[0];
  },
  // active skills grow with the hero: level 1, then +1 every 3 hero levels (+12% damage each)
  // a skill's level: +1 every 3 hero levels, plus the ranks bought with skill points (+12% power each level)
  skillLevel: function (h, id) { h = h || this.hero; return 1 + Math.floor((h.lvl - 1) / 3) + ((id && h.rank && h.rank[id]) || 0); },
  skillPow: function (h, id) { return CLASSES[h.cls].skills[id].mult * (1 + 0.12 * (this.skillLevel(h, id) - 1)); },
  skillMult: function (key, h) { h = h || this.hero; return this.skillPow(h, heroLoadout(h)[key === 'sk2' ? 1 : 0]); },

  startLevel: function (i, statsList) {
    this.levelIndex = i;
    this.level = LEVELS[i];
    var f = this.level.floor;
    this.camX = 0; this.scene = null; this.cut = false; this.seg = 0; this.phase = 'walk'; this.goT = 0;
    this.placeAll(statsList, this.level.scroll ? 300 : W / 2, this.level.scroll ? (f.top + f.bot) / 2 : (f.top + f.bot) / 2 + 40, 1);
    this.enemies = []; this.shots = []; this.fx = []; this.texts = []; this.marks = []; this.drops = []; this.sparks = [];
    this.wave = -1; this.waveT = 1.2; this.spawnQueue = []; this.boss = null;
    this.kills = 0; this.time = 0; this.done = false; this.bossDown = false; this.slowT = 0; this.hitStop = 0; this.ghosts = []; this.overSent = false;
    this.showBanner(this.level.name, 'Level ' + (i + 1));
    if (typeof Music !== 'undefined') {
      Music.stop();
      if (this.level.music) { Music.play(this.level.music, true); Music.preloadBoss(); }
    }
  },

  // ------------------------------------------------------------ side-scrolling (camera, fights, the arena)
  updateCamera: function (dt) {
    var L = this.level, ps = this.players().filter(function (h) { return h.state !== 'dead' && h.state !== 'fall'; });
    if (!ps.length) ps = this.alive();
    if (!ps.length) return;
    var mx = 0; ps.forEach(function (h) { mx += h.x; }); mx /= ps.length;
    var maxCam = L.worldW - W, lock = null;
    if (this.phase === 'fight') lock = L.segs[this.seg].cam;
    else if (this.phase === 'walk' && this.seg < L.segs.length) maxCam = L.segs[this.seg].cam;
    else if (this.phase === 'walk') maxCam = L.room;
    if (this.phase === 'intro' || this.phase === 'boss' || this.phase === 'won') lock = L.room;
    var want = lock !== null ? lock : clamp(Math.max(this.camX, mx - W * 0.45), 0, maxCam);
    this.camX += (want - this.camX) * Math.min(1, dt * (lock !== null ? 3 : 6));
    if (Math.abs(want - this.camX) < 0.5) this.camX = want;
  },
  updateScroll: function (dt) {
    var L = this.level;
    this.goT = Math.max(0, this.goT - dt);
    if (this.phase === 'walk') {
      if (this.seg < L.segs.length) {
        if (this.camX >= L.segs[this.seg].cam - 1) {      // the camera stops: monsters come from both sides
          this.phase = 'fight'; this.wave = -1; this.waveT = 0.4; this.spawnQueue = [];
          L.waves = L.segs[this.seg].waves;
        }
      } else {
        // the arena: once every player stands on its first island, the intro begins
        var ps = this.players().filter(function (h) { return h.state !== 'dead' && h.state !== 'fall'; });
        if (ps.length && ps.every(function (h) { return h.x > L.room + 30; })) this.startIntro();
      }
    } else if (this.phase === 'fight') {
      if (this.spawnQueue.length) {
        this.spawnT -= dt;
        if (this.spawnT <= 0) { this.spawn(this.spawnQueue.shift()); this.spawnT = 0.5; }
        return;
      }
      for (var i = 0; i < this.enemies.length; i++) if (this.enemies[i].state !== 'dead') return;
      this.waveT -= dt;
      if (this.waveT > 0) return;
      this.wave++;
      if (this.wave >= L.waves.length) {
        this.seg++; this.phase = 'walk'; this.goT = 3.5; this.wave = -1;
        this.showBanner('Go!', this.seg < L.segs.length ? 'The way ahead is clear' : 'Cross the floating stones – jump the gaps!');
        Sfx.play('level');
        return;
      }
      var q = []; L.waves[this.wave].forEach(function (p) { for (var n = 0; n < p[1]; n++) q.push(p[0]); });
      this.spawnQueue = q; this.spawnT = 0.3; this.waveT = 1.4;
    } else if (this.phase === 'intro') this.updateIntro(dt);
    else if (this.phase === 'won') {
      if (this.clearT > 0) { this.clearT -= dt; if (this.clearT <= 0 && this.onLevelClear) this.onLevelClear(); }
    }
  },

  // the town hub: no monsters, villagers to talk to, exits to the levels
  startTown: function (statsList, spawn) {
    this.levelIndex = -1;
    this.level = Town.level;
    this.placeAll(statsList, spawn.x, spawn.y, spawn.face || 1);
    this.enemies = []; this.shots = []; this.fx = []; this.texts = []; this.marks = []; this.drops = []; this.sparks = []; this.ghosts = [];
    this.wave = -1; this.spawnQueue = []; this.boss = null; this.kills = 0; this.time = 0; this.done = true; this.clearT = 0; this.bossDown = false; this.slowT = 0;
    this.overSent = false;
    this.showBanner('Zenithia Town', 'A quiet town below the Sky Temple');
    Town.enter();
  },

  showBanner: function (title, sub) { this.banner = { title: title, sub: sub || '', t: 2.2 }; },

  // ------------------------------------------------------------ waves
  updateWaves: function (dt) {
    if (this.done) {
      if (this.clearT > 0) { this.clearT -= dt; if (this.clearT <= 0 && this.onLevelClear) this.onLevelClear(); }
      return;
    }
    if (this.spawnQueue.length) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawn(this.spawnQueue.shift()); this.spawnT = 0.45; }
      return;
    }
    var alive = 0;
    for (var i = 0; i < this.enemies.length; i++) if (this.enemies[i].state !== 'dead') alive++;
    if (alive > 0) return;
    this.waveT -= dt;
    if (this.waveT > 0) return;
    this.wave++;
    var waves = this.level.waves;
    if (this.wave >= waves.length) {
      this.done = true;
      this.showBanner(this.bossDown ? 'Victory!' : 'Area Cleared!', this.level.name);
      Sfx.play('level');
      this.clearT = this.bossDown ? 5.5 : 2.4;      // after a boss: a few seconds to watch him fall
      return;
    }
    var w = waves[this.wave], q = [];
    w.forEach(function (p) { for (var n = 0; n < p[1]; n++) q.push(p[0]); });
    this.spawnQueue = q; this.spawnT = 0.6; this.waveT = 1.6;
    var isBoss = this.wave === waves.length - 1;
    if (isBoss) { this.showBanner('Boss: ' + MOBS[q[0]].name, 'Final wave'); Sfx.play('warn'); }
    else this.showBanner('Wave ' + (this.wave + 1) + ' / ' + waves.length);
  },

  // the arena: the level music fades, the heroes take their places and introduce themselves, a voice speaks
  // from the dark, the boss music starts – and then the Sorcerer appears
  startIntro: function () {
    var L = this.level, self = this;
    this.phase = 'intro'; this.cut = true;
    this.scene = { step: 'gather', t: 0, n: this.heroes.length };
    if (typeof Music !== 'undefined') Music.fadeOut(4.0);
    this.enemies = this.enemies.filter(function (e) { return e.state !== 'dead'; });
    this.heroes.forEach(function (h, i) {
      h.cutX = L.room + 130 + i * 72; h.cutY = L.floor.top + (i % 2 ? 22 : 4);
      var away = self.islandAt(h.x) !== self.islandAt(h.cutX);
      if (h.state === 'dead' || h.state === 'fall') { self.resetHero(h); h.hp = Math.max(h.hp, Math.round(h.maxhp * 0.5)); h.fell = false; h.fallY = 0; away = true; }
      if (h.state !== 'idle' && h.state !== 'walk') { h.state = 'idle'; h.anim = 0; }
      if (away) { h.x = h.cutX; h.y = h.cutY; self.addFx('star', h.x, h.y - 60, 0.8, 0.5); }
    });
  },
  QUOTES: { zen: 'My blade is ready.', lyra: 'The stars are with us.', aelric: 'I never miss twice.', darius: 'Let the abyss answer.', nyx: 'You won\'t see me coming.' },
  updateIntro: function (dt) {
    var sc = this.scene, L = this.level, self = this;
    if (!sc) return;
    sc.t += dt;
    if (sc.step === 'gather') {
      // each hero steps up in turn: a name card and a flourish
      for (var i = 0; i < this.heroes.length; i++) {
        var h = this.heroes[i], at = 1.2 + i * 1.1;
        if (!h.introduced && sc.t > at && (h.state === 'idle' || h.state === 'walk')) {
          h.introduced = true; h.face = 1;
          this.hero = h; this.heroAttack(2); h.queued = false;
          this.addFx('star', h.x, h.y - 70, 0.9, 0.5);
        }
      }
      if (sc.t > Math.max(4.4, 1.2 + this.heroes.length * 1.1 + 1.0)) {
        sc.step = 'talk'; sc.t = 0;
        this.heroes.forEach(function (h) { h.introduced = false; });
        Dialog.open(this.talkLines(), function () { sc.step = 'music'; sc.t = 0; if (typeof Music !== 'undefined') Music.startBoss(); });
      }
    } else if (sc.step === 'music') {
      // darkness gathers where he will appear
      sc.fxT = (sc.fxT || 0) - dt;
      var bx = L.room + 880, by = L.floor.top + 14;
      if (sc.fxT <= 0) {
        sc.fxT = 0.12;
        var a = Math.random() * Math.PI * 2, r = rand(120, 220);
        this.fx.push({ sheet: 'sorcerer', anim: 'shade', x: bx + Math.cos(a) * r, y: by - 240 + Math.sin(a) * r * 0.6, vx: -Math.cos(a) * r * 1.4, vy: -Math.sin(a) * r * 0.8, life: 0.6, max: 0.6, scale: 0.6 });
      }
      if (sc.t > 2.3 && !this.boss) {
        var n = this.players().length + (this.heroes.length - this.players().length) * 0.75, d = MOBS.sorcerer;
        var hp = Math.round(d.hp * (1 + (n - 1) * 1.3));    // a long fight whatever the party: each extra hero adds about as much HP as he deals
        var e = { type: 'sorcerer', d: d, hp: hp, maxhp: hp, x: bx, y: by, face: -1, state: 'float', t: 0, anim: 0, flash: 0, kx: 0, cd: 1.6,
          hitDone: false, lift: 430, hover: 110, alpha: 0, summonT: 10, mp: d.mp, maxmp: d.mp };
        this.boss = e; this.enemies.push(e);
        this.shake = 0.6; Sfx.play('roar'); Sfx.play('boom');
        this.fx.push({ sheet: 'sorcerer', anim: 'voidfx', x: bx, y: by - 120, life: 0.9, max: 0.9, scale: 0.4, grow: 1.6 });
        this.showBanner('Boss: ' + d.name, 'Master of the Godless Arena');
      }
      if (this.boss) {     // descends out of the dark
        var b = this.boss; b.alpha = Math.min(1, b.alpha + dt * 0.8); b.lift += (b.hover - b.lift) * Math.min(1, dt * 1.6); b.anim += dt;
      }
      if (sc.t > 4.2) {
        this.boss.alpha = 1; this.cut = false; this.scene = null; this.phase = 'boss';
        this.heroes.forEach(function (h) { delete h.cutX; });
        this.text(this.boss.x, this.boss.y - 420, 'Kneel before the void!', '#d8b8ff', 30, 2.0);
      }
    }
  },
  talkLines: function () {
    var ps = this.players(), a = ps[0] || this.heroes[0], b = null;
    for (var i = 0; i < this.heroes.length; i++) if (this.heroes[i] !== a) { b = this.heroes[i]; break; }
    var me = function (h, t) { return { name: CLASSES[h.cls].name, portrait: h.cls, text: t }; };
    var sor = function (t, name) { return { name: name || '???', portrait: 'assets/ui/npc_sorcerer.png', text: t }; };
    var second = { lyra: 'Your magic reeks of the void. Whatever you are planning ends tonight.',
      aelric: 'The forest has felt your rot for a hundred years. No more.',
      darius: 'I know the abyss you serve. It took everything from me once. Not again.',
      nyx: 'I have walked your shadows for years. Tonight they turn on you.',
      zen: 'Then we close those doors – starting with you.' };
    var lines = [
      sor('So… the little heroes of Zenithia have crawled all the way down to my arena.'),
      me(a, 'You! The slimes, the dragon, the frozen peaks – that was all you!'),
      sor('Me? I merely opened a few doors. Your little world did the rest.')
    ];
    if (b) lines.push(me(b, second[b.cls]));
    lines.push(sor('Brave words, for someone standing over a bottomless pit. One wrong step… and the void keeps you.'));
    lines.push(sor('Come then. Let the Godless Arena judge you!', 'The Dark Sorcerer'));
    return lines;
  },

  // ------------------------------------------------------------ the Dark Sorcerer
  // floats in reach between spells; teleports to either side for bolt volleys along the ground, rises out of
  // reach to rain bolts from above, opens vortices under the heroes, summons shades, and after the void blast
  // he is dazed close to the ground (he takes more damage then)
  updateSorcerer: function (e, dt) {
    var d = e.d, L = this.level, h = this.hero, enraged = e.hp < e.maxhp * 0.5, f = L.floor;
    if (this.cut) return;
    if (enraged && !e.raged) {
      e.raged = true; e.summonT = 0; this.shake = 0.5; Sfx.play('roar');
      this.text(e.x, f.top - 330, 'Enough! Witness true darkness!', '#d8b8ff', 28, 2.2);
    }
    var A = L.room + 190, B = L.room + W - 190, sp = enraged ? 1.4 : 1;
    e.summonT -= dt;
    if (e.state !== 'channel') e.mp = Math.min(e.maxmp, e.mp + (enraged ? 6 : 4) * dt);     // MP: every spell costs some
    e.dizzy = e.state === 'dizzy';
    if (e.state === 'float') {
      e.cd -= dt * sp;
      var tx = clamp(h.x + (e.x < h.x ? -210 : 210), A, B);
      e.x += clamp((tx - e.x) * 1.2, -d.spd, d.spd) * dt;
      e.y += clamp(h.y - e.y, -40, 40) * dt;
      e.lift += (e.hover - e.lift) * Math.min(1, dt * 1.6);
      e.face = h.x > e.x ? 1 : -1;
      if (e.cd <= 0 && e.lift < 200) this.sorcererNext(e, enraged);
    } else if (e.state === 'vanish') {
      e.alpha = Math.max(0, 1 - e.t / 0.4);
      if (e.t >= 0.4) { e.x = e.nx; e.y = e.ny; e.lift = e.nl; e.state = 'appear'; e.t = 0; e.face = h.x > e.x ? 1 : -1; this.addFx('swirl', e.x, e.y - e.lift - 120, 1.0, 0.4); }
    } else if (e.state === 'appear') {
      e.alpha = Math.min(1, e.t / 0.4);
      if (e.t >= 0.4) { e.alpha = 1; e.state = e.next; e.t = 0; e.hitDone = false; e.n = 0; }
    } else if (e.state === 'bolt') {          // a volley along the ground, from the side
      e.face = h.x > e.x ? 1 : -1;
      var nb = enraged ? 5 : 3;
      if (e.n < nb && e.t > 0.55 + e.n * 0.42) {
        var ty = e.n === 0 ? h.y : rand(f.top, f.bot);
        this.shots.push({ kind: 'sbolt', x: e.x + e.face * 80, y: ty, vx: e.face * 560, life: 2.8, team: 'enemy', dmg: d.atk * 0.7, hit: [] });
        e.n++; Sfx.play('fire');
      }
      if (e.t > 0.55 + nb * 0.42 + 0.8) this.sorcererIdle(e, enraged);
    } else if (e.state === 'rain') {          // high above, out of reach: bolts crash down on glowing marks
      e.x += clamp(h.x - e.x, -1, 1) * 50 * dt;
      if (!e.hitDone && e.t > 0.6) {
        e.hitDone = true; Sfx.play('warn');
        var tg = this.alive(), extra = enraged ? 4 : 2;
        for (var i = 0; i < tg.length; i++) this.marks.push({ x: tg[i].x, y: tg[i].y, rx: 80, ry: 26, life: 1.0, max: 1.0, color: '190,90,255', sbolt: true });
        for (var j = 0; j < extra; j++) {
          var mx = rand(L.room + 80, L.room + W - 80), dl = 1.3 + j * 0.3;
          this.marks.push({ x: mx, y: rand(f.top, f.bot), rx: 80, ry: 26, life: dl, max: dl, color: '190,90,255', sbolt: true });
        }
      }
      if (e.t > 2.6) { this.sorcererIdle(e, enraged); e.cd += 0.6; }    // floats back down into reach
    } else if (e.state === 'energy') {        // a vortex opens under a hero
      e.face = h.x > e.x ? 1 : -1;
      if (!e.hitDone && e.t > 0.5) {
        e.hitDone = true; Sfx.play('fire');
        this.marks.push({ x: h.x, y: h.y, rx: 115, ry: 36, life: 0.9, max: 0.9, color: '150,60,230', energy: true });
      }
      if (e.t > 1.3) this.sorcererIdle(e, enraged);
    } else if (e.state === 'summon') {
      if (!e.hitDone && e.t > 0.6) {
        e.hitDone = true; Sfx.play('roar');
        var have = this.enemies.filter(function (q) { return q.type === 'shade' && q.state !== 'dead'; }).length, k = Math.min(5 - have, enraged ? 4 : 3);
        for (var s2 = 0; s2 < k; s2++) {
          var sh = this.spawnAt('shade', clamp(e.x + (s2 - (k - 1) / 2) * 150, L.room + 60, L.room + W - 60), rand(f.top, f.bot));
          sh.state = 'chase'; sh.cd = rand(1.0, 2.0); this.addFx('swirl', sh.x, sh.y - 60, 0.7, 0.4);
        }
        this.text(e.x, e.y - e.lift - 290, 'Rise, shadows!', '#d8b8ff', 26, 1.4);
      }
      if (e.t > 1.4) this.sorcererIdle(e, enraged);
    } else if (e.state === 'void') {          // a ring of darkness around him – then the blast. Get out (jump to another stone) or dash!
      e.lift += (40 - e.lift) * Math.min(1, dt * 3);
      if (!e.hitDone && e.t > 0.3) {
        e.hitDone = true; Sfx.play('warn');
        this.marks.push({ x: e.x, y: (f.top + f.bot) / 2, rx: 330, ry: 70, life: 1.5, max: 1.5, color: '120,40,200', voidblast: true });
        this.text(e.x, f.top - 330, 'The void hungers!', '#d8b8ff', 28, 1.6);
      }
      if (e.t > 2.0) { e.state = 'dizzy'; e.t = 0; this.text(e.x, f.top - 200, 'Dazed! Strike now!', '#ffe27a', 26, 1.6); }
    } else if (e.state === 'channel') {      // out of MP: he sinks low and draws power from the void – in reach, hits slow it
      e.lift += (30 - e.lift) * Math.min(1, dt * 2.5);
      e.mp = Math.min(e.maxmp, e.mp + (enraged ? 70 : 55) * dt);
      if (Math.random() < dt * 6) {      // wisps of darkness drift into him
        var wa = Math.random() * Math.PI * 2, wr = rand(150, 240), wx = Math.cos(wa) * wr, wy = Math.sin(wa) * wr * 0.6;
        this.fx.push({ sheet: 'sorcerer', anim: 'shade', x: e.x + wx, y: e.y - e.lift - 150 + wy, vx: -wx / 0.7, vy: -wy / 0.7, life: 0.7, max: 0.7, scale: 0.45 });
      }
      if (e.mp >= e.maxmp * 0.85 || e.t > 6) { this.sorcererIdle(e, enraged); e.cd = 0.4; }
    } else if (e.state === 'dizzy') {
      e.lift += (16 - e.lift) * Math.min(1, dt * 3);
      if (e.t > (enraged ? 2.6 : 3.4)) this.sorcererIdle(e, enraged);
    }
    e.x = clamp(e.x, A, B); e.y = clamp(e.y, f.top, f.bot);
  },
  sorcererNext: function (e, enraged) {
    var L = this.level, h = this.hero, A = L.room + 190, B = L.room + W - 190, mid = L.room + W / 2, f = L.floor;
    var shades = this.enemies.filter(function (q) { return q.type === 'shade' && q.state !== 'dead'; }).length;
    var act, r = Math.random(), cost = this.SORC_MP;
    if (e.summonT <= 0 && shades < 2) { act = 'summon'; e.summonT = enraged ? 11 : 16; }
    else if (r < 0.34) act = 'bolt';
    else if (r < 0.6) act = 'rain';
    else if (r < 0.8 || e.last === 'void') act = 'energy';
    else act = 'void';
    if (e.mp < cost[act]) act = 'energy';
    if (e.mp < cost.energy) {          // drained: he has to recharge
      e.state = 'channel'; e.t = 0; e.last = 'channel'; Sfx.play('warn');
      this.text(e.x, L.floor.top - 260, 'His power is spent – strike now!', '#9fd0ff', 26, 1.8);
      var al = this.alive(), lucky = al[Math.floor(Math.random() * al.length)];      // the void spills a potion: a long fight needs supplies
      if (lucky) { var px = this.safeX(clamp(lucky.x + rand(-140, 140), A + 40, B - 40)); this.drops.push({ kind: lucky.mp < lucky.maxmp * 0.4 ? 'mpot' : null, x: px, y: clamp(lucky.y + rand(-15, 15), f.top, f.bot), t: 0 }); }
      return;
    }
    e.mp -= cost[act];
    e.last = act;
    if (act === 'bolt') this.sorcererBlink(e, h.x < mid ? B : A, h.y, 55, act);
    else if (act === 'rain') this.sorcererBlink(e, clamp(h.x, A, B), (f.top + f.bot) / 2, 330, act);
    else if (act === 'void') {
      var mx = 0, al = this.alive(); al.forEach(function (q) { mx += q.x; }); mx = al.length ? mx / al.length : mid;
      this.sorcererBlink(e, clamp(mx + rand(-80, 80), A, B), (f.top + f.bot) / 2, 60, act);
    } else { e.state = act; e.t = 0; e.hitDone = false; e.n = 0; }
  },
  SORC_MP: { bolt: 40, rain: 60, energy: 35, summon: 70, void: 90 },
  sorcererBlink: function (e, x, y, lift, act) {
    e.state = 'vanish'; e.t = 0; e.nx = x; e.ny = y; e.nl = lift; e.next = act; Sfx.play('dash');
    this.addFx('swirl', e.x, e.y - e.lift - 120, 1.0, 0.4);
  },
  sorcererIdle: function (e, enraged) { e.state = 'float'; e.t = 0; e.cd = enraged ? rand(0.9, 1.5) : rand(1.5, 2.3); e.hover = rand(80, 115); },

  spawn: function (type) {
    var d = MOBS[type], f = this.level.floor;
    var side = Math.random() < 0.5 ? -1 : 1;
    var y = this.level.scroll ? rand(f.top, f.bot) : rand(f.top + 20, f.bot - 10);
    if (d.boss) { side = this.heroes[0].x < this.camX + W / 2 ? 1 : -1; y = (f.top + f.bot) / 2; }
    var xr = this.floorX(y);
    // tougher with a bigger party (companions count a little less than players)
    var n = this.players().length + (this.heroes.length - this.players().length) * 0.75;
    var hp = Math.round(d.hp * (1 + (n - 1) * (d.boss ? 0.5 : 0.32)));
    var e = {
      type: type, d: d, hp: hp, maxhp: hp,
      x: side < 0 ? xr[0] - 60 : xr[1] + 60, y: y, face: -side,
      state: 'enter', t: 0, anim: Math.random() * 5, flash: 0, kx: 0, cd: rand(0.5, 1.5),
      hitDone: false, hover: 0, act: null, summonT: 8
    };
    if (d.boss) this.boss = e;
    this.enemies.push(e);
  },

  // ------------------------------------------------------------ hero
  // Input buffer: a player's attack / skill / dash / jump press is kept for a moment (BUF_T), so a press made a little
  // too early (during an attack, a hit, a hit-stop freeze) still comes out as soon as the hero can act.
  // The actions clear their own press when they start (heroAttack, heroSkill1/2, heroDash, the jumps).
  BUF_KEYS: ['atk', 'sk1', 'sk2', 'dash', 'jump'], BUF_T: 0.2,
  bufferInput: function () {
    if (this.cut) return;
    for (var i = 0; i < this.heroes.length; i++) {
      var h = this.heroes[i]; if (h.ai || !h.inp) continue;
      var B = h.buf || (h.buf = {});
      for (var k = 0; k < this.BUF_KEYS.length; k++) if (h.inp.pressed(this.BUF_KEYS[k])) B[this.BUF_KEYS[k]] = this.BUF_T;
    }
  },
  // the controls the hero's update reads: the real ones, with buffered presses counted as pressed
  bufInput: function (h) {
    var P = h.inp, B = h.buf, q = h.bq || (h.bq = { pressed: function (k) { return B[k] > 0 || P.pressed(k); } });
    q.x = P.x; q.y = P.y; q.held = P.held;
    return q;
  },
  useBuf: function (h, k) { if (h.buf) h.buf[k] = 0; },

  // updates this.hero (the caller sets it); its player's controls are h.inp
  updateHero: function (dt) {
    var h = this.hero, P = h.inp, C = CLASSES[h.cls], melee = !!C.melee;
    if (!h.ai && h.buf && !this.cut) {
      P = this.bufInput(h);
      for (var bk in h.buf) h.buf[bk] = Math.max(0, h.buf[bk] - dt);
    }
    if (this.cut) {                 // cut-scene: nobody takes orders; heroes walk to their marks
      P = this.cutInp || (this.cutInp = new PlayerInput());
      P.held = {}; P.prev = {}; P.x = 0; P.y = 0;
      if (h.cutX !== undefined && Math.abs(h.cutX - h.x) > 10 && (h.state === 'idle' || h.state === 'walk')) { P.x = h.cutX > h.x ? 0.5 : -0.5; P.y = clamp((h.cutY - h.y) / 30, -0.5, 0.5); }
      else if (h.state === 'idle' || h.state === 'walk') { if (h.state === 'walk') { h.state = 'idle'; h.anim = 0; } h.face = 1; }
    } else if (h.ai) AI.think(h, dt);      // companions: the AI fills in their controls
    h.t += dt; h.anim += dt;
    if (h.buffs) {
      for (var bf in h.buffs) if (h.buffs[bf] > 0) h.buffs[bf] -= dt;
      if (h.buffs.fury > 0 && h.state === 'attack') h.t += dt * 0.55;      // Berserker's Fury: faster swings
      if (h.buffs.vanish > 0 && h.buffs.vanish <= dt) this.text(h.x, h.y - 150, 'Seen!', '#d8b8ff', 20);
    }
    h.px = h.x; h.py = h.y;
    h.inv = Math.max(0, h.inv - dt);
    h.cd1 = Math.max(0, h.cd1 - dt); h.cd2 = Math.max(0, h.cd2 - dt); h.potCd = Math.max(0, h.potCd - dt);
    if (h.state !== 'dead') h.mp = Math.min(h.maxmp, h.mp + C.regen * dt);
    // height above the ground: jumps and double jumps rise and fall back (gravity pauses during an air dash)
    if ((h.z > 0 || h.vz > 0) && h.state !== 'dash' && h.state !== 'fall') {
      var hang = 1;
      if (h.hoverT > 0) { h.hoverT -= dt; if (h.vz < 0) { hang = 0.1; h.vz = Math.max(h.vz, -60); } }      // air time after a hit: held up
      // an attack or skill started in the air that has hit nothing by the time it should have: straight down
      if (h.missAt && this.time >= h.missAt) {
        h.missAt = 0;
        if (!(h.airHitAt >= h.actAt)) { h.hoverT = 0; h.vz = Math.min(h.vz, -this.AIR_DROP); }
      }
      h.vz -= this.GRAVITY * hang * dt; h.z += h.vz * dt;
      if (h.z <= 0) {
        h.z = 0; h.vz = 0; h.jumps = 0; h.airDash = false; h.airHits = 0; h.hoverT = 0; h.missAt = 0;
        if (h.state === 'jump') { h.state = 'idle'; h.anim = 0; this.addFx('splash', h.x, h.y + 4, 0.35, 0.25); }
      }
    }
    if (h.z > 0 && (h.state === 'idle' || h.state === 'walk')) { h.state = 'jump'; h.anim = 0; }
    h.air = h.z > 24;      // airborne: ground attacks pass underneath

    var free = h.state === 'idle' || h.state === 'walk';
    if (h.state === 'fall') {       // dropping into the void
      h.fallV = (h.fallV || 0) + 1800 * dt; h.fallY = (h.fallY || 0) + h.fallV * dt;
      if (h.t > 0.9) {
        h.hp = 0; h.state = 'dead'; h.t = 0; h.anim = 0; h.reviveT = 0; h.fell = true;
        if (this.heroes.length > 1 && this.alive().length) this.text(h.x, this.level.floor.top - 160, CLASSES[h.cls].name + ' fell into the abyss!', '#ff9a7a', 26, 1.6);
      }
      return;
    }
    if (h.state === 'dead') {
      // with a partner still standing, a fallen hero gets back up after a while
      if (this.alive().length) {
        h.reviveT = (h.reviveT || 0) + dt;
        if (h.reviveT > 8) {
          if (h.fell || this.islandAt(h.x) < 0) {      // lost to the void: comes back next to a partner
            var buddy = this.alive()[0];
            h.x = this.safeX(buddy.x - 60 * buddy.face, this.islandAt(buddy.x)); h.y = buddy.y; h.fell = false; h.fallY = 0;
          }
          this.resetHero(h); h.hp = Math.round(h.maxhp * 0.5); h.inv = 2;
          this.text(h.x, h.y - 150, 'Back on my feet!', '#9fe8ff', 26); this.addFx('star', h.x, h.y - 60, 1.0, 0.6); Sfx.play('potion');
        }
      }
      return;
    }

    if (P.pressed('pot')) this.usePotion();
    if (P.pressed('mpot')) this.useMpPotion();

    // dash (no cooldown): cancels walking, jumping and the recovery of attacks/skills; one air dash per jump.
    // jump: from standing, walking, a dash or the recovery of an attack; a second press in the air jumps again (double jump)
    var recover = (h.state === 'attack' || h.state === 'sk1' || h.state === 'sk2') && h.hitDone;
    var grounded = !(h.z > 0);
    var canDash = (free || h.state === 'jump' || h.state === 'dash' && h.t > 0.12 || recover) && (grounded || !h.airDash);
    if (P.pressed('dash') && canDash) { this.heroDash(); free = false; }
    else if (P.pressed('jump')) {
      if (grounded && (free || recover || h.state === 'dash')) {
        h.state = 'jump'; h.t = 0; h.anim = 0; h.vz = this.JUMP_V; h.z = 0.01; h.jumps = 1; h.airDash = false; this.useBuf(h, 'jump');
        h.queued = false; h.queuedSkill = null; Sfx.play('jump'); free = false;
      } else if ((h.state === 'jump' || recover && !grounded) && h.jumps < 2) {
        h.state = 'jump'; h.anim = 0; h.queued = false; h.queuedSkill = null; this.useBuf(h, 'jump');
        h.vz = this.JUMP_V2; h.jumps = 2; h.t = 0; Sfx.play('jump');
        this.addFx('splash', h.x, h.y - h.z + 10, 0.3, 0.25);
      }
    }

    if (this.level.town && free && P.pressed('atk') && Town.tryTalk()) { Input.clear(); this.useBuf(h, 'atk'); free = false; }

    // attack (and skills) in the air or out of a dash: a dash attack keeps some of the dash's speed
    if ((h.state === 'jump' || h.state === 'dash') && (P.pressed('atk') || P.pressed('sk1') || P.pressed('sk2'))) {
      var wasDash = h.state === 'dash';
      if (wasDash && h.z > 0) h.airDash = true;
      if (P.pressed('atk')) this.heroAttack(0, wasDash); else if (P.pressed('sk1')) this.heroSkill1(); else this.heroSkill2();
      if (h.state !== 'jump' && h.state !== 'dash') { h.slide = wasDash ? h.dvx * 0.5 : 0; h.airAtk = true; if (wasDash) h.vz = Math.max(h.vz, 0); }
    }
    if (h.state === 'dash') {
      h.x += h.dvx * dt; h.y += h.dvy * dt;
      h.ghostT = (h.ghostT || 0) - dt;
      if (h.ghostT <= 0) { h.ghostT = 0.035; this.ghosts.push({ x: h.x, y: h.y, z: h.z || 0, face: h.face, life: 0.22, sheet: CLASSES[h.cls].sheet }); }
      if (h.t > 0.22) { h.state = h.z > 0 ? 'jump' : 'idle'; h.anim = 0; }     // after an air dash: falling again
    } else if (h.state === 'jump') {
      var jx = P.x, jy = P.y;
      var jsp = 260 * (h.spd / 110) * this.depthScale(h.y);
      h.x += jx * jsp * dt; h.y += jy * jsp * 0.65 * dt;
      if (Math.abs(jx) > 0.1) h.face = jx > 0 ? 1 : -1;
    }

    if (free) {
      var mx = P.x, my = P.y, m = Math.sqrt(mx * mx + my * my);
      if (m > 0.15) {
        var sp = 270 * (h.spd / 110) * this.depthScale(h.y);
        h.x += mx * sp * dt; h.y += my * sp * 0.65 * dt;
        if (Math.abs(mx) > 0.1) h.face = mx > 0 ? 1 : -1;
        if (h.state !== 'walk') { h.state = 'walk'; h.anim = 0; }
        h.run = m > 0.8;
      } else if (h.state !== 'idle') { h.state = 'idle'; h.anim = 0; }

      if (P.pressed('atk')) this.heroAttack(0);
      else if (P.pressed('sk1')) this.heroSkill1();
      else if (P.pressed('sk2')) this.heroSkill2();
    } else if (h.state === 'attack') {
      var dur = this.atkDur(h);
      if (P.pressed('atk')) { h.queued = true; this.useBuf(h, 'atk'); }
      this.airDrift(h, P, dt);
      if (P.pressed('sk1')) { h.queuedSkill = 'sk1'; this.useBuf(h, 'sk1'); }
      if (P.pressed('sk2')) { h.queuedSkill = 'sk2'; this.useBuf(h, 'sk2'); }
      if (melee && h.t < dur * 0.5) h.x += h.face * 120 * dt;
      if (!h.hitDone && h.t >= dur * 0.4) {
        h.hitDone = true;
        var mult = [1, 1.1, 1.6][h.combo];
        if (h.dashAtk) this.dashStrike(h);
        else if (h.cls === 'lyra') this.lyraBolt(h, h.combo);
        else if (h.cls === 'aelric') this.aelricArrow(h, h.combo);
        else if (h.cls === 'darius') this.dariusSwing(h, h.combo, mult);
        else if (h.cls === 'nyx') this.nyxCut(h, h.combo, mult);
        else { this.meleeHit(h, 120 + (h.combo === 2 ? 30 : 0), 45, mult, h.combo === 2 ? 260 : 120); Sfx.play('swing'); }
      }
      // the next hit or a skill follows as soon as this hit has landed (60% of the swing): no waiting for the recovery
      var chain = h.hitDone && h.t >= dur * 0.6;
      if (chain && h.queuedSkill) { var s = h.queuedSkill; h.queuedSkill = null; h.state = 'idle'; if (s === 'sk1') this.heroSkill1(); else this.heroSkill2(); }
      else if (chain && h.queued && h.combo < 2) this.heroAttack(h.combo + 1);
      else if (h.t >= dur) { h.state = h.z > 0 ? 'jump' : 'idle'; h.anim = 0; }
    } else if (h.state === 'sk1') {
      this.airDrift(h, P, dt);
      if (!h.hitDone && h.t > 0.12) { h.hitDone = true; this.castSkill(h, h.casting); }
      if (h.t > 0.35) { h.state = h.z > 0 ? 'jump' : 'idle'; h.anim = 0; }
    } else if (h.state === 'sk2') {
      this.airDrift(h, P, dt);
      if (!h.hitDone && h.t > 0.28) { h.hitDone = true; this.castSkill(h, h.casting); }
      if (h.t > 0.65) { h.state = h.z > 0 ? 'jump' : 'idle'; h.anim = 0; }
    } else if (h.state === 'hurt') {
      h.x += h.kx * dt; h.kx *= 0.88;
      if (h.t > (h.down ? 0.9 : 0.32)) { h.state = 'idle'; h.anim = 0; }
    }
    this.clampFloor(h);
    // floating islands: walking, dashing or landing a jump over the void means falling.
    // Attack lunges, being knocked back (and a companion's misstep) stop at the edge instead.
    if (this.level.islands && !(h.z > 0) && this.islandAt(h.x) < 0) {
      var airAtk = (h.state === 'attack' || h.state === 'sk1' || h.state === 'sk2') && h.airAtk;
      if (!(h.state === 'walk' || h.state === 'idle' || h.state === 'dash' || airAtk) || h.ai || this.cut) { var k = this.islandAt(h.px, 40); h.x = this.safeX(h.x, k >= 0 ? k : undefined); h.kx = 0; }
      else {
        h.state = 'fall'; h.t = 0; h.fallV = -120; h.fallY = 0; h.inv = 0;
        Sfx.play('die'); this.shake = Math.max(this.shake, 0.2);
        if (!h.ai) { Net.send({ m: 'buzz', ms: 200 }, h.slot); if (h.slot === 0 && typeof TouchPad !== 'undefined') TouchPad.buzz(200); }
      }
    }
  },

  heroDash: function () {
    var h = this.hero, P = h.inp, dx = P.x, dy = P.y, m = Math.sqrt(dx * dx + dy * dy);
    if (m < 0.3) { dx = h.face; dy = 0; m = 1; }
    dx /= m; dy /= m;
    if (Math.abs(dx) > 0.1) h.face = dx > 0 ? 1 : -1;
    var sp = 950 * (h.spd / 110);
    h.dvx = dx * sp; h.dvy = dy * sp * 0.6;
    if (h.z > 0) { h.airDash = true; h.vz = 0; h.dvy = 0; }     // air dash: straight ahead, holding the height
    h.state = 'dash'; h.t = 0; h.ghostT = 0; h.queued = false; h.queuedSkill = null;
    this.useBuf(h, 'dash');
    Sfx.play('dash');
  },

  // while attacking: steer a little in the air, and slide on after a dash attack
  airDrift: function (h, P, dt) {
    if (h.slide) { h.x += h.slide * dt; h.slide *= Math.pow(0.02, dt); if (Math.abs(h.slide) < 20) h.slide = 0; }
    if (h.z > 0) h.x += P.x * 230 * (h.spd / 110) * dt;      // nearly the jump speed: attacking mid-jump keeps the momentum
  },
  // a swing's length: the third hit of a combo and a dash attack take longer
  atkDur: function (h) { return h.dashAtk ? 0.36 : h.combo === 2 ? 0.38 : 0.28; },
  // c: the hit of the combo (0-2); fromDash: attacking out of a dash (heroes with a dash attack use it)
  heroAttack: function (c, fromDash) {
    var h = this.hero;
    h.state = 'attack'; h.combo = c; h.t = 0; h.queued = false; h.hitDone = false; h.slide = 0; h.airAtk = h.z > 0; h.actAt = this.time;
    h.dashAtk = !!(fromDash && CLASSES[h.cls].look.dashAtk);
    // in the air: when the hit is due, a miss drops the hero (a shot that lands while they are still up catches them again)
    h.missAt = h.airAtk ? this.time + this.atkDur(h) * 0.4 + 0.06 : 0;
    this.useBuf(h, 'atk');
    if (Math.abs(h.inp.x) > 0.3) h.face = h.inp.x > 0 ? 1 : -1;
  },
  heroSkill1: function () { this.heroSkill(0); },
  heroSkill2: function () { this.heroSkill(1); },
  // skill button b (0 / 1): casts the skill on that button
  heroSkill: function (b) {
    var h = this.hero, id = heroLoadout(h)[b], s = CLASSES[h.cls].skills[id], cdk = b ? 'cd2' : 'cd1';
    this.useBuf(h, b ? 'sk2' : 'sk1');
    if (h[cdk] > 0 || h.mp < s.mp) { this.noMp(h.mp < s.mp); return; }
    if (s.hp && h.hp <= h.maxhp * s.hp + 1) { if (!h.ai) this.text(h.x, h.y - 140, 'Not enough HP', '#ff9a7a', 18); return; }
    h.mp -= s.mp; h[cdk] = s.cd;
    if (s.hp) { h.hp -= Math.round(h.maxhp * s.hp); this.text(h.x, h.y - 130, '-' + Math.round(h.maxhp * s.hp), '#c070ff', 22); }
    h.state = s.kind; h.casting = id; h.t = 0; h.hitDone = false; h.slide = 0; h.airAtk = h.z > 0; h.actAt = this.time;
    h.missAt = h.airAtk && s.mult > 0 ? this.time + (s.kind === 'sk1' ? 0.12 : 0.28) + 0.1 : 0;     // buffs and heals hit nothing: no drop
    if (s.kind === 'sk1' && Math.abs(h.inp.x) > 0.3) h.face = h.inp.x > 0 ? 1 : -1;
    if (s.kind === 'sk2') Sfx.play('select');
  },
  // the skill takes effect (part-way through the cast animation)
  castSkill: function (h, id) {
    var pow = this.skillPow(h, id), lv = this.skillLevel(h, id), sd = CLASSES[h.cls].skills[id];
    switch (id) {
      case 'slash':
        this.shots.push({ kind: 'crescent', x: h.x + h.face * 60, y: h.y, vx: h.face * 950, life: 0.8, team: 'hero', owner: h, dmg: pow, hit: [], scale: 0.9 });
        Sfx.play('slash'); break;
      case 'vortex':     // Arcane Vortex: appears ahead of Lyra, pulls foes in and hits them over and over
        this.shots.push({ kind: 'vortex', x: h.x + h.face * 230, y: h.y, vx: h.face * 60, life: 1.5, team: 'hero', owner: h, dmg: pow, hit: [], tick: 0, scale: 1.0, area: true });
        Sfx.play('fire'); break;
      case 'gale':       // Gale Arrow: a whirling arrow of wind and leaves that pierces the whole line
        this.shots.push({ kind: 'gale', x: h.x + h.face * 60, y: h.y, vx: h.face * 1050, life: 0.75, team: 'hero', owner: h, dmg: pow, hit: [], scale: 0.62, pierce: true, trail: 0 });
        Sfx.play('slash'); break;
      case 'cleave':     // Shadow Cleave: a crescent of shadow that cuts through the whole line
        this.shots.push({ kind: 'cleave', x: h.x + h.face * 80, y: h.y, vx: h.face * 900, life: 0.75, team: 'hero', owner: h, dmg: pow, hit: [], scale: 1.0, pierce: true, trail: 0 });
        Sfx.play('slash'); this.shake = Math.max(this.shake, 0.12); break;
      case 'rage':       // Rage Slash: one enormous crescent, tall enough to catch a whole lane
        this.shots.push({ kind: 'rage', x: h.x + h.face * 90, y: h.y, vx: h.face * 760, life: 0.85, team: 'hero', owner: h, dmg: pow, hit: [], pierce: true, trail: 0, wide: 90, tall: 95 });
        this.fx.push({ sheet: 'darius_fx', anim: 'spikes', x: h.x + h.face * 60, y: h.y + 6, life: 0.4, max: 0.4, scale: 0.8, flip: h.face < 0 });
        Sfx.play('slash'); Sfx.play('boom'); this.shake = Math.max(this.shake, 0.35); break;
      case 'earth':      // Earthbreaker: crystal spikes burst up one after another in a line ahead
        this.shots.push({ kind: 'quake', x: h.x + h.face * 90, y: h.y, vx: 0, dir: h.face, n: 0, tick: 0, life: 0.6, team: 'hero', owner: h, dmg: pow, hit: [], zone: true, z0: 0 });
        this.shake = Math.max(this.shake, 0.3); Sfx.play('boom'); break;
      case 'wrath': this.abyssWrath(h, pow); break;
      case 'fury':
        h.buffs = h.buffs || {}; h.buffs.fury = sd.buff + (lv - 1);
        this.fx.push({ sheet: 'darius_fx', anim: 'aura', x: h.x, y: h.y + 8, life: 0.6, max: 0.6, scale: 0.75, grow: 0.3 });
        this.text(h.x, h.y - 180, 'Berserker\'s Fury!', '#ff5a8a', 28, 1.2); Sfx.play('roar'); break;
      case 'sslash':     // Shadow Slash: a dash that cuts every foe on the way
        this.shadowSlash(h, pow); break;
      case 'twin':       // Twin Execution: two whirling cuts all around
        this.shots.push({ kind: 'pulse', x: h.x, y: h.y, vx: 0, life: 0.5, team: 'hero', owner: h, dmg: pow, hit: [], zone: true, z0: 0, R: 210, n: 2, gap: 0.18, tick: 0, knock: 160,
          efx: ['nyx_fx', 'ring', 0.75] });
        Sfx.play('slash'); break;
      case 'nightfall':  // Nightfall: shadow clones strike every foe around, three times
        this.fx.push({ sheet: 'nyx_fx', anim: 'smoke', x: h.x, y: h.y + 10, life: 0.6, max: 0.6, scale: 1.3, grow: 0.6 });
        this.shots.push({ kind: 'pulse', x: h.x, y: h.y, vx: 0, life: 0.75, team: 'hero', owner: h, dmg: pow, hit: [], zone: true, z0: 0, R: 380, n: 3, gap: 0.2, tick: 0.05, knock: 60,
          efoe: ['nyx_fx', 'daggers', 0.7] });
        this.shake = Math.max(this.shake, 0.25); Sfx.play('fire'); break;
      case 'vanish':     // Vanish: into the smoke; untouchable until the buff ends or she strikes
        h.buffs = h.buffs || {}; h.buffs.vanish = sd.buff + 0.5 * (lv - 1);
        this.fx.push({ sheet: 'nyx_fx', anim: 'smoke', x: h.x, y: h.y + 10, life: 0.5, max: 0.5, scale: 0.8, grow: 0.5 });
        Sfx.play('dash'); break;
      case 'blink':      // Blink Strike: through a rift, behind the nearest foe, into its back
        this.blinkStrike(h, pow); break;
      case 'burst': this.flameBurst(h, pow); break;
      case 'storm': this.crystalStorm(h, pow); break;
      case 'rain': this.arrowRain(h, pow); break;
      case 'fvortex':    // Frost Vortex: an ice storm ahead of Zen
        this.shots.push({ kind: 'vortex', ice: true, x: h.x + h.face * 210, y: h.y, vx: h.face * 40, life: 2.2, team: 'hero', owner: h, dmg: pow, hit: [], tick: 0, scale: 1.0, area: true });
        this.addFx('spikes', h.x + h.face * 210, h.y + 5, 0.8, 0.4); Sfx.play('slash'); break;
      case 'valor':      // Rising Valor: the whole party hits harder for a while
        var vt = sd.buff + 2 * (lv - 1);
        this.alive().forEach(function (o) { o.buffs = o.buffs || {}; o.buffs.valor = vt; this.addFx('star', o.x, o.y - 70, 0.8, 0.5); }, this);
        this.text(h.x, h.y - 170, 'Rising Valor!', '#ffd23c', 30, 1.2); this.shake = Math.max(this.shake, 0.2); Sfx.play('roar'); break;
      case 'pact':
        h.buffs = h.buffs || {}; h.buffs.pact = sd.buff + (lv - 1);
        this.fx.push({ sheet: 'darius_fx', anim: 'swirl', x: h.x, y: h.y + 20, life: 0.5, max: 0.5, scale: 0.8, grow: 0.6 });
        this.text(h.x, h.y - 170, 'Shadow Pact', '#c070ff', 28, 1.2); Sfx.play('fire'); break;
      case 'sigil':      // Sun Sigil: a healing circle on the ground
        this.shots.push({ kind: 'sigil', x: h.x, y: h.y, vx: 0, life: 4, max: 4, team: 'hero', owner: h, heal: pow, hit: [], tick: 0, zone: true, z0: 0 });
        Sfx.play('potion'); break;
      case 'familiar':   // Shadow Familiar: a shade that hunts foes
        this.shots.push({ kind: 'familiar', x: h.x + h.face * 50, y: h.y, vx: 0, vy: 0, life: 10, team: 'hero', owner: h, dmg: pow, hit: [], tick: 0, zone: true, face: h.face, z0: 0 });
        this.fx.push({ sheet: 'lyra_fx', anim: 'burst', x: h.x + h.face * 50, y: h.y - 60, life: 0.35, max: 0.35, scale: 0.5 }); Sfx.play('fire'); break;
      case 'step':       // Shadow Step: reappear behind the nearest foe and shoot point-blank
        var tg = null, bd = 560;
        this.enemies.forEach(function (e) { if (!this.hittable(e)) return; var d = Math.abs(e.x - h.x) + Math.abs(e.y - h.y) * 1.5; if (d < bd) { bd = d; tg = e; } }, this);
        this.fx.push({ sheet: 'aelric_fx', anim: 'leaves', x: h.x, y: h.y - 50, life: 0.4, max: 0.4, scale: 0.6 });
        if (tg) {
          var side = h.x < tg.x ? 1 : -1, nx = tg.x + side * (tg.d.r + 40);
          if (this.level.islands && this.islandAt(nx) < 0) nx = tg.x - side * (tg.d.r + 40);
          h.x = nx; h.y = tg.y; h.face = -side; this.clampFloor(h);
          this.hero = h; this.damageEnemy(tg, pow, -side, 260, true);
        } else h.x += h.face * 200;
        this.clampFloor(h); h.inv = Math.max(h.inv, 0.4);
        this.fx.push({ sheet: 'aelric_fx', anim: 'burst', x: h.x, y: h.y - 50, life: 0.3, max: 0.3, scale: 0.5 });
        Sfx.play('dash'); break;
      case 'ascent':     // Nature's Ascent: leap high and loose a fan of glowing arrows
        h.vz = Math.max(h.vz, 1000); h.z = Math.max(h.z, 0.01); h.jumps = 2;
        for (var k = 0; k < 7; k++) {
          var ang = -0.32 + k * 0.11;
          this.shots.push({ kind: 'charged', x: h.x + h.face * 50, y: h.y, vx: h.face * 1100 * Math.cos(ang), vy: 700 * Math.sin(ang), life: 0.7, team: 'hero', owner: h,
            dmg: pow, hit: [], scale: 0.6, pierce: true, delay: 0.12 + k * 0.05, z0: 140 });
        }
        this.fx.push({ sheet: 'aelric_fx', anim: 'sprout', x: h.x, y: h.y, life: 0.5, max: 0.5, scale: 0.7 }); Sfx.play('jump'); break;
    }
  },
  // Lyra's staff: magic bolts; the third hit of the combo is a wide piercing arc
  lyraBolt: function (h, combo) {
    if (combo === 2) {
      this.shots.push({ kind: 'arc', x: h.x + h.face * 70, y: h.y, vx: h.face * 820, life: 0.55, team: 'hero', owner: h, dmg: 1.5, hit: [], scale: 0.75, pierce: true });
      Sfx.play('slash');
    } else {
      this.shots.push({ kind: 'orb', x: h.x + h.face * 60, y: h.y, vx: h.face * 900, life: 0.7, team: 'hero', owner: h, dmg: 0.95, hit: [], scale: 0.32 });
      Sfx.play('swing');
    }
  },
  // Aelric's bow: quick arrows; the third hit of the combo is a glowing charged arrow that pierces
  aelricArrow: function (h, combo) {
    if (combo === 2) {
      this.shots.push({ kind: 'charged', x: h.x + h.face * 70, y: h.y, vx: h.face * 1150, life: 0.6, team: 'hero', owner: h, dmg: 1.6, hit: [], scale: 0.75, pierce: true });
      Sfx.play('slash');
    } else {
      this.shots.push({ kind: 'harrow', x: h.x + h.face * 55, y: h.y, vx: h.face * 1250, life: 0.55, team: 'hero', owner: h, dmg: 0.9, hit: [], scale: 1 });
      Sfx.play('swing');
    }
  },
  // every foe within R of (x, y) (an ellipse, flat like the floor) takes a hit; returns how many
  areaHit: function (h, x, y, R, pow, knock, sure, fxFoe) {
    var n = 0;
    for (var j = 0; j < this.enemies.length; j++) {
      var e = this.enemies[j]; if (!this.hittable(e, h.z)) continue;
      var dx = e.x - x, dy = (e.y - y) * 2;
      if (Math.sqrt(dx * dx + dy * dy) < R + e.d.r) {
        this.damageEnemy(e, pow, dx >= 0 ? 1 : -1, knock, sure); n++;
        if (fxFoe) this.fx.push({ sheet: fxFoe[0], anim: fxFoe[1], x: e.x + rand(-20, 20), y: e.y - this.enemyHeight(e) * 0.2, life: 0.3, max: 0.3, scale: fxFoe[2], flip: Math.random() < 0.5 });
      }
    }
    return n;
  },
  // Darius's greatsword: wide heavy swings; the third brings the blade down in a crystal eruption
  dariusSwing: function (h, combo, mult) {
    if (combo === 2) {
      this.meleeHit(h, 215, 70, mult * 1.15, 320);
      this.fx.push({ sheet: 'darius_fx', anim: 'crystal', x: h.x + h.face * 150, y: h.y + 6, life: 0.3, max: 0.3, scale: 0.9 });
      this.fx.push({ sheet: 'darius_fx', anim: 'crystal', x: h.x + h.face * 205, y: h.y + 2, life: 0.26, max: 0.26, scale: 0.65, flip: true });
      Sfx.play('slash'); this.shake = Math.max(this.shake, 0.15);
    } else { this.meleeHit(h, 165, 55, mult * 1.1, 170); Sfx.play('swing'); }
  },
  // Nyx's daggers: short quick cuts; the third is a rising double slash
  nyxCut: function (h, combo, mult) {
    if (combo === 2) {
      this.meleeHit(h, 140, 50, mult * 1.05, 220);
      this.fx.push({ sheet: 'nyx_fx', anim: 'crescent', x: h.x + h.face * 80, y: h.y + 10, life: 0.22, max: 0.22, scale: 0.6, flip: h.face < 0 });
      Sfx.play('slash');
    } else { this.meleeHit(h, 115, 45, mult * 0.95, 100); Sfx.play('swing'); }
  },
  // the attack out of a dash: Darius spins (hits all around), Nyx slashes through what is ahead
  dashStrike: function (h) {
    if (h.cls === 'darius') {
      var n = this.areaHit(h, h.x, h.y, 170, 1.4, 260, false);
      this.fx.push({ sheet: 'darius_fx', anim: 'swirl', x: h.x, y: h.y + 30, life: 0.25, max: 0.25, scale: 1.1, grow: 1 });
      if (n) this.stop(0.06);
    } else this.meleeHit(h, 170, 55, 1.4, 200);
    Sfx.play('slash');
  },
  // Wrath of the Abyss: a shadow demon rises around Darius and blasts everything near away
  abyssWrath: function (h, pow) {
    Sfx.play('fire'); Sfx.play('boom'); this.shake = 0.4;
    this.fx.push({ sheet: 'darius_fx', anim: 'demon', x: h.x, y: h.y + 20, life: 0.6, max: 0.6, scale: 1.5, grow: 0.8 });
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2;
      this.fx.push({ sheet: 'darius_fx', anim: i % 2 ? 'flame' : 'pillar', x: h.x + Math.cos(a) * 70, y: h.y + Math.sin(a) * 28, vx: Math.cos(a) * 380, vy: Math.sin(a) * 160,
        life: 0.5, max: 0.5, scale: 0.8, flip: Math.cos(a) < 0, grow: 0.3 });
    }
    this.areaHit(h, h.x, h.y, 260, pow, 420, true);
  },
  // Shadow Slash: Nyx streaks ahead (sliding on through the rest of the cast) and cuts every foe in her path
  shadowSlash: function (h, pow) {
    var reach = 290, n = 0;
    for (var j = 0; j < this.enemies.length; j++) {
      var e = this.enemies[j]; if (!this.hittable(e, h.z)) continue;
      var dx = (e.x - h.x) * h.face;
      if (dx > -40 && dx < reach + e.d.r && Math.abs(e.y - h.y) < 60 + e.d.r * 0.35) { this.damageEnemy(e, pow, h.face, 180, true); n++; }
    }
    h.slide = h.face * 1500; h.inv = Math.max(h.inv, 0.3);
    for (var g = 0; g < 4; g++) this.ghosts.push({ x: h.x + h.face * g * 40, y: h.y, z: h.z || 0, face: h.face, life: 0.12 + g * 0.04, sheet: 'nyx' });
    this.fx.push({ sheet: 'nyx_fx', anim: 'crescent', x: h.x + h.face * 150, y: h.y + 15, life: 0.25, max: 0.25, scale: 0.85, flip: h.face < 0 });
    if (n) this.stop(0.05);
    Sfx.play('dash'); Sfx.play('slash');
  },
  // Blink Strike: through a rift to the back of the nearest foe
  blinkStrike: function (h, pow) {
    var tg = null, bd = 620;
    this.enemies.forEach(function (e) { if (!this.hittable(e)) return; var d = Math.abs(e.x - h.x) + Math.abs(e.y - h.y) * 1.5; if (d < bd) { bd = d; tg = e; } }, this);
    this.fx.push({ sheet: 'nyx_fx', anim: 'portal', x: h.x, y: h.y + 10, life: 0.4, max: 0.4, scale: 0.8 });
    if (tg) {
      var back = -(tg.face || 1), nx = tg.x + back * (tg.d.r + 45);       // behind it: the side it is not looking at
      if (this.level.islands && this.islandAt(nx) < 0) nx = tg.x - back * (tg.d.r + 45);
      h.x = nx; h.y = tg.y; h.face = nx < tg.x ? 1 : -1; this.clampFloor(h);
      this.hero = h; this.damageEnemy(tg, pow, h.face, 260, true);
      this.fx.push({ sheet: 'nyx_fx', anim: 'crescent', x: tg.x, y: tg.y + 10, life: 0.25, max: 0.25, scale: 0.8, flip: h.face < 0 });
    } else h.x += h.face * 220;
    this.clampFloor(h); h.inv = Math.max(h.inv, 0.4);
    this.fx.push({ sheet: 'nyx_fx', anim: 'portal', x: h.x, y: h.y + 10, life: 0.3, max: 0.3, scale: 0.6 });
    Sfx.play('dash');
  },
  // one Earthbreaker spike at x: hits each foe once per cast
  quakeSpike: function (s, qx) {
    this.fx.push({ sheet: 'darius_fx', anim: s.n === 5 ? 'spikes' : 'crystal', x: qx, y: s.y + 8, life: 0.4, max: 0.4, scale: s.n === 5 ? 0.8 : 0.85 + s.n * 0.05, flip: s.n % 2 === 0 });
    for (var qe = 0; qe < this.enemies.length; qe++) {
      var eq = this.enemies[qe]; if (!this.hittable(eq) || s.hit.indexOf(eq) >= 0) continue;
      if (Math.abs(eq.x - qx) < 60 + eq.d.r * 0.5 && Math.abs(eq.y - s.y) < 55 + eq.d.r * 0.3) { s.hit.push(eq); this.damageEnemy(eq, s.dmg, s.dir, 240, true); }
    }
    this.shake = Math.max(this.shake, 0.12);
  },
  // Arrow Rain: a target circle ahead; arrows fall on it for a second and a half
  arrowRain: function (h, pow) {
    var f = this.level.floor, x = h.x + h.face * 250;
    if (!this.level.town) { var xr = this.floorX(h.y); x = clamp(x, xr[0] + 60, xr[1] - 60); }
    this.shots.push({ kind: 'rain', x: x, y: h.y, vx: 0, life: 1.7, max: 1.7, team: 'hero', owner: h,
      dmg: pow, hit: [], tick: 0.35, area: true, rain: true, R: 175 });
    Sfx.play('select');
  },
  crystalStorm: function (h, pow) {
    Sfx.play('slash'); this.shake = 0.3;
    for (var i = 0; i < 10; i++) {
      var a = i / 10 * Math.PI * 2;
      this.fx.push({ sheet: 'lyra_fx', anim: 'crystals', x: h.x, y: h.y, vx: Math.cos(a) * 460, vy: Math.sin(a) * 200,
        life: 0.5, max: 0.5, scale: 0.45, flip: Math.cos(a) < 0, grow: 0.3 });
    }
    this.fx.push({ sheet: 'lyra_fx', anim: 'circle', x: h.x, y: h.y + 40, vx: 0, vy: 0, life: 0.6, max: 0.6, scale: 1.2, grow: 0.6 });
    var R = 250;
    for (var j = 0; j < this.enemies.length; j++) {
      var e = this.enemies[j]; if (!this.hittable(e)) continue;
      var dx = e.x - h.x, dy = (e.y - h.y) * 2;
      if (Math.sqrt(dx * dx + dy * dy) < R + e.d.r) this.damageEnemy(e, pow, dx >= 0 ? 1 : -1, 380, true);
    }
  },
  noMp: function (isMp) {
    var h = this.hero;
    if (isMp) this.text(h.x, h.y - 140, 'Not enough MP', '#7fb6ff', 18);
  },
  usePotion: function () {
    var h = this.hero;
    if (h.potions <= 0 || h.potCd > 0 || h.hp >= h.maxhp || h.state === 'dead') return;
    h.potions--; h.potCd = 1;
    var heal = Math.round(h.maxhp * 0.45);
    h.hp = Math.min(h.maxhp, h.hp + heal);
    this.text(h.x, h.y - 130, '+' + heal, '#6dff8a', 30);
    this.addFx('star', h.x, h.y - 60, 0.7, 0.5);
    Sfx.play('potion');
  },
  // the blue potion: 50% of max MP back (shares the potion cooldown)
  useMpPotion: function () {
    var h = this.hero;
    if (!(h.mpots > 0) || h.potCd > 0 || h.mp >= h.maxmp || h.state === 'dead') return;
    h.mpots--; h.potCd = 1;
    var amt = Math.round(h.maxmp * 0.5);
    h.mp = Math.min(h.maxmp, h.mp + amt);
    this.text(h.x, h.y - 130, '+' + amt + ' MP', '#7fb6ff', 30);
    this.addFx('star', h.x, h.y - 60, 0.7, 0.5);
    Sfx.play('potion');
  },
  flameBurst: function (h, pow) {
    Sfx.play('fire'); this.shake = 0.35;
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2;
      this.fx.push({ sheet: 'fx', anim: 'flame', x: h.x, y: h.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 180,
        life: 0.55, max: 0.55, scale: 0.55, flip: Math.cos(a) < 0, grow: 0.4 });
    }
    this.addFx('spikes', h.x, h.y + 5, 1.1, 0.5);
    var R = 240;
    for (var j = 0; j < this.enemies.length; j++) {
      var e = this.enemies[j]; if (!this.hittable(e)) continue;
      var dx = e.x - h.x, dy = (e.y - h.y) * 2;
      if (Math.sqrt(dx * dx + dy * dy) < R + e.d.r) this.damageEnemy(e, pow, dx >= 0 ? 1 : -1, 380, true);
    }
  },

  // hero melee hit check in front of the hero
  meleeHit: function (h, range, depth, mult, knock) {
    var any = false;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i]; if (e.state === 'dead' || e.state === 'enter') continue;
      var dx = (e.x - h.x) * h.face, dy = Math.abs(e.y - h.y);
      if (dx > -30 && dx < range + e.d.r && dy < depth + e.d.r * 0.35) {
        if (!this.hittable(e, h.z)) {
          if (e.d.boss && (!this.highT || this.time - this.highT > 1.2)) { this.highT = this.time; this.text(e.x, h.y - 170, 'Out of reach!', '#d8b8ff', 22); }
          continue;
        }
        this.damageEnemy(e, mult, h.face, knock, false); any = true;
      }
    }
    if (any) this.stop(0.06);
  },
  // freeze the action for a few frames on a hit (stronger for crits and finishing blows); hits close together
  // (multi-hit skills) freeze only once in a while, so the game never stutters
  stop: function (t) {
    if (this.time - (this.stopAt || -9) < 0.14 && t <= this.hitStop) return;
    this.hitStop = Math.max(this.hitStop, t); this.stopAt = this.time;
  },
  // sparks and a flash ring where a hit lands
  impact: function (x, y, dir, big, color) {
    var n = big ? 9 : 5;
    for (var i = 0; i < n; i++) {
      var a = (dir > 0 ? 0 : Math.PI) + rand(-1.1, 1.1), sp = rand(380, big ? 900 : 650);
      this.sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - 80, life: rand(0.12, 0.24), max: 0.24, c: color || '#fff2c0', w: big ? 4 : 3 });
    }
    this.sparks.push({ ring: true, x: x, y: y, life: 0.16, max: 0.16, r: big ? 70 : 46, c: big ? '#ffe27a' : '#ffffff' });
  },
  updateSparks: function (dt) {
    for (var i = this.sparks.length - 1; i >= 0; i--) {
      var k = this.sparks[i]; k.life -= dt;
      if (k.life <= 0) { this.sparks.splice(i, 1); continue; }
      if (!k.ring) { k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= 0.86; k.vy = k.vy * 0.86 + 900 * dt; }
    }
  },
  drawSparks: function (ctx) {
    if (!this.sparks.length) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (var i = 0; i < this.sparks.length; i++) {
      var k = this.sparks[i], p = k.life / k.max;
      ctx.globalAlpha = Math.min(1, p * 1.6); ctx.strokeStyle = k.c;
      if (k.ring) { ctx.lineWidth = 6 * p + 1; ctx.beginPath(); ctx.ellipse(k.x, k.y, k.r * (1.2 - p * 0.8), k.r * (1.2 - p * 0.8) * 0.75, 0, 0, Math.PI * 2); ctx.stroke(); }
      else { ctx.lineWidth = k.w * p + 1; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x - k.vx * 0.035, k.y - k.vy * 0.035); ctx.stroke(); }
    }
    ctx.restore();
  },

  // a hit landed in the air (by a swing, or a shot / skill from the last 0.6 s): a small lift and a moment held up.
  // One swing hitting several foes counts once; at most AIR_HITS per time in the air.
  airTime: function (h) {
    if (!(h.z > 0) || h.state === 'dead' || h.state === 'hurt' || h.state === 'fall' || h.state === 'dash') return;
    if (this.time - (h.actAt === undefined ? -9 : h.actAt) > 0.6 || this.time - (h.airHitAt === undefined ? -9 : h.airHitAt) < 0.15) return;
    if ((h.airHits || 0) >= this.AIR_HITS) return;
    h.airHits = (h.airHits || 0) + 1; h.airHitAt = this.time;
    h.vz = Math.max(h.vz, this.AIR_POP); h.hoverT = this.AIR_HOLD;
    this.addFx('splash', h.x, h.y - h.z + 10, 0.3, 0.2);
  },
  damageEnemy: function (e, mult, dir, knock, sure) {
    var h = this.hero;
    if (!sure && Math.random() > h.acc) {   // ACC: plain sword swings can miss
      this.text(e.x, e.y - this.enemyHeight(e) - 10, 'MISS', '#d8d8d8', 22);
      return;
    }
    var B = h.buffs || {};
    var crit = Math.random() < h.crit + (B.pact > 0 ? 0.15 : 0);
    if (CLASSES[h.cls].backstab && e.face === dir) crit = true;           // Nyx's Backstab: a hit on its back
    if (B.vanish > 0) { crit = true; mult *= 1.5; B.vanish = 0; }          // out of the smoke: the first strike
    if (B.valor > 0) mult *= 1.3;
    if (B.pact > 0) mult *= 1.5;
    if (B.fury > 0) mult *= 1.3;
    if (CLASSES[h.cls].fury && h.hp < h.maxhp * 0.5) mult *= 1.25;     // Darius's Fury
    if (e.dizzy) mult *= 1.3;                                              // a dazed Sorcerer takes more
    var dmg = Math.max(1, Math.round(h.atk * mult * rand(0.9, 1.1) * (crit ? 1.8 : 1) - e.d.def * 0.5));
    e.hp -= dmg; e.flash = 0.16; e.jolt = dir;
    if (e.maxmp && e.state === 'channel') e.mp = Math.max(0, e.mp - 4);     // hits disturb his channelling
    if (!e.d.boss && !e.d.heavy) { e.kx = dir * knock; if (e.state !== 'attack') { e.state = 'hurt'; e.t = 0; } }
    else e.kx = dir * knock * 0.15;
    var eh = this.enemyHeight(e), hy = e.y - eh * 0.5 - (e.lift || 0);
    this.text(e.x + rand(-15, 15), e.y - eh - 10 - (e.lift || 0), (crit ? 'CRIT ' : '') + dmg, crit ? '#ffd23c' : '#ffffff', crit ? 36 : 28, 0.8, true);
    this.addFx('star', e.x + rand(-20, 20), hy, crit ? 0.6 : 0.4, 0.22);
    this.impact(e.x - dir * Math.min(30, e.d.r * 0.5), hy, dir, crit);
    Sfx.play(crit ? 'crit' : 'hit');
    this.stop(crit ? 0.09 : sure ? 0.04 : 0.06);
    if (crit) this.shake = Math.max(this.shake, 0.18); else this.shake = Math.max(this.shake, 0.07);
    this.airTime(h);
    if (!h.ai && this.time - (h.buzzAt || -9) > 0.09) {       // the player feels the hit on their phone / gamepad
      h.buzzAt = this.time;
      Net.send({ m: 'buzz', ms: crit ? 50 : 30 }, h.slot);
      if (h.slot === 0 && typeof TouchPad !== 'undefined') TouchPad.buzz(crit ? 50 : 30);
    }
    if (e.hp <= 0) this.killEnemy(e);
  },

  killEnemy: function (e) {
    e.hp = 0; e.state = 'dead'; e.t = 0; this.kills++;
    this.stop(0.1); this.shake = Math.max(this.shake, 0.2);
    this.impact(e.x, e.y - this.enemyHeight(e) * 0.5 - (e.lift || 0), e.jolt || 1, true, '#ffd27a');
    Sfx.play('die');
    this.gainExp(e.d.exp);
    if (e.type === 'kingslime') {           // the king bursts into slimes
      for (var i = 0; i < 3; i++) {
        var s = this.spawnAt('slime', e.x + rand(-80, 80), e.y + rand(-30, 30));
        s.state = 'hurt'; s.t = 0; s.kx = rand(-300, 300);
      }
      this.shake = 0.5;
    }
    if (e.d.boss) {     // the finishing blow on a boss: a long freeze, then slow motion while he goes down
      this.shake = 0.8; this.boss = null; Sfx.play('boom');
      this.hitStop = 0.3; this.slowT = 1.6; this.bossDown = true;
      for (var b = 0; b < 3; b++) this.impact(e.x + rand(-60, 60), e.y - this.enemyHeight(e) * rand(0.3, 0.8) - (e.lift || 0), b % 2 ? 1 : -1, true, '#ffd27a');
    }
    if (e.d.ai === 'sorcerer') {       // the arena falls silent: his shades fade, the music plays its ending
      e.lift = e.lift || 0; e.alpha = 1;
      this.enemies.forEach(function (q) { if (q.type === 'shade' && q.state !== 'dead') { q.state = 'dead'; q.t = 0; } });
      this.marks = []; this.shots = this.shots.filter(function (q) { return q.team !== 'enemy'; });
      this.text(e.x, this.level.floor.top - 300, 'No… the void… was mine…', '#d8b8ff', 28, 2.4);
      this.phase = 'won'; this.done = true; this.clearT = 7.0;
      this.showBanner('Victory!', 'The Dark Sorcerer is defeated');
      if (typeof Music !== 'undefined') Music.endBoss();
    }
    if (!e.d.boss && Math.random() < (e.type === 'shade' ? 0.3 : 0.14) && this.islandAt(e.x) >= 0) this.drops.push({ kind: Math.random() < 0.35 ? 'mpot' : null, x: e.x, y: e.y, t: 0 });     // a red potion, or now and then a blue one
    this.dropLoot(e);
  },

  // gold from every monster; gear now and then (more often from big ones, always from bosses)
  dropLoot: function (e) {
    var d = e.d, f = this.level.floor, self = this;
    var spot = function (dx) {
      var x = e.x + dx, y = clamp(e.y + rand(-25, 25), f.top, f.bot);
      if (self.level.islands) x = self.safeX(x, self.islandAt(e.x) >= 0 ? self.islandAt(e.x) : undefined);
      return { x: x, y: y };
    };
    var coins = d.boss ? 6 : d.heavy ? 3 : 1, total = Math.max(1, Math.round(d.exp * (d.boss ? 0.6 : 0.35) * rand(0.8, 1.2)));
    for (var c = 0; c < coins; c++) { var p = spot(rand(-60, 60)); this.drops.push({ kind: 'gold', amt: Math.max(1, Math.round(total / coins)), x: p.x, y: p.y, t: 0, vx: rand(-120, 120) }); }
    var chance = d.boss ? 1 : d.heavy ? 0.22 : e.type === 'shade' ? 0.03 : 0.07, n = d.boss ? 2 : Math.random() < chance ? 1 : 0;
    for (var k = 0; k < n; k++) {
      var r = d.boss ? (k === 0 ? (Math.random() < 0.25 ? 3 : 2) : Loot.rollRarity(1.5)) : Loot.rollRarity(d.heavy ? 1.5 : 1);
      var slot = Math.floor(Math.random() * 6), who = this.heroes[Math.floor(Math.random() * this.heroes.length)];
      var it = Loot.make(slot, Loot.areaLevel() + (d.boss ? 2 : 0), r, who ? who.cls : 'zen');
      var q = spot(rand(-80, 80)); this.drops.push({ kind: 'gear', item: it, x: q.x, y: q.y, t: 0 });
    }
  },
  spawnAt: function (type, x, y) {
    var d = MOBS[type];
    var e = { type: type, d: d, hp: d.hp, maxhp: d.hp, x: x, y: y, face: -1, state: 'chase', t: 0, anim: 0,
      flash: 0, kx: 0, cd: 1, hitDone: false, hover: 0 };
    this.clampFloor(e);
    this.enemies.push(e);
    return e;
  },

  // every player gets the full EXP of each kill
  gainExp: function (n) {
    for (var i = 0; i < this.heroes.length; i++) {
      var h = this.heroes[i];
      h.exp += n;
      if (!h.ai) this.text(h.x, h.y - 150, '+' + n + ' EXP', '#ffe27a', 20);
      while (h.exp >= h.next) {
        h.exp -= h.next; this.levelUp(h);
        h.hp = h.maxhp; h.mp = h.maxmp;
        this.text(h.x, h.y - 180, 'LEVEL UP!  Lv ' + h.lvl, '#ffd23c', 36, 1.6);
        if (!h.ai) this.text(h.x, h.y - 215, '+1 skill point', '#9fe8ff', 22, 1.6);
        this.addFx('spikes', h.x, h.y, 1.0, 0.6);
        Sfx.play('level');
      }
    }
  },

  // kind: 'meteor' (from above: jumping does not help) or 'air' (flying monster)
  hurtHero: function (raw, fromX, knockdown, element, kind) {
    var h = this.hero;
    if (h.inv > 0 || h.state === 'dead' || h.state === 'fall' || this.cut || (h.buffs && h.buffs.vanish > 0)) return;
    if (h.state === 'dash' || (h.air && kind !== 'meteor' && kind !== 'air')) {
      if (!h.evadeT || this.time - h.evadeT > 0.4) { this.text(h.x, h.y - 140, 'Evade!', '#9fe8ff', 26); h.evadeT = this.time; }
      return;
    }
    if (Math.random() < h.eva) {            // EVA: dodge
      h.inv = 0.35;
      this.text(h.x, h.y - 130, 'Dodge!', '#bfe9ff', 24);
      return;
    }
    if (element === 'fire') raw *= 1 - h.resfire;
    if (element === 'ice') raw *= 1 - h.resice;
    var dmg = Math.max(1, Math.round(raw * rand(0.9, 1.1) - h.def * 0.6));
    h.hp -= dmg; h.inv = knockdown ? 1.3 : 0.8;
    this.text(h.x, h.y - 130, '-' + dmg, '#ff5a5a', 30);
    this.shake = Math.max(this.shake, knockdown ? 0.4 : 0.2);
    Sfx.play('hurt');
    if (!h.ai) Net.send({ m: 'buzz', ms: knockdown ? 160 : 70 }, h.slot);
    if (!h.ai && h.slot === 0 && typeof TouchPad !== 'undefined') TouchPad.buzz(knockdown ? 160 : 70);
    if (h.hp <= 0) {
      h.hp = 0; h.state = 'dead'; h.t = 0; h.anim = 0; h.reviveT = 0;
      if (this.heroes.length > 1 && this.alive().length) this.text(h.x, h.y - 160, CLASSES[h.cls].name + ' is down!', '#ff9a7a', 26, 1.5);
      return;
    }
    h.state = 'hurt'; h.t = 0; h.down = !!knockdown;
    h.kx = (h.x < fromX ? -1 : 1) * (knockdown ? 420 : 220);
  },

  // ------------------------------------------------------------ enemies
  enemyHeight: function (e) {
    if (e.d.ai === 'sorcerer') return 230 * e.d.scale + (e.lift || 0);
    var anim = e.d.slime || e.d.dragon || e.d.anims || e.d.full ? 'idle' : e.d.img;
    return Assets.size(e.d.sheet, anim).h * e.d.scale * this.depthScale(e.y);
  },

  updateEnemy: function (e, dt) {
    e.tgtT = (e.tgtT || 0) - dt;
    if (e.tgtT <= 0 || !e.tgt || e.tgt.state === 'dead' || this.heroes.indexOf(e.tgt) < 0) { e.tgt = this.nearestHero(e.x, e.y); e.tgtT = rand(0.8, 1.4); }
    this.hero = e.tgt;      // hero-targeting helpers below work on this.hero
    var h = this.hero, d = e.d;
    e.t += dt; e.anim += dt; e.flash = Math.max(0, e.flash - dt);
    if (e.state === 'dead') return;
    if (e.ox !== undefined && dt > 0) e.mv = lerp(e.mv || 0, (Math.abs(e.x - e.ox) + Math.abs(e.y - e.oy)) / dt, 0.25);   // speed, for walk / run / idle frames
    e.ox = e.x; e.oy = e.y;
    e.x += e.kx * dt; e.kx *= Math.pow(0.02, dt);
    var dx = h.x - e.x, dy = h.y - e.y, adx = Math.abs(dx);
    var sp = d.spd * this.depthScale(e.y);

    if (e.state === 'enter') {          // walk in from the edge of the screen
      e.x += e.face * sp * 1.2 * dt;
      var xr = this.floorX(e.y);
      if (e.x > xr[0] + 40 && e.x < xr[1] - 40) { e.state = 'chase'; e.t = 0; }
      return;
    }
    if (e.state === 'hurt') { if (e.t > 0.3) { e.state = 'chase'; e.t = 0; } this.clampFloor(e); return; }
    if (e.stunT > 0) { e.stunT -= dt; if (!e.d.ai || e.d.ai !== 'sorcerer' || !e.lift) { this.clampFloor(e); return; } }   // Eclipse Roar

    if (d.ai === 'sorcerer') return this.updateSorcerer(e, dt);
    if (d.ai === 'king') return this.updateKing(e, dt, dx, dy);
    if (d.ai === 'dragon') return this.updateDragon(e, dt, dx, dy);
    if (d.ai === 'colossus') return this.updateColossus(e, dt, dx, dy);

    if (e.state === 'chase') {
      e.cd -= dt;
      if (Math.abs(dx) > 5) e.face = dx > 0 ? 1 : -1;
      var reach = 60 + d.r;
      e.far = adx > 300;
      if (d.ai === 'ranged' || d.ai === 'beam') {
        // keep distance, line up vertically, shoot
        var near = d.ai === 'beam' ? 200 : 320, far = d.ai === 'beam' ? 380 : 520;
        var want = adx < near ? -1 : adx > far ? 1 : 0;
        e.x += Math.sign(dx) * want * sp * dt;
        e.y += clamp(dy, -1, 1) * sp * 0.7 * dt;
        if (e.cd <= 0 && Math.abs(dy) < 40 && adx < (d.ai === 'beam' ? 430 : 700)) { e.state = 'windup'; e.t = 0; e.shoot = true; }
      } else {
        var tx = h.x - Math.sign(dx || 1) * (reach - 10);
        var mvx = tx - e.x, mvy = dy;
        var len = Math.sqrt(mvx * mvx + mvy * mvy) || 1;
        var hop = d.ai === 'hop' ? (Math.sin(e.anim * 7) > -0.2 ? 1 : 0.15) : 1;
        if (len > 8) { e.x += mvx / len * sp * hop * dt; e.y += mvy / len * sp * 0.7 * hop * dt; }
        if (e.cd <= 0 && adx < reach + 10 && Math.abs(dy) < 30 + d.r * 0.3) { e.state = 'windup'; e.t = 0; e.shoot = false; }
        // hybrids also shoot when the hero keeps away
        else if (d.ai === 'hybrid' && e.cd <= 0 && adx > 260 && adx < 650 && Math.abs(dy) < 40) { e.state = 'windup'; e.t = 0; e.shoot = true; }
      }
    } else if (e.state === 'windup') {
      if (e.t > (d.heavy ? 0.7 : d.ai === 'beam' ? 0.65 : 0.45)) { e.state = 'attack'; e.t = 0; e.hitDone = false; }
    } else if (e.state === 'attack') {
      if (d.ai === 'beam') {
        // a straight beam: everything on its line in front is hit once
        if (!e.hitDone && e.t > 0.12) {
          e.hitDone = true; Sfx.play('fire');
          for (var bi = 0; bi < this.heroes.length; bi++) {
            this.hero = this.heroes[bi]; var bx = (this.hero.x - e.x) * e.face;
            if (bx > -10 && bx < 440 && Math.abs(this.hero.y - e.y) < 34) this.hurtHero(d.atk * 1.2, e.x, false, null, 'air');
          }
        }
      } else if (d.ai === 'ranged' || e.shoot) {
        if (!e.hitDone) {
          e.hitDone = true;
          if (d.mshot) this.shots.push({ kind: 'mob', sheet: d.sheet, x: e.x + e.face * 40 * d.scale, y: e.y, vx: e.face * (d.heavy ? 520 : 470), life: 1.8, team: 'enemy', dmg: d.atk * (d.ai === 'hybrid' ? 0.85 : 1), hit: [], element: d.element, lift: d.lift || 0, scale: d.heavy ? 1.0 : 0.85 });
          else this.shots.push({ kind: d.shot || 'arrow', x: e.x + e.face * 30, y: e.y, vx: e.face * (d.shot ? 440 : 520), life: 1.8, team: 'enemy', dmg: d.atk, hit: [] });
          Sfx.play('swing');
        }
      } else {
        if (e.t < 0.18) e.x += e.face * (d.ai === 'fly' ? 420 : 260) * dt;
        if (!e.hitDone && e.t > 0.1) {
          e.hitDone = true;
          var ddx = (h.x - e.x) * e.face;
          for (var hi = 0; hi < this.heroes.length; hi++) {     // a swing hits every hero in reach
            this.hero = this.heroes[hi]; h = this.hero; ddx = (h.x - e.x) * e.face;
            if (ddx > -20 && ddx < d.r + 70 && Math.abs(h.y - e.y) < 30 + d.r * 0.35) this.hurtHero(d.atk, e.x, d.heavy, d.element, d.ai === 'fly' ? 'air' : null);
          }
          if (d.heavy) { this.shake = 0.3; Sfx.play('boom'); }
        }
      }
      if (e.t > (d.ai === 'beam' ? 0.6 : d.full ? 0.45 : 0.3)) { e.state = 'chase'; e.t = 0; e.cd = rand(1.0, 2.0) * (d.heavy ? 1.5 : 1) * (d.ai === 'beam' ? 1.4 : 1); }
    }
    this.clampFloor(e);
  },

  // King Slime: big hops toward the hero, landing slam, calls more slimes
  updateKing: function (e, dt, dx, dy) {
    var h = this.hero;
    e.face = dx > 0 ? 1 : -1;
    e.summonT -= dt;
    if (e.state === 'chase') {
      e.cd -= dt;
      if (e.cd <= 0) {
        e.state = 'hop'; e.t = 0;
        e.sx = e.x; e.sy = e.y;
        e.tx = clamp(h.x + rand(-40, 40), 0, W); e.ty = h.y;
        this.marks.push({ x: e.tx, y: e.ty, rx: 170, ry: 60, life: 0.9, max: 0.9, color: '255,80,60' });
      }
      if (e.summonT <= 0) {
        e.summonT = 9;
        var n = 0; for (var i = 0; i < this.enemies.length; i++) if (this.enemies[i].type === 'slime' && this.enemies[i].state !== 'dead') n++;
        if (n < 4) { this.spawn('slime'); this.spawn('slime'); this.text(e.x, e.y - 260, 'Rise, my children!', '#ffd23c', 24); }
      }
    } else if (e.state === 'hop') {
      var T = 0.9, k = Math.min(1, e.t / T);
      e.x = lerp(e.sx, e.tx, k); e.y = lerp(e.sy, e.ty, k);
      e.hover = Math.sin(k * Math.PI) * 200;
      if (k >= 1) {
        e.hover = 0; e.state = 'chase'; e.t = 0; e.cd = e.hp < e.maxhp * 0.5 ? 0.9 : 1.5;
        this.shake = 0.4; Sfx.play('boom');
        this.addFx('splash', e.x, e.y + 10, 1.4, 0.45);
        var ddx = h.x - e.x, ddy = (h.y - e.y) * 2.6;
        if (Math.sqrt(ddx * ddx + ddy * ddy) < 190) this.hurtHero(e.d.atk * 1.3, e.x, true);
      }
    }
    this.clampFloor(e);
  },

  // Ancient Dragon: claw up close, fire breath down a line, meteors on the hero's position
  updateDragon: function (e, dt, dx, dy) {
    var h = this.hero, d = e.d, adx = Math.abs(dx);
    var enraged = e.hp < e.maxhp * 0.5;
    if (e.state === 'chase') {
      e.act = 'walk';
      e.face = dx > 0 ? 1 : -1;
      e.cd -= dt * (enraged ? 1.4 : 1);
      var want = 230;
      if (adx > want) e.x += Math.sign(dx) * d.spd * dt;
      e.y += clamp(dy, -1, 1) * d.spd * 0.6 * dt;
      if (e.cd <= 0) {
        var r = Math.random();
        if (adx < 330 && Math.abs(dy) < 90 && r < 0.55) this.dragonDo(e, 'claw');
        else if (r < 0.75 || adx > 600) this.dragonDo(e, 'fire');
        else this.dragonDo(e, 'meteor');
      }
    } else {
      var a = e.state;
      if (a === 'claw') {
        if (!e.hitDone && e.t > 0.55) {
          e.hitDone = true; Sfx.play('swing');
          var ddx = (h.x - e.x) * e.face;
          if (ddx > 0 && ddx < 330 && Math.abs(h.y - e.y) < 90) this.hurtHero(d.atk, e.x, true);
        }
        if (e.t > 1.0) this.dragonIdle(e, enraged);
      } else if (a === 'fire') {
        if (e.t > 0.9 && e.t < 2.3) {
          e.tick = (e.tick || 0) - dt;
          if (e.tick <= 0) {
            e.tick = 0.22;
            var fx = (h.x - e.x) * e.face;
            if (fx > 80 && fx < 680 && Math.abs(h.y - e.y) < 70) this.hurtHero(d.atk * 0.6, e.x, false, 'fire');
          }
          if (!e.fireSnd) { e.fireSnd = true; Sfx.play('fire'); }
        }
        if (e.t > 2.5) this.dragonIdle(e, enraged);
      } else if (a === 'meteor') {
        if (!e.hitDone && e.t > 0.8) {
          e.hitDone = true;
          var n = enraged ? 7 : 5;
          for (var i = 0; i < n; i++) {
            var px = i === 0 ? h.x : h.x + rand(-380, 380), py = i === 0 ? h.y : rand(this.level.floor.top, this.level.floor.bot);
            var delay = 1.1 + i * 0.18;
            this.marks.push({ x: px, y: py, rx: 85, ry: 30, life: delay, max: delay, color: '170,80,255', meteor: true });
          }
        }
        if (e.t > 1.6) this.dragonIdle(e, enraged);
      }
    }
    this.clampFloor(e);
  },
  dragonDo: function (e, a) {
    e.state = a; e.t = 0; e.hitDone = false; e.fireSnd = false; e.tick = 0;
    if (a === 'fire') {
      Sfx.play('roar');
      this.marks.push({ x: e.x + e.face * 380, y: e.y, rx: 300, ry: 55, life: 0.9, max: 0.9, color: '255,120,40' });
    }
    if (a === 'meteor') { Sfx.play('roar'); this.shake = 0.5; }
  },
  // Frost Colossus: heavy punch, ice spikes erupting under the heroes (jump them), shard volleys, calls gale spirits
  updateColossus: function (e, dt, dx, dy) {
    var h = this.hero, d = e.d, adx = Math.abs(dx), enraged = e.hp < e.maxhp * 0.5;
    e.summonT -= dt;
    if (e.state === 'chase') {
      e.face = dx > 0 ? 1 : -1;
      e.cd -= dt * (enraged ? 1.4 : 1);
      if (adx > 200) e.x += Math.sign(dx) * d.spd * dt;
      e.y += clamp(dy, -1, 1) * d.spd * 0.6 * dt;
      if (e.summonT <= 0) {
        e.summonT = 12;
        var n = 0; for (var i = 0; i < this.enemies.length; i++) if (this.enemies[i].type === 'wind' && this.enemies[i].state !== 'dead') n++;
        if (n < 3) { this.spawn('wind'); this.spawn('wind'); this.text(e.x, e.y - 300, 'Winds of the peak, rise!', '#bfe9ff', 24); }
      }
      if (e.cd <= 0) {
        var r = Math.random();
        if (adx < 300 && Math.abs(dy) < 90 && r < 0.5) this.colossusDo(e, 'punch');
        else if (r < 0.75) this.colossusDo(e, 'spikes');
        else this.colossusDo(e, 'shards');
      }
    } else if (e.state === 'punch') {
      if (e.t < 0.6) e.act = 0; else e.act = 1;
      if (!e.hitDone && e.t > 0.6) {
        e.hitDone = true; Sfx.play('boom'); this.shake = 0.35;
        for (var hi = 0; hi < this.heroes.length; hi++) {
          this.hero = this.heroes[hi]; var hx = (this.hero.x - e.x) * e.face;
          if (hx > -20 && hx < 320 && Math.abs(this.hero.y - e.y) < 95) this.hurtHero(d.atk, e.x, true, 'ice');
        }
      }
      if (e.t > 1.1) this.colossusIdle(e, enraged);
    } else if (e.state === 'spikes') {
      if (!e.hitDone && e.t > 0.5) {
        e.hitDone = true;
        var targets = this.alive(), k = enraged ? 3 : 2;
        for (var ti = 0; ti < targets.length; ti++) {
          var t = targets[ti];
          for (var j = 0; j < k; j++) {
            var delay = 0.9 + j * 0.35;
            this.marks.push({ x: j === 0 ? t.x : t.x + rand(-160, 160), y: j === 0 ? t.y : clamp(t.y + rand(-50, 50), this.level.floor.top, this.level.floor.bot),
              rx: 95, ry: 34, life: delay, max: delay, color: '120,200,255', spikes: true });
          }
        }
        Sfx.play('warn');
      }
      if (e.t > 1.3) this.colossusIdle(e, enraged);
    } else if (e.state === 'shards') {
      if (!e.hitDone && e.t > 0.55) {
        e.hitDone = true; Sfx.play('slash');
        for (var q = -1; q <= 1; q++) this.shots.push({ kind: 'shard', x: e.x + e.face * 120, y: e.y + q * 6, vx: e.face * 560, vy: q * 70, life: 2.0, team: 'enemy', dmg: d.atk * 0.8, hit: [], element: 'ice' });
      }
      if (e.t > 1.0) this.colossusIdle(e, enraged);
    }
    this.clampFloor(e);
  },
  colossusDo: function (e, a) { e.state = a; e.t = 0; e.hitDone = false; if (a !== 'punch') { Sfx.play('roar'); this.shake = 0.25; } },
  colossusIdle: function (e, enraged) { e.state = 'chase'; e.t = 0; e.cd = enraged ? rand(0.8, 1.3) : rand(1.3, 2.0); },
  dragonIdle: function (e, enraged) { e.state = 'chase'; e.t = 0; e.cd = enraged ? rand(0.8, 1.4) : rand(1.4, 2.2); },

  // ------------------------------------------------------------ shots, effects
  updateShots: function (dt) {
    var hs = this.heroes;
    for (var i = this.shots.length - 1; i >= 0; i--) {
      var s = this.shots[i];
      if (s.delay > 0) { s.delay -= dt; if (s.delay <= 0 && s.owner) { s.x = s.owner.x + (s.vx > 0 ? 50 : -50); s.y = s.owner.y; s.z0 = Math.max(40, s.owner.z || 0); Sfx.play('swing'); } continue; }
      s.x += s.vx * dt; s.y += (s.vy || 0) * dt; s.life -= dt;
      if (s.z0 === undefined) s.z0 = s.team === 'hero' && !s.area && s.owner && s.owner.z > 0 ? s.owner.z : 0;   // fired in the air: flies at that height
      if (s.team === 'hero') {
        this.hero = hs.indexOf(s.owner) >= 0 ? s.owner : hs[0];   // damage uses the caster's stats
        if (s.kind === 'sigil') {           // Sun Sigil: heals the allies inside twice a second
          s.tick -= dt;
          if (s.tick <= 0) {
            s.tick = 0.5;
            for (var sg = 0; sg < hs.length; sg++) {
              var ho = hs[sg]; if (ho.state === 'dead' || ho.state === 'fall') continue;
              var gx = ho.x - s.x, gy = (ho.y - s.y) * 2;
              if (Math.sqrt(gx * gx + gy * gy) < 200 && ho.hp < ho.maxhp) {
                var amt = Math.round(ho.maxhp * s.heal); ho.hp = Math.min(ho.maxhp, ho.hp + amt);
                this.text(ho.x + rand(-10, 10), ho.y - 130, '+' + amt, '#6dff8a', 20, 0.7);
              }
            }
          }
        } else if (s.kind === 'familiar') {  // Shadow Familiar: flies to the nearest foe and bites it
          var tf = null, bf2 = 1e9;
          for (var fe = 0; fe < this.enemies.length; fe++) { var en = this.enemies[fe]; if (!this.hittable(en)) continue; var dd = Math.abs(en.x - s.x) + Math.abs(en.y - s.y); if (dd < bf2) { bf2 = dd; tf = en; } }
          var ox = (tf ? tf.x - (tf.x > s.owner.x ? 40 : -40) : s.owner.x - s.owner.face * 60) - s.x, oy = (tf ? tf.y : s.owner.y) - s.y, od = Math.sqrt(ox * ox + oy * oy) || 1;
          var fsp = Math.min(od / dt, 420);
          s.x += ox / od * fsp * dt; s.y += oy / od * fsp * 0.7 * dt; if (Math.abs(ox) > 4) s.face = ox > 0 ? 1 : -1;
          s.tick -= dt;
          if (tf && od < 70 + tf.d.r * 0.5 && s.tick <= 0) { s.tick = 0.6; this.damageEnemy(tf, s.dmg, s.face, 60, true); }
        } else if (s.kind === 'pulse') {   // Twin Execution / Nightfall: hits all around the caster, n times
          s.x = s.owner.x; s.y = s.owner.y; s.tick -= dt;
          if (s.tick <= 0 && s.n > 0) {
            s.n--; s.tick = s.gap;
            if (s.efx) this.fx.push({ sheet: s.efx[0], anim: s.efx[1], x: s.x, y: s.y + 40, life: 0.25, max: 0.25, scale: s.efx[2], flip: s.n % 2 === 0, grow: 0.8 });
            this.areaHit(s.owner, s.x, s.y, s.R, s.dmg, s.knock, true, s.efoe);
            Sfx.play('slash');
          }
        } else if (s.kind === 'quake') {   // Earthbreaker: a spike every 0.07 s, 85 px further each time
          s.tick -= dt;
          if (s.tick <= 0 && s.n < 5) {
            s.tick = 0.07; var qx = s.x + s.dir * s.n * 85; s.n++;
            if (this.level.islands && this.islandAt(qx) < 0) s.n = 5;     // the line ends at the edge
            else this.quakeSpike(s, qx);
          }
        } else if (s.area) {
          // vortex: pull everything nearby to the centre, hit every 0.25 s; arrow rain: hit everything in the circle
          s.vx *= Math.pow(0.2, dt); s.tick -= dt;
          var hitNow = s.tick <= 0; if (hitNow) s.tick = 0.25;
          if (s.rain && hitNow && s.life > 0.2) {
            for (var ra = 0; ra < 4; ra++) this.fx.push({ sheet: 'aelric_fx', anim: 'sprout', x: s.x + rand(-s.R, s.R) * 0.8, y: s.y + rand(-40, 40), life: 0.35, max: 0.35, scale: rand(0.35, 0.5) });
            Sfx.play('hit');
          }
          for (var v = 0; v < this.enemies.length; v++) {
            var ev = this.enemies[v]; if (!this.hittable(ev)) continue;
            var vx = s.x - ev.x, vy = s.y - ev.y, vd = Math.sqrt(vx * vx + vy * vy * 4);
            if (vd < (s.rain ? s.R : 230) + ev.d.r) {
              if (!s.rain && !ev.d.boss && !ev.d.heavy && vd > 20) { ev.x += vx / vd * 260 * dt; ev.y += vy / vd * 120 * dt; }
              if (hitNow && (!s.rain || s.life > 0.2)) this.damageEnemy(ev, s.dmg, vx < 0 ? 1 : -1, s.rain ? 40 : 0, true);
            }
          }
        } else {
          if ((s.kind === 'cleave' || s.kind === 'rage') && (s.trail -= dt) <= 0) { s.trail = 0.045; this.fx.push({ sheet: 'darius_fx', anim: 'ember', x: s.x - s.vx * 0.03, y: s.y + rand(-14, 14) + (s.kind === 'rage' ? 10 : 0), vx: -s.vx * 0.05, vy: rand(-40, 10), life: 0.28, max: 0.28, scale: rand(0.35, 0.5) * (s.kind === 'rage' ? 1.4 : 1), flip: s.vx < 0 }); }
          if (s.kind === 'gale' && (s.trail -= dt) <= 0) { s.trail = 0.05; this.fx.push({ sheet: 'aelric_fx', anim: 'leaves', x: s.x, y: s.y - 30, vx: -s.vx * 0.1, vy: rand(-30, 30), life: 0.3, max: 0.3, scale: 0.35 }); }
          for (var j = 0; j < this.enemies.length; j++) {
            var e = this.enemies[j];
            if (!this.hittable(e, s.z0) || s.hit.indexOf(e) >= 0) continue;
            if (Math.abs(e.x - s.x) < (s.wide || 50) + e.d.r * 0.6 && Math.abs(e.y - s.y) < (s.tall || 50) + e.d.r * 0.3) {
              var single = s.kind === 'orb' || s.kind === 'harrow';
              s.hit.push(e); this.damageEnemy(e, s.dmg, s.vx > 0 ? 1 : -1, single ? 90 : 200, !single);
              if (s.kind === 'orb') { s.life = 0; this.fx.push({ sheet: 'lyra_fx', anim: 'burst', x: s.x, y: s.y - 66, life: 0.25, max: 0.25, scale: 0.4 }); break; }
              if (s.kind === 'harrow') { s.life = 0; this.fx.push({ sheet: 'aelric_fx', anim: 'burst', x: s.x, y: s.y - 30, life: 0.22, max: 0.22, scale: 0.3 }); break; }
            }
          }
        }
      } else if (s.kind === 'svortex') {
        // the Sorcerer's vortex: pulls heroes in (never over an edge) and hurts those near its centre
        s.tick -= dt; var hitV = s.tick <= 0; if (hitV) s.tick = 0.5;
        for (var vh = 0; vh < hs.length; vh++) {
          var hv = hs[vh]; if (hv.state === 'dead' || hv.state === 'fall' || hv.state === 'dash' || hv.z > 0) continue;
          var px = s.x - hv.x, py = s.y - hv.y, pd = Math.sqrt(px * px + py * py * 4);
          if (pd < 250 && pd > 14 && s.life > 0.3) {
            var nx = hv.x + px / pd * 120 * dt;
            if (this.islandAt(nx) >= 0) hv.x = nx;
            hv.y += py / pd * 50 * dt;
          }
          if (hitV && pd < 105 && s.life > 0.3) { this.hero = hv; this.hurtHero(s.dmg, s.x, false, null, 'air'); }
        }
      } else {
        for (var hi = 0; hi < hs.length; hi++) {
          var h = hs[hi];
          if (h.state !== 'dead' && h.state !== 'fall' && Math.abs(h.x - s.x) < 34 && Math.abs(h.y - s.y) < 36) {
            this.hero = h; this.hurtHero(s.dmg, s.x - s.vx, false, s.element); if (h.state !== 'dash' && !h.air) s.life = 0;
          }
        }
      }
      if (s.life <= 0 || s.x < this.camX - 100 || s.x > this.camX + W + 100) {
        if (s.kind === 'mob' && Assets.sheets[s.sheet] && Assets.sheets[s.sheet].anims.impact) {     // the monster's own impact art
          var nf = Assets.frames(s.sheet, 'impact');
          this.fx.push({ sheet: s.sheet, anim: 'impact', x: s.x, y: s.y - 20 - (s.lift || 0), life: 0.12 * nf + 0.1, max: 0.12 * nf + 0.1, scale: 0.7, frames: nf, flip: s.vx < 0 });
        }
        this.shots.splice(i, 1);
      }
    }
    // telegraph marks (meteors and ice spikes land when their mark runs out)
    for (var m = this.marks.length - 1; m >= 0; m--) {
      var k = this.marks[m]; k.life -= dt;
      if (k.life <= 0) {
        if (k.sbolt || k.voidblast) {
          var sd = MOBS.sorcerer;
          if (k.sbolt) { this.fx.push({ sheet: 'lyra_fx', anim: 'burst', x: k.x, y: k.y - 20, life: 0.3, max: 0.3, scale: 0.7 }); this.addFx('swirl', k.x, k.y, 0.7, 0.35); this.shake = Math.max(this.shake, 0.2); Sfx.play('boom'); }
          else { this.fx.push({ sheet: 'sorcerer', anim: 'voidfx', x: k.x, y: k.y + 120, life: 0.7, max: 0.7, scale: 1.2, grow: 1.4 }); this.shake = 0.7; Sfx.play('boom'); Sfx.play('fire'); }
          for (var sh2 = 0; sh2 < hs.length; sh2++) {
            var hb = hs[sh2], bdx = (hb.x - k.x) / (k.rx + 15), bdy = (hb.y - k.y) / (k.ry + 20);
            if (bdx * bdx + bdy * bdy < 1) { this.hero = hb; this.hurtHero(sd.atk * (k.sbolt ? 0.75 : 1.3), k.x, !k.sbolt || hb.hp < hb.maxhp * 0.3, null, 'meteor'); }
          }
        } else if (k.energy) {
          this.shots.push({ kind: 'svortex', x: k.x, y: k.y, vx: 0, life: 2.6, max: 2.6, team: 'enemy', dmg: MOBS.sorcerer.atk * 0.32, hit: [], tick: 0.3 });
        } else if (k.meteor || k.spikes) {
          if (k.meteor) {
            this.addFx('swirl', k.x, k.y, 0.8, 0.4);
            this.fx.push({ sheet: 'fx', anim: 'meteor', x: k.x, y: k.y, vx: 0, vy: 0, life: 0.35, max: 0.35, scale: 1.4 });
          } else this.fx.push({ sheet: 'frostgolem', anim: 'spikes', x: k.x, y: k.y + 10, vx: 0, vy: 0, life: 0.5, max: 0.5, scale: 0.9 });
          this.shake = Math.max(this.shake, 0.25); Sfx.play('boom');
          for (var mh = 0; mh < hs.length; mh++) {
            var hh = hs[mh], ddx = hh.x - k.x, ddy = (hh.y - k.y) * 2.8;
            if (Math.sqrt(ddx * ddx + ddy * ddy) < k.rx + 15) {
              this.hero = hh;
              if (k.meteor) this.hurtHero(MOBS.dragon.atk * 1.1, k.x, true, null, 'meteor');
              else this.hurtHero(MOBS.colossus.atk * 0.9, k.x, true, 'ice');     // spikes come from the ground: jump them
            }
          }
        }
        this.marks.splice(m, 1);
      }
    }
    // potion pickups (whoever walks over it)
    for (var p = this.drops.length - 1; p >= 0; p--) {
      var dr = this.drops[p], got = null; dr.t += dt;
      if (dr.kind === 'gold') {        // coins hop out, then fly to the nearest hero
        if (dr.t < 0.5) { dr.x += dr.vx * dt; dr.vx *= 0.92; continue; }
        var gh = this.nearestHero(dr.x, dr.y), gx = gh.x - dr.x, gy = gh.y - dr.y, gd = Math.sqrt(gx * gx + gy * gy) || 1, gs = Math.min(gd, 900 * dt * Math.min(3, dr.t));
        dr.x += gx / gd * gs; dr.y += gy / gd * gs;
        if (gd < 30) {
          this.gold += dr.amt; this.drops.splice(p, 1);
          this.text(gh.x + rand(-20, 20), gh.y - 110, '+' + dr.amt + ' g', '#ffd84a', 20, 0.7); Sfx.play('select');
        }
        continue;
      }
      for (var ph = 0; ph < hs.length; ph++) if (hs[ph].state !== 'dead' && Math.abs(dr.x - hs[ph].x) < 45 && Math.abs(dr.y - hs[ph].y) < 35) got = hs[ph];
      if (got && dr.kind === 'gear') {
        var sold = Loot.toBag(dr.item), R = Loot.RAR[dr.item.r];
        this.drops.splice(p, 1);
        this.text(got.x, got.y - 150, sold ? 'Bag full – sold for ' + sold + ' g' : R.name + ': ' + dr.item.name, R.color, dr.item.r >= 2 ? 28 : 22, 1.6);
        Sfx.play(dr.item.r >= 2 ? 'level' : 'potion');
        if (!got.ai) { Net.send({ m: 'buzz', ms: 40 }, got.slot); if (got.slot === 0 && typeof TouchPad !== 'undefined') TouchPad.buzz(40); }
      } else if (got && dr.kind === 'mpot') {
        got.mpots = Math.min(9, (got.mpots || 0) + 1); this.drops.splice(p, 1);
        this.text(got.x, got.y - 130, 'MP Potion +1', '#7fb6ff', 22); Sfx.play('potion');
      } else if (got) {
        got.potions = Math.min(9, got.potions + 1); this.drops.splice(p, 1);
        this.text(got.x, got.y - 130, 'Potion +1', '#ff8fb0', 22); Sfx.play('potion');
      } else if (dr.t > (dr.kind === 'gear' ? 40 : 14)) this.drops.splice(p, 1);
    }
    for (var f = this.fx.length - 1; f >= 0; f--) {
      var x = this.fx[f]; x.life -= dt; x.x += (x.vx || 0) * dt; x.y += (x.vy || 0) * dt;
      if (x.grow) x.scale += x.grow * dt;
      if (x.life <= 0) this.fx.splice(f, 1);
    }
    for (var gi = this.ghosts.length - 1; gi >= 0; gi--) { this.ghosts[gi].life -= dt; if (this.ghosts[gi].life <= 0) this.ghosts.splice(gi, 1); }
    for (var t = this.texts.length - 1; t >= 0; t--) {
      var tx = this.texts[t]; tx.life -= dt; tx.y -= 40 * dt;
      if (tx.life <= 0) this.texts.splice(t, 1);
    }
    for (var q = this.enemies.length - 1; q >= 0; q--) {
      var en = this.enemies[q];
      if (en.state === 'dead' && en.t > (en.d.boss ? 3.5 : 0.8)) this.enemies.splice(q, 1);
    }
  },

  addFx: function (anim, x, y, scale, life) {
    this.fx.push({ sheet: 'fx', anim: anim, x: x, y: y, vx: 0, vy: 0, life: life, max: life, scale: scale });
  },
  text: function (x, y, s, color, size, life, pop) {
    this.texts.push({ x: x, y: y, s: s, color: color, size: size || 24, life: life || 0.9, max: life || 0.9, pop: pop });
  },

  // light separation so monsters don't stack on one spot
  separate: function () {
    var es = this.enemies;
    for (var i = 0; i < es.length; i++) for (var j = i + 1; j < es.length; j++) {
      var a = es[i], b = es[j];
      if (a.state === 'dead' || b.state === 'dead' || a.d.boss || b.d.boss) continue;
      var dx = b.x - a.x, dy = (b.y - a.y) * 2, d2 = dx * dx + dy * dy, min = (a.d.r + b.d.r) * 0.8;
      if (d2 < min * min && d2 > 0.01) {
        var d = Math.sqrt(d2), push = (min - d) * 0.5 / d;
        a.x -= dx * push * 0.5; b.x += dx * push * 0.5; a.y -= dy * push * 0.15; b.y += dy * push * 0.15;
      }
    }
  },

  update: function (dt) {
    this.time += dt;
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    this.shake = Math.max(0, this.shake - dt);
    this.bufferInput();
    if (this.hitStop > 0) { this.hitStop -= dt; this.updateSparks(dt); return; }
    this.updateSparks(dt);
    if (this.slowT > 0) { this.slowT -= dt; dt *= 0.35 + 0.65 * Math.max(0, 1 - this.slowT / 1.6) * Math.max(0, 1 - this.slowT / 1.6); }
    for (var hi = 0; hi < this.heroes.length; hi++) { this.hero = this.heroes[hi]; this.updateHero(dt); }
    for (var i = 0; i < this.enemies.length; i++) this.updateEnemy(this.enemies[i], dt);
    this.separate();
    this.updateShots(dt);
    this.hero = this.heroes[0];
    if (this.level.scroll) { this.updateCamera(dt); this.updateScroll(dt); }
    else if (this.level.town) Town.update(dt); else this.updateWaves(dt);
    // everyone down: game over
    if (!this.level.town && !this.alive().length) {
      this.overT = (this.overT || 0) + dt;
      if (this.overT > 2.2 && !this.overSent) { this.overSent = true; if (this.onGameOver) this.onGameOver(); }
    } else this.overT = 0;
  },

  // ------------------------------------------------------------ drawing
  draw: function (ctx) {
    ctx.save();
    if (this.shake > 0) ctx.translate(Math.round(rand(-1, 1) * this.shake * 14), Math.round(rand(-1, 1) * this.shake * 10));   // whole pixels: no resampling
    var L = this.level, cx = L.scroll ? Math.round(this.camX) : 0;
    if (L.tiles) {       // side-scrolling: only the background tiles in view
      ctx.fillStyle = '#120a1c'; ctx.fillRect(-20, -20, W + 40, H + 40);
      for (var ti = Math.floor(cx / L.tileW); ti <= Math.floor((cx + W) / L.tileW) && ti < L.tiles; ti++) {
        var tim = Assets.images['bg' + ti];
        if (tim) ctx.drawImage(tim, ti * L.tileW - cx, 0);
      }
    } else {
      var bg = this.bgLayer();
      if (bg) ctx.drawImage(bg, -10, -10);
    }
    ctx.translate(-cx, 0);

    // telegraphs on the ground
    for (var m = 0; m < this.marks.length; m++) {
      var k = this.marks[m], p = 1 - k.life / k.max;
      ctx.fillStyle = 'rgba(' + k.color + ',' + (0.15 + 0.25 * p) + ')';
      ctx.strokeStyle = 'rgba(' + k.color + ',0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(k.x, k.y, k.rx, k.ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(k.x, k.y, k.rx * p, k.ry * p, 0, 0, Math.PI * 2); ctx.fill();
      if (k.sbolt && k.life < 0.4) {      // the bolt falling from the Sorcerer's height
        ctx.save(); ctx.translate(k.x, k.y - 30 - k.life / 0.4 * 640); ctx.rotate(Math.PI / 2);
        Assets.draw(ctx, 'sorcerer', 'shot', 0, 40, 0, false, 0.65); ctx.restore();
      }
    }
    // potions on the ground
    var pot = Assets.images.potion, mpot = Assets.images.mpotion;
    for (var q = 0; q < this.drops.length; q++) {
      var dr = this.drops[q], bob = Math.sin(dr.t * 5) * 5;
      if (dr.kind === 'gold') {       // a gold coin
        var hop = dr.t < 0.5 ? Math.sin(dr.t / 0.5 * Math.PI) * 40 : 6, cw = 9 * Math.abs(Math.cos(dr.t * 8)) + 2;
        ctx.fillStyle = '#b07a10'; ctx.beginPath(); ctx.ellipse(dr.x, dr.y - 10 - hop, cw + 1.5, 11.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(dr.x, dr.y - 10 - hop, cw, 10, 0, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      if (dr.kind === 'gear') {       // a gem-shaped loot marker with a beam of light in its rarity colour
        if (dr.t > 36 && Math.floor(dr.t * 8) % 2) continue;
        var RC = Loot.RAR[dr.item.r].color, gy2 = dr.y - 34 + bob;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.25 + 0.1 * Math.sin(dr.t * 4); ctx.fillStyle = RC; ctx.fillRect(dr.x - 7, dr.y - (dr.item.r >= 2 ? 190 : 110), 14, dr.item.r >= 2 ? 190 : 110);
        ctx.restore();
        this.shadow(ctx, dr.x, dr.y, 16);
        ctx.fillStyle = RC; ctx.strokeStyle = '#2a1a08'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(dr.x, gy2 - 18); ctx.lineTo(dr.x + 14, gy2); ctx.lineTo(dr.x, gy2 + 18); ctx.lineTo(dr.x - 14, gy2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.moveTo(dr.x, gy2 - 12); ctx.lineTo(dr.x + 6, gy2 - 2); ctx.lineTo(dr.x - 4, gy2 - 2); ctx.fill();
        continue;
      }
      if (dr.t > 11 && Math.floor(dr.t * 8) % 2) continue;
      this.shadow(ctx, dr.x, dr.y, 18);
      var pim = dr.kind === 'mpot' ? mpot : pot;
      if (pim) ctx.drawImage(pim, dr.x - 20, dr.y - 52 + bob, 40, 50);
    }

    // depth-sorted actors
    var list = this.heroes.concat(this.enemies);
    list.sort(function (a, b) { return a.y - b.y; });
    for (var gi = 0; gi < this.ghosts.length; gi++) {   // dash afterimages
      var gh = this.ghosts[gi];
      Assets.draw(ctx, gh.sheet || 'hero', 'run', 2, gh.x, gh.y - (gh.z || 0), gh.face < 0, this.depthScale(gh.y), gh.life * 2);
    }
    for (var i = 0; i < list.length; i++) {
      if (list[i].inp) this.drawHero(ctx, list[i]); else this.drawEnemy(ctx, list[i]);
    }
    // shots
    for (var s = 0; s < this.shots.length; s++) {
      var sh = this.shots[s], zo = sh.z0 || 0;
      if (zo) { ctx.save(); ctx.translate(0, -zo); }
      if (sh.delay > 0) { if (zo) ctx.restore(); continue; }
      var fade = Math.min(1, sh.life * 3);
      if (sh.kind === 'crescent') Assets.draw(ctx, 'fx', 'crescent', 0, sh.x, sh.y - 20, sh.vx < 0, sh.scale, fade);
      else if (sh.kind === 'orb') Assets.draw(ctx, 'lyra_fx', 'orb', 0, sh.x, sh.y - 62, false, sh.scale, fade);
      else if (sh.kind === 'arc') Assets.draw(ctx, 'lyra_fx', 'crescent', 0, sh.x, sh.y - 10, sh.vx < 0, sh.scale, fade);
      else if (sh.kind === 'vortex' && sh.ice) {
        ctx.save(); ctx.translate(sh.x, sh.y - 30); ctx.scale(1, 0.55); ctx.rotate(-this.time * 8);
        Assets.draw(ctx, 'fx', 'swirl', 0, 0, 60, false, 1.5, Math.min(1, sh.life * 2)); ctx.restore();
        if (Math.random() < 0.3) this.fx.push({ sheet: 'fx', anim: 'star', x: sh.x + rand(-120, 120), y: sh.y - rand(0, 90), life: 0.3, max: 0.3, scale: 0.25 });
      }
      else if (sh.kind === 'vortex') {
        ctx.save(); ctx.translate(sh.x, sh.y - 30); ctx.scale(1, 0.55); ctx.rotate(-this.time * 9);
        Assets.draw(ctx, 'lyra_fx', 'vortex', 0, 0, 60, false, 1.4, Math.min(1, sh.life * 2)); ctx.restore();
      }
      else if (sh.kind === 'sigil') {
        var sp2 = Math.min(1, (sh.max - sh.life) * 4, sh.life * 2);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * sp2;
        ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 200, 70, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 150 + 20 * Math.sin(this.time * 4), 52, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,214,96,0.18)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 200, 70, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      else if (sh.kind === 'familiar') {
        var fy = sh.y - 70 + Math.sin(this.time * 6) * 8, fa = Math.min(1, sh.life * 2);
        ctx.save(); ctx.globalAlpha = 0.85 * fa;
        ctx.fillStyle = '#2a1238'; ctx.beginPath(); ctx.ellipse(sh.x, fy, 26, 30, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(sh.x - 24, fy + 10); ctx.lineTo(sh.x - sh.face * 40, fy + 44); ctx.lineTo(sh.x + 20, fy + 14); ctx.fill();
        ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(sh.x + sh.face * 6 - 8, fy - 4, 4, 0, 7); ctx.arc(sh.x + sh.face * 6 + 8, fy - 4, 4, 0, 7); ctx.fill();
        ctx.restore();
      }
      else if (sh.kind === 'gust') Assets.draw(ctx, 'wind', 'gust', 0, sh.x, sh.y - 20, sh.vx > 0, 0.8, fade);
      else if (sh.kind === 'mob') {
        var nf = Assets.frames(sh.sheet, 'shot');
        Assets.draw(ctx, sh.sheet, 'shot', Math.floor(this.time * 10) % nf, sh.x, sh.y - 28 - sh.lift, sh.vx < 0, sh.scale, fade);
      }
      else if (sh.kind === 'charged') Assets.draw(ctx, 'aelric_fx', 'charged', 0, sh.x, sh.y - 48, sh.vx < 0, sh.scale, fade);
      else if (sh.kind === 'cleave') {     // Shadow Cleave: a shadow crescent and a fainter one behind it
        Assets.draw(ctx, 'darius_fx', 'crescent', 0, sh.x, sh.y + 20, sh.vx < 0, 1.3, fade);
        Assets.draw(ctx, 'darius_fx', 'crescent2', 0, sh.x - Math.sign(sh.vx) * 40, sh.y + 14, sh.vx < 0, 1.0, fade * 0.7);
      }
      else if (sh.kind === 'rage') Assets.draw(ctx, 'darius_fx', 'arc', 0, sh.x, sh.y + 30, sh.vx < 0, 1.25, fade);
      else if (sh.kind === 'pulse' || sh.kind === 'quake') { /* drawn by their effects */ }
      else if (sh.kind === 'gale') {
        Assets.draw(ctx, 'aelric_fx', 'crescent', 0, sh.x, sh.y - 10, sh.vx < 0, sh.scale, fade);
        Assets.draw(ctx, 'aelric_fx', 'charged', 0, sh.x + Math.sign(sh.vx) * 20, sh.y - 48, sh.vx < 0, 0.8, fade);
      }
      else if (sh.kind === 'rain') {
        var p0 = 1 - sh.life / sh.max;
        ctx.save(); ctx.translate(sh.x, sh.y); ctx.scale(1, 0.36); ctx.rotate(this.time * 1.5);
        Assets.draw(ctx, 'aelric_fx', 'target', 0, 0, 75, false, 1.25, Math.min(1, sh.life * 3, p0 * 8)); ctx.restore();
        if (sh.life > 0.2 && p0 > 0.15) {        // falling arrows
          ctx.strokeStyle = '#e9f7c8'; ctx.lineWidth = 3;
          for (var ar = 0; ar < 7; ar++) {
            var ax = sh.x + Math.sin(ar * 7.3 + sh.max) * sh.R * 0.85, k2 = ((this.time * 2.6 + ar * 0.37) % 1), ay = sh.y - 380 + k2 * 380 + Math.cos(ar * 3.1) * 30;
            ctx.beginPath(); ctx.moveTo(ax - 8, ay - 46); ctx.lineTo(ax, ay); ctx.stroke();
            ctx.fillStyle = '#b7e36a'; ctx.beginPath(); ctx.moveTo(ax + 1, ay + 6); ctx.lineTo(ax - 5, ay - 6); ctx.lineTo(ax + 5, ay - 4); ctx.fill();
          }
        }
      }
      else if (sh.kind === 'harrow') {    // Aelric's arrow: shaft, steel head, green fletching
        var dir = Math.sign(sh.vx), ay2 = sh.y - 52;
        ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sh.x - dir * 46, ay2); ctx.lineTo(sh.x, ay2); ctx.stroke();
        ctx.fillStyle = '#dfe6ea'; ctx.beginPath(); ctx.moveTo(sh.x + dir * 14, ay2); ctx.lineTo(sh.x - dir * 2, ay2 - 7); ctx.lineTo(sh.x - dir * 2, ay2 + 7); ctx.fill();
        ctx.fillStyle = '#7dc142'; ctx.beginPath(); ctx.moveTo(sh.x - dir * 34, ay2); ctx.lineTo(sh.x - dir * 50, ay2 - 8); ctx.lineTo(sh.x - dir * 44, ay2); ctx.lineTo(sh.x - dir * 50, ay2 + 8); ctx.fill();
      }
      else if (sh.kind === 'sbolt') Assets.draw(ctx, 'sorcerer', 'shot', 0, sh.x, sh.y - 60, sh.vx < 0, 0.62, fade);
      else if (sh.kind === 'svortex') {
        ctx.save(); ctx.translate(sh.x, sh.y - 8); ctx.scale(1, 0.42); ctx.rotate(this.time * 5);
        Assets.draw(ctx, 'sorcerer', 'vortex', 0, 0, 116, false, 1.05, Math.min(1, sh.life * 2, (sh.max - sh.life) * 4)); ctx.restore();
      }
      else if (sh.kind === 'shard') Assets.draw(ctx, 'frostgolem', 'shard', 0, sh.x, sh.y - 40, sh.vx < 0, 0.8, fade);
      else { // arrow
        ctx.strokeStyle = '#f3e6c8'; ctx.lineWidth = 4; ctx.beginPath();
        ctx.moveTo(sh.x - Math.sign(sh.vx) * 30, sh.y - 55); ctx.lineTo(sh.x, sh.y - 55); ctx.stroke();
        ctx.fillStyle = '#9aa'; ctx.beginPath(); ctx.arc(sh.x, sh.y - 55, 5, 0, 7); ctx.fill();
      }
      if (zo) ctx.restore();
    }
    // effects
    for (var f = 0; f < this.fx.length; f++) {
      var x = this.fx[f], fi = x.frames ? Math.min(x.frames - 1, Math.floor((1 - x.life / x.max) * x.frames)) : 0;
      Assets.draw(ctx, x.sheet, x.anim, fi, x.x, x.y, x.flip, x.scale, x.frames ? Math.min(1, x.life / x.max * 4) : Math.min(1, x.life / x.max * 1.5));
    }
    this.drawSparks(ctx);
    // floating text
    ctx.textAlign = 'center';
    for (var t = 0; t < this.texts.length; t++) {
      var tx = this.texts[t];
      ctx.globalAlpha = Math.min(1, tx.life / tx.max * 2);
      // damage numbers pop: they start big and settle within a tenth of a second
      var tsz = tx.pop ? Math.round(tx.size * (1 + 0.7 * Math.max(0, 1 - (tx.max - tx.life) / 0.1))) : tx.size;
      if (tsz !== tx.size) {          // still popping (a tenth of a second): drawn live
        ctx.font = 'bold ' + tsz + 'px Georgia, serif';
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,15,5,0.9)';
        ctx.strokeText(tx.s, tx.x, tx.y); ctx.fillStyle = tx.color; ctx.fillText(tx.s, tx.x, tx.y);
      } else {
        var ti = tx.img || (tx.img = this.textSprite(tx.s, tx.color, tx.size));
        ctx.drawImage(ti, Math.round(tx.x - ti.width / 2), Math.round(tx.y - ti.base));
      }
    }
    ctx.globalAlpha = 1;
    if (this.level.town) Town.draw(ctx);
    ctx.restore();
    if (L.scroll) this.drawScrollHud(ctx);
    this.drawHud(ctx);
  },

  // the background, scaled once to its drawn size (a little larger than the screen, for the screen shake), so each frame
  // is a plain copy instead of resampling the whole picture (much faster on phones; the picture is the same)
  bgLayer: function () {
    var bg = Assets.images.bg;
    if (!bg || !bg.complete || !bg.naturalWidth) return null;
    if (this._bgSrc !== bg) {
      var c = this._bgCanvas || (this._bgCanvas = document.createElement('canvas'));
      c.width = W + 20; c.height = H + 20;
      var x = c.getContext('2d', { alpha: false });
      if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
      x.drawImage(bg, 0, 0, W + 20, H + 20);
      this._bgSrc = bg;
    }
    return this._bgCanvas;
  },
  // a finished damage number / message as a ready image (drawing text is slow on phones); cached by text, colour and size
  textSprite: function (s, color, size) {
    var key = s + '|' + color + '|' + size, T = this._textCache || (this._textCache = { n: 0, map: {} });
    if (T.map[key]) return T.map[key];
    if (T.n > 160) { T.map = {}; T.n = 0; }
    var c = document.createElement('canvas'), x = c.getContext('2d'), font = 'bold ' + size + 'px Georgia, serif';
    x.font = font;
    var w = Math.ceil(x.measureText(s).width) + 12, h = Math.ceil(size * 1.45) + 8;
    c.width = w; c.height = h;
    x.font = font; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = 'rgba(30,15,5,0.9)'; x.lineJoin = 'miter';
    c.base = Math.ceil(size * 1.05) + 4;
    x.strokeText(s, w / 2, c.base); x.fillStyle = color; x.fillText(s, w / 2, c.base);
    T.map[key] = c; T.n++;
    return c;
  },

  shadow: function (ctx, x, y, w) {
    ctx.fillStyle = 'rgba(40,30,10,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  },

  drawHero: function (ctx, h) {
    var s = this.depthScale(h.y), anim = 'idle', idx = 0, C = CLASSES[h.cls], L = C.look, sheet = C.sheet;
    if (this.heroes.length > 1 && h.state !== 'dead') {       // player marker: gold P1, blue P2, green companions
      ctx.strokeStyle = h.ai ? 'rgba(140,220,120,0.75)' : h.slot === 0 ? 'rgba(255,210,80,0.9)' : 'rgba(120,200,255,0.9)';
      ctx.beginPath(); ctx.ellipse(h.x, h.y + 2, 44 * s, 12 * s, 0, 0, Math.PI * 2); ctx.lineWidth = h.ai ? 2 : 3; ctx.stroke();
    }
    if (h.inv > 0 && h.state !== 'hurt' && h.state !== 'dead' && Math.floor(h.inv * 14) % 2) return;
    if (h.state === 'fall') {       // tumbling into the void
      Assets.draw(ctx, sheet, 'hurt', L.down[0], h.x, h.y + (h.fallY || 0), h.face < 0, s * Math.max(0.4, 1 - h.t * 0.5), Math.max(0, 1 - h.t / 0.9));
      return;
    }
    if (h.state === 'dead' && h.fell) {   // lost to the void: only the countdown shows, at the edge
      if (this.alive().length) {
        ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,15,5,0.9)';
        var ft = C.name + ' back in ' + Math.ceil(Math.max(0, 8 - (h.reviveT || 0))) + 's', fx0 = this.alive()[0];
        ctx.strokeText(ft, fx0.x, fx0.y - 190); ctx.fillStyle = '#9fe8ff'; ctx.fillText(ft, fx0.x, fx0.y - 190);
      }
      return;
    }
    switch (h.state) {
      case 'idle':      // a calm breath: 4 frames a second, there and back
        var IS = L.idle || [0, 1, 2, 3, 4, 3, 2, 1]; anim = 'idle'; idx = IS[Math.floor(h.anim * 4) % IS.length]; break;
      case 'walk':
        anim = h.run ? 'run' : 'walk';
        idx = Math.floor(h.anim * (h.run ? 12 : 10)) % (h.run ? 5 : L.walk); break;
      case 'attack':
        var dur = this.atkDur(h), k = Math.min(0.999, h.t / dur), AS = L.attack[h.combo];
        anim = 'attack';
        if (h.dashAtk) { anim = L.dashAtk.anim; idx = L.dashAtk.seq[Math.floor(k * L.dashAtk.seq.length)]; }
        else idx = AS.length > 2 ? AS[Math.floor(k * AS.length)] : AS[k < 0.45 ? 0 : 1];
        break;
      case 'sk1': case 'sk2':
        var SD = C.skills[h.casting];
        if (SD && SD.anim) {      // the skill's own animation, spread over the cast
          var sq = SD.seq; anim = SD.anim;
          idx = sq[Math.min(sq.length - 1, Math.floor(h.t / (h.state === 'sk1' ? 0.35 : 0.65) * sq.length))];
        } else if (h.state === 'sk1') { anim = 'attack'; idx = L.sk1[h.t < 0.12 ? 0 : 1]; }
        else { anim = 'skill'; idx = L.skill.length > 3 ? L.skill[Math.min(L.skill.length - 1, Math.floor(h.t / 0.65 * L.skill.length))] : L.skill[h.t < 0.28 ? 0 : h.t > 0.45 ? 2 : 1]; }
        break;
      case 'hurt':
        anim = 'hurt'; idx = h.down ? L.down[h.t < 0.3 ? 0 : 1] : L.hurt[h.t < 0.15 ? 0 : 1]; break;
      case 'dead': anim = 'death'; idx = L.death[Math.min(L.death.length - 1, Math.floor(h.t * 3))]; break;
      case 'jump': anim = 'jump'; idx = h.vz > 380 ? 0 : h.vz > 0 ? 1 : h.vz > -380 ? 2 : 3; idx = L.jump ? L.jump[idx] : idx + 1; break;
      case 'dash':
        if (L.dash) { anim = L.dash.anim; idx = L.dash.seq[Math.min(L.dash.seq.length - 1, Math.floor(h.t / 0.22 * L.dash.seq.length))]; }
        else { anim = 'run'; idx = 2; }
        break;
    }
    var bb = h.buffs;
    if (bb && (bb.valor > 0 || bb.pact > 0 || bb.fury > 0) && h.state !== 'dead') {     // active buffs: a glowing ring at the feet
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 3;
      var rr = 40 * s + Math.sin(this.time * 6) * 3, rings = [['valor', '#ffd23c'], ['pact', '#c070ff'], ['fury', '#ff4a8a']];
      for (var ri = 0; ri < 3; ri++) if (bb[rings[ri][0]] > 0) {
        ctx.globalAlpha = Math.min(1, bb[rings[ri][0]]) * 0.8; ctx.strokeStyle = rings[ri][1];
        ctx.beginPath(); ctx.ellipse(h.x, h.y, rr + ri * 6, (rr + ri * 6) * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
    if (h.z > 0 && h.airHits > 0 && this.AIR_HITS > 0 && h.state !== 'dead') {   // air time used: gold pips, the ones left dim
      var py0 = h.y - h.z - 155 * s, pw = 22;
      for (var pi = 0; pi < this.AIR_HITS; pi++) {
        var pxp = h.x + (pi - (this.AIR_HITS - 1) / 2) * pw;
        ctx.fillStyle = pi < h.airHits ? '#ffd23c' : 'rgba(255,255,255,0.35)'; ctx.strokeStyle = 'rgba(40,20,5,0.8)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(pxp, py0 - 10); ctx.lineTo(pxp + 8, py0); ctx.lineTo(pxp, py0 + 10); ctx.lineTo(pxp - 8, py0); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    if (h.z > 0) {        // in the air: a dark shadow stays on the ground under the hero
      var sw = 36 * s * Math.max(0.45, 1 - h.z / 320);
      ctx.fillStyle = 'rgba(20,12,30,0.45)'; ctx.beginPath(); ctx.ellipse(h.x, h.y, sw, sw * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (bb && bb.fury > 0 && h.state !== 'dead') {     // Berserker's Fury: the shadow aura burns behind him
      Assets.draw(ctx, 'darius_fx', 'aura', 0, h.x, h.y - (h.z || 0) + 6, h.face < 0, s * (0.62 + Math.sin(this.time * 9) * 0.03), Math.min(1, bb.fury) * 0.45);
    }
    var alpha = h.state === 'dead' && this.heroes.length > 1 ? 0.75 : 1;
    if (bb && bb.vanish > 0) alpha = 0.28 + Math.sin(this.time * 10) * 0.06;     // Vanish: a shadow in the smoke
    Assets.draw(ctx, sheet, anim, idx, h.x, h.y - (h.z || 0), h.face < 0, s, alpha);
    if (h.state === 'dead' && this.heroes.length > 1 && this.alive().length) {   // revive countdown
      var left = Math.max(0, 8 - (h.reviveT || 0));
      ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,15,5,0.9)';
      var tx = 'Back in ' + Math.ceil(left) + 's';
      ctx.strokeText(tx, h.x, h.y - 120); ctx.fillStyle = '#9fe8ff'; ctx.fillText(tx, h.x, h.y - 120);
    }
  },

  // a hit enemy lights up white and jolts back for a moment
  drawEnemy: function (ctx, e) {
    if (e.stunT > 0 && e.state !== 'dead') {      // stunned: stars circle over its head
      var sy = e.y - this.enemyHeight(e) - 14 - (e.lift || 0);
      ctx.fillStyle = '#ffe27a';
      for (var si = 0; si < 3; si++) {
        var sa = this.time * 5 + si * 2.1;
        ctx.beginPath(); ctx.arc(e.x + Math.cos(sa) * 26, sy + Math.sin(sa) * 7, 5, 0, 7); ctx.fill();
      }
    }
    if (!(e.flash > 0) || e.state === 'dead') { this.drawEnemyBody(ctx, e); return; }
    var p = e.flash / 0.16;
    ctx.save(); ctx.translate((e.jolt || 0) * 7 * p + rand(-2, 2) * p, 0);
    Assets.flash = 0.85 * p;
    this.drawEnemyBody(ctx, e);
    Assets.flash = 0;
    ctx.restore();
  },
  drawEnemyBody: function (ctx, e) {
    var d = e.d, s = this.depthScale(e.y) * d.scale, alpha = 1;
    if (e.state === 'dead') alpha = 1 - e.t / (d.boss ? 3.5 : 0.8);
    if (e.state === 'enter') alpha = Math.min(1, e.t * 3 + 0.3);
    if (d.ghost) alpha *= 0.55 + 0.3 * Math.sin(e.anim * 3);
    var y = e.y, flip;

    if (d.ai === 'sorcerer') {
      var sa = 'idle', sf = 0, bob = e.state === 'dead' ? 0 : Math.sin(e.anim * 2.2) * 9, sl = (e.lift || 0) + bob;
      if (e.state === 'dead') { sa = 'defeat'; sl = (e.lift || 0) * Math.max(0, 1 - e.t * 2); alpha = Math.min(1, alpha * 2.5); }
      else if (e.state === 'float' || e.state === 'vanish' || e.state === 'appear') { if ((e.mv || 0) > 30 || e.state !== 'float') { sa = 'move'; sf = Math.floor(e.anim * 6) % 3; } }
      else if (e.state === 'bolt') sa = 'bolt';
      else if (e.state === 'rain' || e.state === 'void') sa = 'void';
      else if (e.state === 'energy') sa = 'energy';
      else if (e.state === 'summon') sa = 'summon';
      else if (e.state === 'dizzy') sa = 'hurt';
      else if (e.state === 'channel') sa = 'summon';
      alpha *= e.alpha === undefined ? 1 : e.alpha;
      ctx.globalAlpha = Math.max(0, alpha) * 0.8;
      this.shadow(ctx, e.x, e.y, d.r * Math.max(0.35, 1 - sl / 450));
      ctx.globalAlpha = 1;
      if (e.state === 'void' && e.t < 2.0) Assets.draw(ctx, 'sorcerer', 'voidfx', 0, e.x, e.y - sl - 40, false, 0.2 + e.t * 0.35, alpha * Math.min(1, e.t * 2) * 0.8);
      Assets.draw(ctx, 'sorcerer', sa, sf, e.x, e.y - sl, e.face !== d.face, s, alpha);
      if (e.state !== 'dead' && sl >= 150 && e.alpha > 0.5) {     // high above: out of reach
        ctx.font = 'italic 18px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(216,184,255,0.85)';
        ctx.fillText('out of reach', e.x, e.y - sl + 26);
      }
    } else if (d.slime) {
      var anim = 'walk', idx = Math.floor(e.anim * 8) % 4;
      if (e.state === 'dead') { anim = 'defeat'; idx = Math.min(2, Math.floor(e.t * 5)); alpha = Math.min(1, alpha * 2); }
      else if (e.state === 'hurt') { anim = 'hurt'; idx = e.t < 0.15 ? 0 : 1; }
      else if (e.state === 'windup') { anim = 'jump'; idx = 0; }
      else if (e.state === 'attack') { anim = 'jump'; idx = 2; y -= 25; }
      else if (e.state === 'chase') { anim = 'jump'; idx = Math.floor(e.anim * 7) % 5; }
      flip = e.face < 0;  // slime art faces right-ish
      Assets.draw(ctx, d.sheet, anim, idx, e.x, y, flip, s, alpha);
    } else if (d.full) {
      // fully animated monsters: every row of their sheet is used
      var A = d.sheet, an2 = 'idle', f2 = Math.floor(e.anim * 8), lift = d.lift ? d.lift + Math.sin(e.anim * 4) * 6 : 0;
      if (e.state === 'dead') {
        an2 = 'defeat'; var nd = Assets.frames(A, 'defeat');
        f2 = Math.min(nd - 1, Math.floor(e.t / 0.8 * nd * 1.15)); alpha = Math.min(1, alpha * 3); lift *= Math.max(0, 1 - e.t * 3);
      } else if (e.state === 'hurt') { an2 = 'hurt'; f2 = Math.floor(e.t / 0.3 * Assets.frames(A, 'hurt')); }
      else if (e.state === 'windup') { an2 = 'attack'; f2 = 0; }
      else if (e.state === 'attack') {
        var na = Assets.frames(A, 'attack'), dur2 = d.ai === 'beam' ? 0.6 : 0.45;
        an2 = 'attack'; f2 = Math.min(na - 1, 1 + Math.floor(e.t / dur2 * (na - 1)));
      } else if ((e.mv || 0) > 25 || e.state === 'enter') {
        an2 = (e.far || e.state === 'enter') && d.spd >= 80 ? 'run' : 'walk'; f2 = Math.floor(e.anim * (an2 === 'run' ? 11 : 8));
      }
      f2 = f2 % Assets.frames(A, an2);
      this.shadow(ctx, e.x, e.y, d.r * this.depthScale(e.y) * (lift ? 0.7 : 0.9));
      Assets.draw(ctx, A, an2, f2, e.x, y - lift, e.face !== d.face, s, alpha);
      if (d.ai === 'beam' && e.state === 'attack' && e.t < 0.45) {   // the beam itself
        var bsz = Assets.size(A, 'beam');
        Assets.draw(ctx, A, 'beam', 0, e.x + e.face * (bsz.w * 0.5 - 30) * s, y - lift + 6 * s, e.face !== d.face, s * 1.15, Math.min(1, (0.45 - e.t) * 6));
      }
    } else if (d.anims) {
      // animated monsters (Frostfall): idle / walk / attack / hurt / defeat frames
      var an = 'walk', fi = Math.floor(e.anim * 8);
      if (e.state === 'dead') { an = 'defeat'; fi = Math.min(Assets.frames(d.sheet, 'defeat') - 1, Math.floor(e.t / (d.boss ? 2.0 : 0.8) * Assets.frames(d.sheet, 'defeat'))); alpha = Math.min(1, alpha * 2.5); }
      else if (e.state === 'hurt' || (d.boss && e.flash > 0 && e.state === 'chase')) { an = 'hurt'; fi = 0; }
      else if (e.state === 'windup' || e.state === 'spikes' || e.state === 'shards') { an = d.sheet === 'wind' ? 'spin' : 'idle'; fi = Math.floor(e.anim * 12); }
      else if (e.state === 'attack' || e.state === 'punch') { an = 'attack'; fi = e.state === 'punch' ? (e.t < 0.6 ? 0 : 1) : Math.floor(e.t * 10); }
      else if (e.state === 'enter' || e.state === 'chase') { an = d.sheet === 'wind' ? 'idle' : 'walk'; fi = Math.floor(e.anim * (d.sheet === 'wind' ? 12 : 7)); }
      fi = fi % Assets.frames(d.sheet, an);
      if (d.sheet !== 'wind') this.shadow(ctx, e.x, e.y, d.r * this.depthScale(e.y) * 0.9);
      Assets.draw(ctx, d.sheet, an, fi, e.x, y, e.face !== d.face, s, alpha);
    } else if (d.dragon) {
      var a = 'idle', i = Math.floor(e.anim * 5) % 3;
      if (e.state === 'dead') { a = 'defeat'; i = Math.min(2, Math.floor(e.t * 2.5)); alpha = Math.min(1, alpha * 2.5); }
      else if (e.state === 'chase') { a = 'walk'; i = Math.floor(e.anim * 7) % 4; }
      else if (e.state === 'claw') { a = 'claw'; i = Math.min(4, Math.floor(e.t / 0.2)); }
      else if (e.state === 'fire') { if (e.t < 0.9) { a = 'roar'; i = Math.min(4, Math.floor(e.t / 0.18)); } else { a = 'fire'; i = Math.min(3, 2 + Math.floor((e.t - 0.9) / 0.15)); } }
      else if (e.state === 'meteor') { a = 'meteor'; i = Math.min(2, Math.floor(e.t / 0.35)); }
      if (e.flash > 0 && e.state === 'chase') { a = 'hurt'; i = 1; }
      Assets.draw(ctx, 'dragon', a, i, e.x, y, e.face < 0, s, alpha);
    } else {
      // static monster art, brought to life with bob / squash / lunge
      var sx = 1, sy = 1, lift = 0;
      if (d.ai === 'fly') lift = 45 + Math.sin(e.anim * 4) * 10;
      else if (e.state === 'chase') sy = 1 + Math.sin(e.anim * 12) * 0.04;
      if (e.state === 'windup') { sx = 1.08; sy = 0.92; }
      if (e.state === 'attack') { sx = 0.94; sy = 1.06; }
      if (d.ai === 'king') { lift = e.hover || 0; if (e.state === 'chase') { var w = Math.sin(e.anim * 5) * 0.06; sx = 1 + w; sy = 1 - w; } }
      if (e.state === 'dead') { sy = Math.max(0.1, 1 - e.t * 1.2); sx = 1 + e.t * 0.5; }
      this.shadow(ctx, e.x, e.y, d.r * this.depthScale(e.y) * (d.ai === 'king' ? 1.1 : 0.9) * (lift > 60 ? 0.7 : 1));
      flip = e.face !== d.face;
      ctx.save();
      ctx.translate(e.x, y - lift);
      ctx.scale(sx, sy);
      Assets.draw(ctx, d.sheet, d.img, 0, 0, 0, flip, s, alpha);
      ctx.restore();
    }
    // wind-up warning and small HP bar for regular monsters
    if (e.state === 'windup') {
      ctx.fillStyle = '#ffdf40'; ctx.font = 'bold 30px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - this.enemyHeight(e) - 14);
    }
    if (!d.boss && e.state !== 'dead' && e.hp < e.maxhp) {
      var bw = 60, bx = e.x - bw / 2, by = e.y + 8;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = '#e0413c'; ctx.fillRect(bx, by, bw * e.hp / e.maxhp, 5);
    }
  },

  circleImg: function (ctx, img, x, y, r) {
    if (!img) return;
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    var k = r * 2.24 / Math.min(img.width, img.height), w = img.width * k, h = img.height * k;   // cover, keep the icon's shape
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h); ctx.restore();
  },

  bar: function (ctx, x, y, w, h, frac, color, label, text) {
    ctx.fillStyle = 'rgba(40,25,10,0.85)'; this.round(ctx, x, y, w, h, h / 2); ctx.fill();
    if (frac > 0) { ctx.fillStyle = color; this.round(ctx, x + 3, y + 3, (w - 6) * clamp(frac, 0, 1), h - 6, (h - 6) / 2); ctx.fill(); }
    ctx.font = 'bold ' + Math.round(h * 0.62) + 'px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText(text, x + w / 2, y + h * 0.72);
    if (label) { ctx.textAlign = 'right'; ctx.fillStyle = '#fff3d6'; ctx.fillText(label, x - 8, y + h * 0.72); }
  },
  round: function (ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  },

  // The HUD changes far less often than the picture, so it is drawn into two layers (the top band with the hero panels
  // and the area name, the bottom band with the skill buttons and the boss bar) only when something on it changes;
  // each frame then copies the two layers. The level banner is drawn live.
  HUD_TOP: 270, HUD_BOT: 130,
  hudLayer: function (name, h) {
    var c = this[name];
    if (!c) { c = this[name] = document.createElement('canvas'); c.width = W; c.height = h; }
    return c;
  },
  hudKeys: function () {
    var tick = Math.floor(this.time * 2);       // twice a second anyway (pictures that finished loading, small changes)
    var top = [tick, this.heroes.length, this.level.name, this.hudWaveText(), Net.isConnected() ? Net.count() : -1, TouchPad.on ? 1 : 0];
    for (var i = 0; i < this.heroes.length; i++) {
      var h = this.heroes[i];
      top.push(h.cls, h.lvl, h.ai ? 1 : 0, h.slot, Math.ceil(h.hp), h.maxhp, Math.floor(h.mp), h.maxmp, Math.round(300 * h.exp / h.next),
        h.state === 'hurt' || h.state === 'dead' ? 1 : h.hp < h.maxhp * 0.3 ? 2 : 0);
    }
    var bot = [tick, Dialog.active ? 1 : 0, TouchPad.on ? 1 : 0, this.players().length], h0 = this.heroes[0];
    if (h0) {
      var SK = heroSkills(h0);
      bot.push(SK.sk1.id, SK.sk2.id, Math.ceil(h0.cd1 / SK.sk1.cd * 60), Math.ceil(h0.cd2 / SK.sk2.cd * 60), h0.mp < SK.sk1.mp ? 1 : 0, h0.mp < SK.sk2.mp ? 1 : 0,
        h0.potions, h0.mpots, Math.ceil(h0.potCd * 60));
    }
    var b = this.boss;
    if (b && b.state !== 'dead' && b.state !== 'enter') bot.push(b.d.name, Math.ceil(Math.max(0, b.hp)), b.maxhp, b.maxmp ? Math.round(b.mp / b.maxmp * 500) : 0, b.state === 'channel' ? 1 : 0);
    return [top.join(','), bot.join(',')];
  },
  hudWaveText: function () {
    return this.level.town ? Town.objective() : this.level.scroll ? this.scrollText() : this.wave >= 0 ? 'Wave ' + Math.min(this.wave + 1, this.level.waves.length) + ' / ' + this.level.waves.length : '';
  },
  drawHud: function (ctx) {
    var k = this.hudKeys(), top = this.hudLayer('_hudTop', this.HUD_TOP), bot = this.hudLayer('_hudBot', this.HUD_BOT);
    if (k[0] !== this._hudK0) {
      this._hudK0 = k[0];
      var tc = top.getContext('2d'); tc.clearRect(0, 0, W, this.HUD_TOP);
      this.drawHudParts(tc, true, false);
    }
    if (k[1] !== this._hudK1) {
      this._hudK1 = k[1];
      var bc = bot.getContext('2d'); bc.clearRect(0, 0, W, this.HUD_BOT);
      bc.save(); bc.translate(0, this.HUD_BOT - H); this.drawHudParts(bc, false, true); bc.restore();
    }
    ctx.drawImage(top, 0, 0); ctx.drawImage(bot, 0, H - this.HUD_BOT);
    // banner
    if (this.banner) {
      var bn = this.banner, a = Math.min(1, bn.t * 2, (2.2 - bn.t) * 4);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(50,30,10,0.75)'; ctx.fillRect(0, H / 2 - 70, W, 120);
      ctx.fillStyle = '#c9a66b'; ctx.fillRect(0, H / 2 - 72, W, 3); ctx.fillRect(0, H / 2 + 49, W, 3);
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 54px Georgia, serif';
      ctx.fillText(bn.title, W / 2, H / 2 + 5);
      ctx.font = 'italic 24px Georgia, serif'; ctx.fillStyle = '#e8d3a8'; ctx.fillText(bn.sub, W / 2, H / 2 + 38);
      ctx.globalAlpha = 1;
    }
  },
  drawHudParts: function (ctx, upper, lower) {
    var n = this.heroes.length, two = n > 1, self = this, humans = this.players().length;
    if (upper) {
    var sc = [1, 1, 0.85, 0.66, 0.52][Math.min(4, n)], step = [0, 0, 410, 318, 252][Math.min(4, n)];
    this.heroes.forEach(function (hh, i) {
      ctx.save();
      if (two) { ctx.translate(i * step, 0); ctx.scale(sc, sc); }
      self.heroPanel(ctx, hh, two);
      ctx.restore();
    });
    // area + wave (top right)
    ctx.textAlign = 'right'; ctx.font = 'bold 26px Georgia, serif'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,15,5,0.85)';
    var waveTxt = this.hudWaveText();
    // with three or more panels the area text moves below them when it would run into the last one
    var tw = ctx.measureText(this.level.name).width; ctx.font = '20px Georgia, serif'; tw = Math.max(tw, ctx.measureText(waveTxt).width);
    var panelEnd = two ? (n - 1) * step + 475 * sc : 475, ty = panelEnd + 16 > W - 30 - tw ? Math.round(140 * sc) : 0;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.strokeText(this.level.name, W - 30, 50 + ty); ctx.fillStyle = '#fff3d6'; ctx.fillText(this.level.name, W - 30, 50 + ty);
    ctx.font = '20px Georgia, serif'; ctx.strokeText(waveTxt, W - 30, 78 + ty); ctx.fillText(waveTxt, W - 30, 78 + ty);
    // phone link indicator
    var on = Net.isConnected();
    ctx.font = '16px Georgia, serif';
    var pt = on ? '● ' + Net.count() + ' phone' + (Net.count() > 1 ? 's' : '') + ' connected' + (Net.count() < 2 ? ' – a 2nd player can join' : '') : '● No phone – press Menu for the QR code';
    if (!(TouchPad.on && !on)) { ctx.strokeText(pt, W - 30, 104 + ty); ctx.fillStyle = on ? '#7dff9a' : '#ffb36b'; ctx.fillText(pt, W - 30, 104 + ty); }
    }
    if (!lower) return;
    var h = this.heroes[0];

    // skills + potions (bottom right), like the phone layout
    if (!Dialog.active && !TouchPad.on && humans < 2) {   // hidden under the conversation box, when touch buttons show the same, and with 2 players
      var SK = heroSkills(h);
      this.skillIcon(ctx, Assets.images[SK.sk1.icon], W - 230, H - 62, h.cd1 / SK.sk1.cd, h.mp < SK.sk1.mp, SK.sk1.mp);
      this.skillIcon(ctx, Assets.images[SK.sk2.icon], W - 140, H - 62, h.cd2 / SK.sk2.cd, h.mp < SK.sk2.mp, SK.sk2.mp);
      this.skillIcon(ctx, Assets.images.ctl_pot, W - 320, H - 62, h.potCd, h.potions === 0, null);
      ctx.font = 'bold 22px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
      ctx.strokeText('x' + h.potions, W - 296, H - 30); ctx.fillText('x' + h.potions, W - 296, H - 30);
      this.skillIcon(ctx, Assets.images.ctl_mpot, W - 410, H - 62, h.potCd, !h.mpots, null);
      ctx.strokeText('x' + (h.mpots || 0), W - 386, H - 30); ctx.fillText('x' + (h.mpots || 0), W - 386, H - 30);
    }

    // boss bar
    var b = this.boss;
    if (b && b.state !== 'dead' && b.state !== 'enter') {
      // at the bottom of the screen: a red HP line and (if the boss uses MP) a blue MP line
      var hasMp = !!b.maxmp, bw = 500, bx = (W - bw) / 2 - 20, by = hasMp ? H - 48 : H - 36, hpF = Math.max(0, b.hp / b.maxhp);
      ctx.fillStyle = 'rgba(20,10,8,0.82)'; this.round(ctx, bx - 42, by - 8, bw + 50, hasMp ? 44 : 32, 10); ctx.fill();
      ctx.fillStyle = '#5a1414'; ctx.fillRect(bx, by, bw, 16);
      ctx.fillStyle = '#e8462f'; ctx.fillRect(bx, by, bw * hpF, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(bx, by, bw * hpF, 4);
      if (hasMp) {
        ctx.fillStyle = '#122a52'; ctx.fillRect(bx, by + 22, bw, 9);
        ctx.fillStyle = b.state === 'channel' ? '#8fd4ff' : '#3d8cf0'; ctx.fillRect(bx, by + 22, bw * Math.max(0, b.mp / b.maxmp), 9);
      }
      ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd9cf';
      ctx.fillText('HP', bx - 34, by + 13); if (hasMp) { ctx.fillStyle = '#bcd8ff'; ctx.fillText('MP', bx - 34, by + 31); }
      ctx.textAlign = 'right'; ctx.fillStyle = '#fff3d6'; ctx.fillText(Math.ceil(Math.max(0, b.hp)) + ' / ' + b.maxhp, bx + bw - 4, by + 13);
      ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff3d6'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
      ctx.strokeText(b.d.name, bx + bw / 2, by - 14); ctx.fillText(b.d.name, bx + bw / 2, by - 14);
    }
  },

  // side-scrolling extras (screen space): the GO arrow, the heroes' name cards, the darkness before the boss
  scrollText: function () {
    var L = this.level;
    if (this.phase === 'fight') return 'Wave ' + Math.max(1, this.wave + 1) + ' / ' + L.waves.length + '  ·  Cavern ' + (this.seg + 1) + ' / ' + L.segs.length;
    if (this.phase === 'walk') return this.seg < L.segs.length ? 'Press on →' : 'Jump across the floating stones →';
    return 'The Godless Arena';
  },
  drawScrollHud: function (ctx) {
    var cx = this.camX, sc = this.scene, t = this.time;
    if (this.phase === 'walk' && !this.cut) {
      var a = 0.55 + 0.45 * Math.sin(t * 6), x = W - 120, y = H / 2 - 40;
      ctx.globalAlpha = a; ctx.fillStyle = '#ffe9b8'; ctx.strokeStyle = 'rgba(40,20,5,0.9)'; ctx.lineWidth = 5;
      ctx.font = 'bold 46px Georgia, serif'; ctx.textAlign = 'center';
      ctx.strokeText('GO', x, y); ctx.fillText('GO', x, y);
      ctx.beginPath(); ctx.moveTo(x - 40, y + 18); ctx.lineTo(x + 26, y + 18); ctx.lineTo(x + 26, y + 4); ctx.lineTo(x + 58, y + 34);
      ctx.lineTo(x + 26, y + 64); ctx.lineTo(x + 26, y + 50); ctx.lineTo(x - 40, y + 50); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (!sc) return;
    if (sc.step === 'gather') {       // name cards over each hero as they step up
      for (var i = 0; i < this.heroes.length; i++) {
        var h = this.heroes[i], at = 1.2 + i * 1.1, k = sc.t - at;
        if (k < 0 || k > 2.6) continue;
        var al = Math.min(1, k * 4, (2.6 - k) * 3), C = CLASSES[h.cls], px = h.x - cx, py = h.y - 250 - Math.min(1, k * 4) * 12;
        ctx.globalAlpha = al;
        ctx.font = 'bold 24px Georgia, serif'; var w1 = ctx.measureText(C.name + ' · ' + C.title).width;
        ctx.font = 'italic 19px Georgia, serif'; var w2 = ctx.measureText('“' + this.QUOTES[h.cls] + '”').width, bw = Math.max(w1, w2) + 36;
        px = clamp(px, bw / 2 + 10, W - bw / 2 - 10);
        ctx.fillStyle = 'rgba(50,30,10,0.85)'; this.round(ctx, px - bw / 2, py - 34, bw, 66, 12); ctx.fill();
        ctx.strokeStyle = h.ai ? '#8fd48a' : h.slot === 0 ? '#f3c64a' : '#78c8ff'; ctx.lineWidth = 3; ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 24px Georgia, serif'; ctx.fillText(C.name + ' · ' + C.title, px, py - 7);
        ctx.fillStyle = '#e8d3a8'; ctx.font = 'italic 19px Georgia, serif'; ctx.fillText('“' + this.QUOTES[h.cls] + '”', px, py + 20);
      }
      ctx.globalAlpha = 1;
    }
    if (sc.step === 'talk' || sc.step === 'music') {   // a voice from the dark: two eyes over the far islands
      var ex = this.level.room + 880 - cx, ey = 250, fade = sc.step === 'music' ? Math.max(0, 1 - sc.t / 2.3) : 1;
      if (fade > 0) {
        ctx.globalAlpha = fade;
        var g = ctx.createRadialGradient(ex, ey, 10, ex, ey, 260);
        g.addColorStop(0, 'rgba(10,0,20,0.85)'); g.addColorStop(1, 'rgba(10,0,20,0)');
        ctx.fillStyle = g; ctx.fillRect(ex - 260, ey - 260, 520, 520);
        var glow = 0.7 + 0.3 * Math.sin(t * 3);
        ctx.fillStyle = 'rgba(200,120,255,' + glow + ')';
        ctx.beginPath(); ctx.ellipse(ex - 22, ey, 13, 6, 0.25, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(ex + 22, ey, 13, 6, -0.25, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  },

  heroPanel: function (ctx, h, two) {
    var C = CLASSES[h.cls];
    ctx.fillStyle = 'rgba(60,40,20,0.78)'; this.round(ctx, 70, 22, 400, 112, 18); ctx.fill();
    ctx.strokeStyle = two ? (h.ai ? '#8fd48a' : h.slot === 0 ? '#f3c64a' : '#78c8ff') : '#c9a66b'; ctx.lineWidth = 3; ctx.stroke();
    // portrait (changes with the hero's condition)
    var L = C.look, face = L.face[h.state === 'hurt' || h.state === 'dead' ? 1 : h.hp < h.maxhp * 0.3 ? 2 : 0];
    ctx.save(); ctx.beginPath(); ctx.arc(80, 78, 62, 0, Math.PI * 2); ctx.fillStyle = '#3a2a18'; ctx.fill();
    ctx.clip(); Assets.draw(ctx, C.portraits, 'face', face, 80, L.faceY, false, L.faceS); ctx.restore();
    ctx.beginPath(); ctx.arc(80, 78, 62, 0, Math.PI * 2); ctx.strokeStyle = '#c9a66b'; ctx.lineWidth = 5; ctx.stroke();
    ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff3d6';
    ctx.fillText('Lv. ' + h.lvl, 160, 56);
    ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#e8d3a8'; ctx.fillText(C.name + (two ? (h.ai ? '  · CPU' : '  · P' + (h.slot + 1)) : ''), 260, 54);
    this.bar(ctx, 200, 68, 255, 26, h.hp / h.maxhp, '#e0413c', 'HP', Math.ceil(h.hp) + ' / ' + h.maxhp);
    this.bar(ctx, 200, 100, 255, 22, h.mp / h.maxmp, '#3b82e0', 'MP', Math.floor(h.mp) + ' / ' + h.maxmp);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(150, 128, 300, 5);
    ctx.fillStyle = '#ffcf4a'; ctx.fillRect(150, 128, 300 * h.exp / h.next, 5);
  },

  skillIcon: function (ctx, img, x, y, cdFrac, disabled, cost) {
    this.circleImg(ctx, img, x, y, 38);
    ctx.beginPath(); ctx.arc(x, y, 38, 0, Math.PI * 2); ctx.strokeStyle = '#c9a66b'; ctx.lineWidth = 4; ctx.stroke();
    if (disabled) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.arc(x, y, 38, 0, Math.PI * 2); ctx.fill(); }
    if (cdFrac > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.moveTo(x, y);
      ctx.arc(x, y, 38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, cdFrac)); ctx.closePath(); ctx.fill();
    }
    if (cost) {
      ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#bfe0ff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      ctx.strokeText(cost + ' MP', x, y + 56); ctx.fillText(cost + ' MP', x, y + 56);
    }
  }
};
