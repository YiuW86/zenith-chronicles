# Zenith Chronicles (TV prototype)

A small action-RPG in the spirit of classic mobile action RPGs, built for a **TV browser**,
with a **phone as the gamepad** (scan a QR code — no app needed).

- `index.html` — the game. Open it on the TV (or a laptop).
- `controller.html` — the phone gamepad. The QR code on the TV opens it with the room code filled in.

## Play

1. Open the game on the TV. The title screen shows a QR code and a 5-letter room code.
2. Scan the QR code with your phone (or open `controller.html` and type the code).
3. Hold the phone sideways and tap **Tap to start**: the gamepad goes fullscreen, locks to landscape and keeps the screen awake.
   On iPhone (no fullscreen for web pages) use **Share → Add to Home Screen** and open the pad from the home screen;
   on Android "Add to Home screen"/"Install app" works too. The pad remembers the last room code.
4. Press ⚔ to start and **choose a save** (3 save slots): *Continue* a saved game, or *New game*.
5. For a new game, **choose your hero** with ◀ ▶ (Zen, Lyra, Aelric, Darius or Nyx — on a touch screen tap the arrows or a card).
   The adventure begins in **Zenithia Town**.

### Saving

The game **saves itself in Zenithia Town**: when the party arrives in town, after the menu or the shop is closed there,
and when you quit to the title from town. A small "✔ Saved" appears above your hero. A save holds every hero (level,
EXP, gear, skills, skill points, potions), the heroes resting in town, the story progress, the gold and the bag.
Saves are kept in the browser (or the app) on that device (`localStorage`, `js/loot.js`). A new game on a used slot
asks once more before it replaces the save. In a level nothing is saved: leaving it early or losing returns the party
to the state it had when it set out.

### Two players

Two phones can join the same room: the first phone is player 1, the second is player 2 (on the phone or tablet
app, the person holding it is player 1 and a phone that scans the QR code is player 2). Each player chooses
**Zen, Lyra, Aelric, Darius or Nyx** — two different heroes. Player 2 can also join (or leave) at any time during the game,
also in a saved game: they take back their saved hero.

- Choose on the hero-select screen (◀▶, ⚔ ready), or anytime with the **hero buttons at the top of the phone pad**,
  or in the menu: ◀ ▶ on the hero name plate browses the heroes and ⚔ "Play as …" takes one over. Switching keeps the player's level and EXP.
- Both players get the EXP of every kill. A fallen player gets back up after 8 seconds while the other is still
  standing; the game is over only when both are down. Monsters are tougher with two players.
- Each player's Menu button opens their own character screen.

| Phone | Keyboard | TV remote | Action |
|---|---|---|---|
| Stick | Arrows / WASD | Arrows | Move (and menu navigation) |
| ⚔ Sword | J / Enter | OK | Attack (press up to 3× for a combo) — also in the air and out of a dash; talk, confirm |
| Jump | Space / 1 | Ch+ | Jump – the hero leaps up; press again in the air for a **double jump**. Ground attacks, bites and breath pass under a hero in the air |
| Dash | Shift / I / 2 | Ch- | Dash – quick dodge, the hero can't be hit while dashing (no cooldown). In the air: one **air dash** per jump, straight ahead at the same height |
| ❄ Blue | K | Red | Skill button 1 (at first: Zen **Crescent Slash**, Lyra **Arcane Vortex**, Aelric **Gale Arrow**, Darius **Shadow Cleave**, Nyx **Shadow Slash**) |
| 🔥 Fire | L | Green | Skill button 2 (at first: Zen **Flame Burst**, Lyra **Crystal Storm**, Aelric **Arrow Rain**, Darius **Wrath of the Abyss**, Nyx **Twin Execution**) |
| Potion | H / P | Yellow | Drink a red potion (heals 45% of HP) |
| MP potion | U / O / 3 | Blue | Drink a blue potion (restores 50% of MP) |
| ☰ Menu | Esc / M | Back | Character screen (pause) |

**Dash attacks:** Darius attacks out of a dash with a spinning slash that hits all around him; Nyx with a slash that
cuts through what is ahead.

**Air time:** jump and attack — every hit you land in the air lifts your hero a little and holds them up for a moment,
so you can keep a combo going up there, **up to 4 hits per jump** (gold diamonds over the hero's head show how many
are used). An attack in the air that hits nothing — or a hit past the fourth — drops the hero straight down; landing
resets the count. A swing that hits several monsters counts once; shots and skills count too (a shot that lands while
the hero is still up catches them again).

USB/Bluetooth gamepads also work (A attack, B jump, RB/RT dash, X/Y skills, LB potion, LT MP potion, Start menu). The phone vibrates when your hero is hit and shows HP/MP, potions and skill cooldowns. The skill buttons on the phone, the touch controls and the HUD show the icons of the skills you put on them.

**Your own button layout (phone):** both phone gamepads can be rearranged (`js/padlayout.js`):
- the phone gamepad page (QR code): tap **✎ Layout** at the top;
- the on-screen touch controls (the Android app, or the web game on a phone): pause menu → Options →
  **Edit touch controls**, or hold **☰** for a second.

Then drag the stick and the buttons anywhere, tap one and use − / + to resize it (the touch controls also have − / +
for how see-through they are), **Reset** for the built-in layout, **✔ Done** to save. The layout is saved on that
phone (separately for the gamepad page and the touch controls) and adapts to the screen size. The stick works anywhere
on its side of the screen, so it can be moved to the right and the buttons to the left.

### Companions (computer-controlled heroes)

A party is at most **3 heroes**. The free places go to heroes nobody picked, who fight controlled by the game
(`js/ai.js`): with one player two companions come along, with two players one does; the fourth hero rests in town.
Two players can never pick the same hero. A companion uses the same moves as a player — Zen, Darius and Nyx
close in with combos, Lyra and Aelric keep their distance and shoot — uses its skills on groups and bosses, steps out
of glowing danger areas, jumps ice spikes and incoming shots, dashes away from wind-ups (not every time), drinks a
potion when low on HP (and a blue one when out of MP) and follows player 1 around town and between waves. It levels up with the party.
Its HUD panel has a green frame and "CPU" next to the name.

- Taking over: pick a companion's hero (pad buttons, or ◀ ▶ + ⚔ in the menu) and you swap places — your old hero
  becomes the companion. Pick the resting hero and your old hero rests instead. The other player's hero can't be taken.
  A player who joins gets the companion of the hero they choose (or another free hero if theirs is taken); one who leaves
  turns back into a companion.
- Options → **Companions: On/Off** (remembered on the device). Monsters get a bit more HP for each companion.

## Android app (APK)

**Download:** [`apk/ZenithChronicles.apk`](apk/ZenithChronicles.apk) — once GitHub Pages is on, also at
`https://<user>.github.io/<repo>/apk/ZenithChronicles.apk`. Open it on the device and allow "install unknown apps".

- **Phones / tablets:** the controls are on the screen — a floating stick on the left (it centres where your thumb
  lands), ⚔ attack, jump, dash, the two skills and the red and blue potions on the right, ☰ menu at the top. Tap the screen to
  start / continue. The Android Back button opens and closes the menu. The phone vibrates when your hero is hit.
- **Android TV:** it also appears in the TV launcher; play with the remote or a gamepad, or pair a phone with the QR code.
- The whole game is inside the APK (works offline, apart from phone pairing). It's the same game files shown in a
  fullscreen WebView (`android/`).
- The touch controls also appear in the browser version on any touch screen (or add `?touch=1` to the URL).

Rebuild after changing the game: `tools/build_apk.sh` (uses Ubuntu's packaged Android tools, no Android Studio needed;
the packages are listed at the top of the script). It signs with `android/zenith.keystore` — keep that file, because
Android only installs an update over the app if it's signed with the same key.

**Vibration:** the phone buzzes when your hero lands a hit (stronger on a crit), gets hurt or falls. The app vibrates
through Android itself (the WebView can't), as game vibration: if it stays still, check Settings → Sound & vibration →
Vibration & haptics (media / touch vibration on). The phone gamepad page uses the browser's vibration, which works in
Chrome and other browsers on Android; iPhone browsers don't offer vibration to web pages.

For each release, raise the `?v=` number on the scripts and styles in `index.html` and `controller.html` (it matches the
app version, e.g. `js/game.js?v=0.10`): browsers — TV browsers especially — then load the new files from GitHub Pages
instead of an old cached copy.

## Character screen

The Menu button pauses and opens Zen's character screen: art, name plate with level and EXP,
stats, the six equipment slots and the skills row, with tabs for Equipment, Skills, Stats, Items, Quests and Options
(sound, return to title, and the phone QR code). ▲▼ picks a tab, ▶ or ⚔ browses it, Menu goes back.

All stats do something: SPD sets move speed, ACC is the chance a sword swing lands, EVA the chance to dodge,
fire and ice RES reduce fire and ice damage. Equipment bonuses are included in the stats.

- **Equipment:** browse to a slot and press ⚔: a list of the fitting pieces in the bag opens, each with what it
  changes (green up, red down). ⚔ puts it on; the old piece goes back into the bag.
- **Skills:** every skill of the hero, with its level, cost, cooldown and power. Browse to one and press ⚔ on a chip:
  **Unlock** (skill points), **Button 1 / Button 2** (put it on a skill button; if it was on the other one they swap),
  **Rank up** (1 skill point, up to rank 3).
- **Items:** the gold and the party's bag.

### Loot and the shop

- **Gold:** every monster drops coins; they fly to the nearest hero. The party shares one purse.
- **Gear:** monsters sometimes drop a piece of gear (big ones more often), bosses always drop two, the first one Epic
  or Legendary. A drop glows in its rarity colour: **Common** (white), **Rare** (blue, +1 bonus stat), **Epic**
  (purple, +2) and **Legendary** (orange, +3), each stronger than the one before. Its level follows the area (and the
  party). Six slots: weapon, head, cloak, body, hands, feet; a weapon belongs to one hero (sword, staff, bow,
  greatsword, daggers), the rest fit everybody. The shared bag holds 40 pieces; when it is full, new drops are sold on the spot.
- **The merchant** at the market stall in Zenithia Town buys and sells: Red Potions (40 g) and Blue Potions (45 g) (up to 9 of each per hero), a
  weapon for each hero in the party and three other pieces, new stock every time the party comes back to town.
  ◀ ▶ switches between Buy and Sell, ▲ ▼ chooses, ⚔ buys or sells (on a touch screen: tap a row, tap it again),
  Menu leaves. The merchant pays a quarter of the shop price.

### Skills and skill points

Each level up gives **1 skill point**. Every hero starts with two skills and can unlock more:

| Hero | Starts with | Lv 4 (1 point) | Lv 7 (2 points) | Lv 10 (2 points) |
|---|---|---|---|---|
| Zen | Crescent Slash, Flame Burst | **Frost Vortex**: a storm of ice that drags foes in and hits them again and again | **Rising Valor**: the whole party deals 30% more damage for 10 s | **Shadow Pact**: costs 20% HP; 8 s of +50% damage and more critical hits |
| Lyra | Arcane Vortex, Crystal Storm | **Sun Sigil**: a golden circle that heals every ally inside | **Shadow Familiar**: a shade hunts the nearest foe for 10 s | |
| Aelric | Gale Arrow, Arrow Rain | **Shadow Step**: appears behind the nearest foe with a point-blank shot | **Nature's Ascent**: leaps high and looses a fan of seven glowing arrows | |
| Darius | Shadow Cleave, Wrath of the Abyss | **Earthbreaker**: crystal spikes burst up in a line ahead | **Berserker's Fury**: costs 12% HP; 8 s of faster, harder swings | **Rage Slash**: one enormous crescent that tears through everything ahead |
| Nyx | Shadow Slash, Twin Execution | **Vanish**: 4 s untouchable in the smoke; the next hit is a critical strike for 50% more | **Nightfall**: shadow clones strike every foe nearby three times | **Blink Strike**: appears behind the nearest foe and strikes its back |

A skill's level is 1 + one for every 3 hero levels + its rank (up to 3 ranks, 1 point each). Higher levels hit harder,
and buffs and heals last longer or heal more. Any two learned skills can go on the two skill buttons.

## Heroes

- **Zen** (Knight): sword combos up close; **Crescent Slash** (piercing ice wave) and **Flame Burst** (ring of fire).
  Unlocks Frost Vortex, Rising Valor and Shadow Pact.
- **Lyra** (Arcanist): ⚔ fires magic bolts, the third in a row is a wide piercing arc; **Arcane Vortex** (pulls foes
  together and grinds them down) and **Crystal Storm** (crystals erupt all around her). Less HP, more MP. Unlocks Sun Sigil and Shadow Familiar.
- **Aelric** (Ranger, elf archer): ⚔ shoots fast arrows, the third in a row is a charged arrow that pierces;
  **Gale Arrow** (a piercing wind arrow trailing leaves, blue button) and **Arrow Rain** (a target circle in front of him
  where arrows keep falling, fire button). Regains MP over time. Unlocks Shadow Step and Nature's Ascent.
- **Darius** (Abyssal Berserker): a greatsword — slower, wide and heavy swings, the third in a row brings the blade
  down in a crystal eruption; out of a dash, a spinning slash. **Shadow Cleave** (a crescent of shadow that cuts through
  the whole line) and **Wrath of the Abyss** (a shadow demon rises around him and blasts foes away). Most HP and DEF,
  least speed. **Fury:** below half HP his blows hit 25% harder. Unlocks Earthbreaker, Berserker's Fury and Rage Slash.
- **Nyx** (Shadow Assassin): twin daggers — quick, short cuts, the third in a row a rising double slash; her dash
  turns her into smoke, and out of a dash she slashes through. **Shadow Slash** (dashes forward, cutting every foe she
  passes) and **Twin Execution** (two whirling cuts all around). Fastest hero, most crits and evasion, less HP.
  **Backstab:** a hit on a foe's back is always critical. Unlocks Vanish, Nightfall and Blink Strike.

Saves from before v0.16 that had Kael (the Shadow Berserker, now retired) load with Darius in his place: same level and
gear, his learned skills turned back into skill points.

## Content

- **Zenithia Town** (hub): talk to Pip, the hooded traveller, Healer Mira (heals you and refills potions) and the
  castle guard, read the signpost, check the market stall. **Every level is open from the start**: the **south bridge**
  leads to the Whispering Ruins, the **castle gate** to the Sky Temple, Frostfall Peaks and the Violet Abyss.
  The villagers' hints follow the story order (ruins → temple → peaks → abyss). After each level you return here.
  In a level, Options → "Retreat to town" leaves early. The town is built from `art/town.png` by `tools/build_town.py`.
  Meteors and flying enemies can still hit a jumping Zen – dash out of the way instead.
- **Level 1 – Whispering Ruins** (forest): slimes, poison slimes, wolves, bees, shroomlings and the plant monsters —
  **Sproutlings** (spit seeds), **Snapjaws** (biting flytraps that also spit), **Eye Blooms** (shoot petal bolts),
  **Cactlings** (charge and throw needles) → boss **King Slime** (hops, slams, summons slimes, bursts into slimes).
- **Level 3 – Frostfall Peaks** (snow): Gale Spirits
  (tornadoes that shoot gusts — jump them), Frost Golems → boss **Frost Colossus** (heavy punch, ice spikes that erupt
  under the heroes when the ground glows blue — jump!, ice-shard volleys, calls Gale Spirits).
- **Level 2 – Sky Temple**: skeletons, bone archers, ghosts, imp bats, dark slimes, stone golem and the demons —
  **Imps** (fast claws and fireballs), **Bat Demons** (fly and cast dark orbs), **Horned Brutes** (big, heavy hits, throw bone
  blades), **Gazers** (floating eyes that charge a beam — get off its line) → boss **Ancient Dragon** (claw, fire breath, meteor rain).
- **Level 4 – The Violet Abyss** (side-scrolling): a long cave that scrolls as you walk right. The camera stops three
  times and monsters come from both sides (imps, dark slimes, skeletons, bone archers, ghosts, Bat Demons, Horned Brutes,
  Gazers); then **GO →**. After the caves the ground breaks up into **floating stones**: jump across the gaps —
  walking or dashing off an edge drops the hero into the void (dead; with a partner standing they come back next to
  them after 8 s, alone it is game over). Attack lunges and knockback stop at the edge.
  The last screen is the **Godless Arena**: the level music fades out, the heroes step up one by one with a name card,
  a voice from the dark talks to them, the boss music starts and **the Dark Sorcerer** descends. He floats and teleports:
  bolt volleys along the ground from either side (jump or dash), rising **out of reach** to rain bolts from above on
  glowing marks (dash or move away), a vortex that pulls heroes in, summoned Shades, and the **void blast** — a huge ring
  around him (leave it: jump to another stone, or dash at the last moment) — after which he is **dazed** near the ground
  and takes extra damage. Below half HP he gets faster. His **HP (red) and MP (blue)** show at the bottom of the
  screen: every spell costs MP, and when it runs dry he sinks low to recharge (**strike now!** — hits slow the
  recharge, and the void spills a potion). The fight lasts about **2–3 minutes** with any party (his HP grows with
  every hero who joins). He can float out of reach of ground attacks — jump to hit him higher up. When he falls, the
  boss loop fades and the track's ending plays.
- Jump, double jump (jump again in the air) and air dash (dash while jumping): enough to clear wider gaps.
- **Attack in the air and out of a dash**: press attack (or a skill) while jumping, double jumping or dashing. An air
  attack hangs the hero in the air for a moment and reaches higher foes; a dash attack slides on with the dash's speed.
  Careful over the void: a hero who lands in a gap mid-attack falls.
- EXP and level-ups, crits, potion drops, combo attacks, two skills.
- **Hits you can feel**: every hit freezes the action for a few frames (longer for crits and finishing blows), the
  monster flashes white and jolts back, sparks and a ring burst where the blow lands, the damage number pops, the screen
  shakes a little, and the phone gives a short buzz. Controls answer quickly: a press made a moment too early (during a
  swing, a hit or a freeze) is kept for 0.2 s and comes out as soon as the hero can act, and the next combo hit, a skill,
  a dash or a jump can follow as soon as a hit has landed.
- **Boss defeated**: the finishing blow freezes, then the boss goes down in slow motion; the victory screen waits a
  few seconds so you can watch him fall.

## Built for TVs (low memory)

- Fixed 1280×720 canvas scaled to the screen; no CSS filters or canvas shadows in the game loop.
- Each level's background and monster sheets load **once when the level starts** and are released when it ends;
  only the hero, effects and HUD art stay loaded. Backgrounds are 1280×720 JPEGs.
- Sounds are synthesized. Music (level 4 only) is streamed with an `<audio>` element; only the boss loop
  (`assets/music/godless_loop.mp3`, mono) is decoded with Web Audio so it can loop a section of the track without a gap.
  The side-scrolling background is split into 1024-px tiles; only the ones on screen are drawn. Music follows the
  Sound option and pauses with the menu.
- PeerJS and the QR generator are bundled in `js/lib/` (no CDN needed).

**Phones:** the game is drawn so that phones keep up: the background is scaled once instead of every frame, the
HUD (hero panels, skill buttons, boss bar) is redrawn only when something on it changes, damage numbers become ready
images once they have popped, screens faster than 60 Hz draw 60 frames a second, and the game keeps its real speed
down to 15 frames a second. The picture is the same.

## Put it online (GitHub Pages)

1. Push this repository to GitHub.
2. **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**.
3. After a minute the game is at `https://<user>.github.io/<repo>/`. Open that on the TV.

GitHub Pages serves over HTTPS, which the phone link needs. The phone and TV connect peer-to-peer with WebRTC;
PeerJS's free cloud server is used only for the handshake. Best on the same Wi-Fi network.

## Assets

`art/` holds the original artwork sheets. `tools/build_assets.py` cuts them into the sprite atlases in
`assets/` (background removal, frame slicing, hue-shifted slime variants):

```
pip install pillow numpy scipy
python3 tools/build_assets.py art assets
pip install opencv-python-headless
python3 tools/build_town.py art assets
python3 tools/build_lyra_frost.py art assets     # Lyra's character screen, Frostfall background
python3 tools/build_aelric_ui.py art assets      # Aelric's character screen art, equipment and skill icons
python3 tools/build_potion.py art assets         # potion bottle and potion button
python3 tools/build_sprites.py art assets        # (re)cuts every sprite atlas
python3 tools/build_darius_nyx.py art assets     # Darius and Nyx: sprites, portraits and effects from their two sheets each
python3 tools/build_hero_ui.py art assets        # Darius's and Nyx's character screen art, select cards, equipment and skill icons (after build_darius_nyx)
python3 tools/make_mp_potion.py assets/ui         # the blue MP potion and its button, from the red ones
python3 tools/build_abyss.py                     # level 4: cave strip + floating islands (tiles), Dark Sorcerer, portrait
python3 tools/build_music.py                     # level 4 music (needs ffmpeg): level track, boss track, gapless boss loop
```

The boss loop points (152 BPM, 48 bars apart, picked where the music before and after both points sounds most alike)
and the ending's start are in `tools/build_music.py` and `js/music.js`.

`tools/cutter.py` is the sprite cutter used by `build_sprites.py`. It models the parchment background of each sheet
(including its stains and the soft ground shadows under the characters), floods it away from the borders, removes
enclosed background pockets, separates each frame by its connected parts instead of fixed grid cells (so no slivers of
neighbouring frames), and gives the outline a soft anti-aliased edge with the background colour un-mixed from it.
The plant and demon sheets (grey checkerboard backgrounds) are handled the same way, and sheets on a dark gradient get
their own background model: glowing effects keep their glow as soft transparency while the character stays solid.
Where a cut has to pass between overlapping figures, it can be a stepped line instead of a straight column.
Figures that touch (cloaks, hair, effects overlapping the next pose) are split at the thinnest column between them. Each animation is aligned on the
character's head or feet so it doesn't jitter.

### New sprite sheets with AI (ComfyUI)

`tools/comfyui/` is a kit for making new characters in the same painted style with ComfyUI on your own PC:
a style LoRA trained on `art/` (`make_dataset.py` + kohya sd-scripts settings), OpenPose pose sheets that fix every
frame's pose and place (`make_poses.py`), ready-made workflows (style only, or style + a reference picture to keep a
character the same), and `import_sheet.py`, which cuts the result into a game atlas. See
[tools/comfyui/README.md](tools/comfyui/README.md).
