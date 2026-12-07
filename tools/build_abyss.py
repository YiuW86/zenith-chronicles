"""Level 4 – the Violet Abyss (side-scrolling): the long background strip, the floating islands of the
Godless Arena, the Dark Sorcerer's sprites and his dialog portrait.

  art/cave1.png, art/cave2.png  – two cave panoramas; scaled so their rock ledges line up (the walking lane)
  art/arena.png                 – the floating-rock arena (end room); the ledge breaks up into floating islands there
  art/sorcerer.png              – the Dark Sorcerer sheet (parchment)

Output: assets/bg/abyss_0.jpg … (tiles of the strip, 1024 px wide), assets/sprites/sorcerer.png/.json,
assets/ui/npc_sorcerer.png. Prints the island layout used by js/game.js (LEVELS[3].islands).
Run: python3 tools/build_abyss.py
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(__file__))
from cutter import Sheet, strip, one, scale, pack

SRC, OUT = 'art', 'assets'
H = 720
LANE = 569          # top of the ledge's walking surface on screen

# ------------------------------------------------------------------ background strip
def load(n): return np.asarray(Image.open(f'{SRC}/{n}.png').convert('RGB')).astype(np.float32)

def resized(a, s):
    im = Image.fromarray(a.astype(np.uint8)); w, h = round(im.width * s), round(im.height * s)
    return np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32)

c1 = resized(load('cave1'), H / 512)               # ledge top 405 -> 569
c2 = resized(load('cave2'), LANE / 524)[:H]        # ledge top 524 -> 569 (the dark underside is cropped)
ar = resized(load('arena'), H / 793)               # the arena, full height
X2 = c1.shape[1] - 200                             # cave 2 starts here (200 px cross-fade)
X3 = X2 + c2.shape[1] - 250                        # the arena starts here (250 px cross-fade)
WW = X3 + ar.shape[1]
strip_ = np.zeros((H, WW, 3), np.float32)

def put(img, x0, fade):
    w = img.shape[1]
    a = np.ones(w, np.float32)
    if fade: a[:fade] = np.linspace(0, 1, fade)
    cur = strip_[:, x0:x0 + w]
    strip_[:, x0:x0 + w] = cur * (1 - a[None, :, None]) + img * a[None, :, None]

put(c1, 0, 0)
put(c2, X2, 200)
# arena: cross-faded above the lane only; below the lane it is the misty void (the islands are painted on top)
put(ar, X3, 250)
strip_[LANE - 10:, X3:X3 + 250] = ar[LANE - 10:, :250]

# islands: [x0, x1] of solid ground on the lane. The cave ledge ends at the first gap.
GAP = 90
LEDGE_END = X3 + 70
isl = [[0, LEDGE_END]]
x = LEDGE_END + GAP
for w in (250, 420, 320):
    isl.append([x, x + w]); x += w + GAP
isl.append([x, WW])
ROOM = WW - 1280                                   # the boss room: the last screen

# ledge texture for the islands: cave 2's own ledge where it exists, then a copy from further left
def tex_col(xw):
    k = xw - X2
    while k >= c2.shape[1] - 260: k -= 1500
    return c2[:, k]

rng = np.random.default_rng(7)
mask = np.zeros((H, WW), bool)
for i, (a, b) in enumerate(isl):
    if b - a <= 0: continue
    xs = np.arange(max(a, LEDGE_END - 400 if i == 0 else a), b)
    if not len(xs): continue
    w = b - a; mid = (a + b) / 2
    # floating rock: the underside tapers to a point; the cave ledge (island 0) only gets a broken end
    u = np.clip(np.abs(xs - mid) / (w / 2), 0, 1)
    deep = 60 + 0.2 * w
    depth = 46 + (deep - 46) * (1 - u ** 2.2) ** 0.7
    if i == 0: depth = np.where(xs < b - 160, H, 46 + (H - LANE) * np.clip((b - xs) / 160, 0, 1) ** 1.6)
    noise = nd.gaussian_filter1d(rng.normal(0, 14, len(xs)), 3) + (rng.random(len(xs)) < 0.04) * rng.uniform(10, 40, len(xs))
    bot = np.clip(LANE + depth + noise * np.clip(depth / 80, 0.3, 1), LANE + 30, H)
    top = LANE - 2 + nd.gaussian_filter1d(rng.normal(0, 1.5, len(xs)), 2)
    for j, xw in enumerate(xs):
        y0, y1 = int(top[j]), int(bot[j])
        mask[y0:y1, xw] = True
# rough side edges: erode a little with noise
edge = nd.binary_erosion(mask, iterations=3) | (mask & (rng.random(mask.shape) < 0.6))
mask = nd.binary_opening(edge, iterations=1) | nd.binary_erosion(mask, iterations=3)
col = np.zeros_like(strip_)
for xw in range(LEDGE_END - 400, WW):
    col[:, xw] = tex_col(xw)
# blend the two texture sources where the copy starts
for k0 in range(X2 + c2.shape[1] - 260, WW, 1500):
    for j in range(60):
        t = j / 60; xw = k0 + j
        if xw < WW: col[:, xw] = tex_col(xw - 1500) * (1 - t) + tex_col(xw) * t
# the island undersides darken toward the tip (they float in the void)
yy = np.arange(H)[:, None]
shade = np.clip(1 - (yy - LANE - 40) / 400, 0.45, 1)[..., None]
outline = nd.binary_dilation(mask, iterations=3) & ~mask
paint = mask.copy(); paint[:, :LEDGE_END - 400] = False
outline[:, :LEDGE_END - 400] = False
soft = nd.gaussian_filter(paint.astype(np.float32), 0.8)[..., None]
strip_ = strip_ * (1 - soft) + col * shade * soft
strip_[outline] = strip_[outline] * 0.25 + np.array([18, 10, 28]) * 0.75
# a faint violet glow rising from the void under the gaps
for a, b in zip([i[1] for i in isl[:-1]], [i[0] for i in isl[1:]]):
    g = np.zeros((H, WW), np.float32); g[LANE + 20:, a:b] = 1
    g = nd.gaussian_filter(g[:, a - 60:b + 60], 18)
    strip_[:, a - 60:b + 60] += g[..., None] * np.array([60, 25, 90]) * ~mask[:, a - 60:b + 60, None]
strip_ = np.clip(strip_, 0, 255).astype(np.uint8)

os.makedirs(f'{OUT}/bg', exist_ok=True)
TILE = 1024
tiles = 0
for t in range(0, WW, TILE):
    Image.fromarray(strip_[:, t:t + TILE]).save(f'{OUT}/bg/abyss_{tiles}.jpg', quality=80, optimize=True)
    tiles += 1
Image.fromarray(strip_).resize((WW // 4, H // 4)).save('build/abyss_preview.jpg') if os.path.isdir('build') else None
print('strip', WW, 'tiles', tiles, 'islands', isl, 'room', ROOM)

# ------------------------------------------------------------------ the Dark Sorcerer
ER = [(70, 25, 205, 68), (390, 28, 530, 68), (1055, 25, 1310, 68), (30, 342, 300, 388), (590, 342, 945, 388),
      (1080, 342, 1390, 388), (65, 688, 230, 728), (455, 688, 615, 730)]
Sheet('sorcerer', SRC, erase=ER)
S = 'sorcerer'
an = {
    'idle': strip(S, (40, 70, 345, 325), 1),
    'move': strip(S, (360, 75, 1012, 325), 3),
    'bolt': strip(S, (1040, 75, 1333, 325), 1),
    'shot': one(S, (1330, 140, 1515, 240), keep='main'),
    'energy': strip(S, (15, 392, 338, 662), 1),
    'vortex': one(S, (336, 398, 582, 648)),
    'summon': strip(S, (580, 385, 990, 668), 1),
    'void': strip(S, (1003, 388, 1532, 668), 2, cuts=[1262], clip=True),
    'hurt': strip(S, (40, 730, 348, 1004), 1),
    'defeat': one(S, (400, 745, 895, 1004), anchor='box'),
}
an['voidfx'] = [an['void'][1]]; an['void'] = [an['void'][0]]
an['shade'] = one(S, (845, 392, 918, 462), keep='main') + one(S, (620, 405, 695, 478), keep='main')
pack('sorcerer', an)

# dialog portrait: the hood and glowing eyes
im = Image.open(f'{SRC}/sorcerer.png').convert('RGB').crop((118, 92, 248, 222)).resize((150, 150), Image.LANCZOS)
im.save(f'{OUT}/ui/npc_sorcerer.png', optimize=True)
