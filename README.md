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
4. Press ⚔ to start, then **choose your hero**: Zen or Lyra. The adventure begins in **Zenithia Town**.

### Two players

Two phones can join the same room: the first phone is player 1, the second is player 2 (on the phone or tablet
app, the person holding it is player 1 and a phone that scans the QR code is player 2). Each player chooses
**Zen or Lyra** — both may pick the same hero. Player 2 can also join (or leave) at any time during the game.

- Choose on the hero-select screen (◀▶, ⚔ ready), or anytime with the **Zen / Lyra buttons at the top of the phone pad**,
  or in the menu under Options → "Play as …". Switching keeps the player's level and EXP.
- Both players get the EXP of every kill. A fallen player gets back up after 8 seconds while the other is still
  standing; the game is over only when both are down. Monsters are tougher with two players.
- Each player's Menu button opens their own character screen.

| Phone | Keyboard | TV remote | Action |
|---|---|---|---|
| Stick | Arrows / WASD | Arrows | Move (and menu navigation) |
| ⚔ Sword | J / Enter | OK | Attack (press up to 3× for a combo), talk, confirm |
| Jump | Space / 1 | Ch+ | Jump – ground attacks, bites and breath pass under Zen |
| Dash | Shift / I / 2 | Ch- / Blue | Dash – quick dodge, the hero can't be hit while dashing (no cooldown) |
| ❄ Blue | K | Red | **Crescent Slash** – piercing ice wave (18 MP) |
| 🔥 Fire | L | Green | **Flame Burst** – fire ring around Zen (35 MP) |
| Potion | H / P | Yellow | Drink a potion (heals 45%) |
| ☰ Menu | Esc / M | Back | Character screen (pause) |

USB/Bluetooth gamepads also work (A attack, B jump, RB/triggers dash, X/Y skills, LB potion, Start menu). The phone vibrates when Zen is hit and shows HP/MP, potions and skill cooldowns.

## Android app (APK)

**Download:** [`apk/ZenithChronicles.apk`](apk/ZenithChronicles.apk) — once GitHub Pages is on, also at
`https://<user>.github.io/<repo>/apk/ZenithChronicles.apk`. Open it on the device and allow "install unknown apps".

- **Phones / tablets:** the controls are on the screen — a floating stick on the left (it centres where your thumb
  lands), ⚔ attack, jump, dash, the two skills and the potion on the right, ☰ menu at the top. Tap the screen to
  start / continue. The Android Back button opens and closes the menu. The phone vibrates when Zen is hit.
- **Android TV:** it also appears in the TV launcher; play with the remote or a gamepad, or pair a phone with the QR code.
- The whole game is inside the APK (works offline, apart from phone pairing). It's the same game files shown in a
  fullscreen WebView (`android/`).
- The touch controls also appear in the browser version on any touch screen (or add `?touch=1` to the URL).

Rebuild after changing the game: `tools/build_apk.sh` (uses Ubuntu's packaged Android tools, no Android Studio needed;
the packages are listed at the top of the script). It signs with `android/zenith.keystore` — keep that file, because
Android only installs an update over the app if it's signed with the same key.

## Character screen

The Menu button pauses and opens Zen's character screen: art, name plate with level and EXP,
stats, the six equipment slots and the skills row, with tabs for Equipment, Skills, Stats, Items, Quests and Options
(sound, return to title, and the phone QR code). ▲▼ picks a tab, ▶ or ⚔ browses it, Menu goes back.

All stats do something: SPD sets move speed, ACC is the chance a sword swing lands, EVA the chance to dodge,
fire RES reduces dragon fire damage. Equipment bonuses are included in the stats. Crescent Slash and Flame Burst
level up every 3 hero levels. Frost Vortex, Rising Valor and Shadow Pact are shown with the mock-up's art but are
not playable yet.

## Heroes

- **Zen** (Knight): sword combos up close; **Crescent Slash** (piercing ice wave) and **Flame Burst** (ring of fire).
- **Lyra** (Arcanist): ⚔ fires magic bolts, the third in a row is a wide piercing arc; **Arcane Vortex** (pulls foes
  together and grinds them down) and **Crystal Storm** (crystals erupt all around her). Less HP, more MP.

## Content

- **Zenithia Town** (hub): talk to Pip, the hooded traveller, Healer Mira (heals you and refills potions) and the
  castle guard, read the signpost, check the market stall. Leave by the **south bridge** for the Whispering Ruins;
  the guard opens the **castle gate** to the Sky Temple once the ruins are cleared. After each level you return here.
  In a level, Options → "Retreat to town" leaves early. The town is built from `art/town.png` by `tools/build_town.py`.
  Meteors and flying enemies can still hit a jumping Zen – dash out of the way instead.
- **Level 1 – Whispering Ruins** (forest): slimes, poison slimes, wolves, bees, shroomlings → boss **King Slime** (hops, slams, summons slimes, bursts into slimes).
- **Level 3 – Frostfall Peaks** (snow, opens after the Sky Temple — the castle gate offers both roads): Gale Spirits
  (tornadoes that shoot gusts — jump them), Frost Golems → boss **Frost Colossus** (heavy punch, ice spikes that erupt
  under the heroes when the ground glows blue — jump!, ice-shard volleys, calls Gale Spirits).
- **Level 2 – Sky Temple**: skeletons, bone archers, ghosts, imp bats, dark slimes, stone golem → boss **Ancient Dragon** (claw, fire breath, meteor rain).
- EXP and level-ups, crits, potion drops, combo attacks, two skills.

## Built for TVs (low memory)

- Fixed 1280×720 canvas scaled to the screen; no CSS filters or canvas shadows in the game loop.
- Each level's background and monster sheets load **once when the level starts** and are released when it ends;
  only the hero, effects and HUD art stay loaded. Backgrounds are 1280×720 JPEGs.
- Sounds are synthesized (no audio files).
- PeerJS and the QR generator are bundled in `js/lib/` (no CDN needed).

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
python3 tools/build_lyra_frost.py art assets     # Lyra, her character screen, Frostfall and its monsters
```
