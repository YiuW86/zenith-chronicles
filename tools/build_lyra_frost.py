"""Lyra (second hero), her character-screen pieces, and the Frostfall level (snow bg, wind spirit, frost golem).
usage: python3 tools/build_lyra_frost.py art assets
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image
import sprite_lib as L
from sprite_lib import strip, scale, pack

SRC, OUT = sys.argv[1], sys.argv[2]
L.OUT = OUT
E = 'edge'
LABELS = [(15, 12, 135, 50), (708, 12, 826, 50), (15, 225, 122, 260), (725, 228, 836, 262), (15, 420, 145, 455),
          (940, 422, 1052, 458), (15, 625, 128, 660), (566, 625, 682, 660), (1022, 625, 1272, 662), (15, 823, 142, 860),
          (1008, 825, 1122, 862), (1415, 830, 1535, 866), (1430, 862, 1530, 1000)]
L.load('lyra', SRC, LABELS)
L.load('frost_mobs', SRC)

# ---------------- LYRA ----------------
ly = {
 'idle':   strip('lyra', (25, 50, 690, 205), 5, E),
 'walk':   strip('lyra', (725, 50, 1530, 205), 7, E),
 'run':    strip('lyra', (15, 255, 690, 398), 5, E),
 'jump':   strip('lyra', (725, 225, 1515, 405), 6, E),
 'attack': strip('lyra', (15, 452, 945, 605), 6, E),
 'skill':  strip('lyra', (955, 415, 1535, 615), 3, E),
 'hurt':   strip('lyra', (15, 655, 425, 805), 3, E),
 'death':  strip('lyra', (425, 655, 1005, 805), 4, E),
}
pack('lyra', {k: scale(v, 0.85) for k, v in ly.items()})
pack('lyra_portraits', {'face': strip('lyra', (1030, 662, 1535, 808), 4, E, anchor='box')})
pack('lyra_fx', {
 'vortex':   strip('lyra', (18, 862, 195, 985), 1, E, anchor='box'),
 'crescent': strip('lyra', (195, 862, 365, 990), 1, E, anchor='box'),
 'burst':    strip('lyra', (350, 845, 490, 990), 1, E, anchor='box'),
 'orb':      strip('lyra', (495, 840, 655, 990), 1, E, anchor='box'),
 'crystals': strip('lyra', (655, 840, 795, 1010), 1, E, anchor='box'),
 'circle':   strip('lyra', (795, 845, 1015, 995), 1, E, anchor='box'),
})

# ---------------- FROSTFALL MONSTERS ----------------
F = 'frost_mobs'
wind = {
 'idle':   strip(F, (5, 15, 770, 170), 6, E, anchor='box'),
 'walk':   strip(F, (860, 35, 1530, 170), 5, E, anchor='box'),
 'attack': strip(F, (20, 180, 515, 350), 3, E, anchor='box'),
 'spin':   strip(F, (515, 180, 835, 350), 2, E, anchor='box'),
 'gust':   strip(F, (1085, 195, 1265, 325), 1, E, anchor='box'),
 'hurt':   strip(F, (265, 355, 505, 500), 2, E, anchor='box'),
 'defeat': strip(F, (900, 355, 1530, 500), 5, E, anchor='box'),
}
golem = {
 'idle':   strip(F, (5, 530, 775, 670), 6, E, anchor='box'),
 'walk':   strip(F, (785, 545, 1530, 680), 5, E, anchor='box'),
 'attack': strip(F, (5, 680, 360, 835), 2, E, anchor='box'),
 'spikes': strip(F, (495, 670, 655, 825), 1, E, anchor='box'),
 'shard':  strip(F, (1060, 705, 1270, 790), 1, E, anchor='box'),
 'hurt':   strip(F, (285, 840, 445, 1015), 1, E, anchor='box'),
 'defeat': [f for x0, x1 in [(580, 745), (745, 960), (965, 1110), (1115, 1270), (1275, 1405)] for f in strip(F, (x0, 840, x1, 1015), 1, E, anchor='box')],
}
pack('wind', {k: scale(v, 0.7) for k, v in wind.items()})
pack('frostgolem', {k: scale(v, 0.75) for k, v in golem.items()})

# ---------------- background ----------------
Image.open(f'{SRC}/snow.png').convert('RGB').resize((1280, 720), Image.LANCZOS).save(f'{OUT}/bg/snow.jpg', quality=80, optimize=True)

# ---------------- Lyra's character screen pieces (same layout as Zen's) ----------------
cs = Image.open(f'{SRC}/lyra_screen.png').convert('RGB')
cs.crop((290, 0, 965, 760)).resize((560, 630), Image.LANCZOS).save(f'{OUT}/ui/cs/lyra_full.jpg', quality=84)
for r, (y0, y1) in enumerate([(414, 516), (525, 627)]):
    for k, (x0, x1) in enumerate([(993, 1094), (1103, 1204), (1213, 1314)]):
        cs.crop((x0 + 8, y0 + 8, x1 - 8, y1 - 8)).save(f'{OUT}/ui/cs/leq{r * 3 + k}.png', optimize=True)
for k, (x0, x1) in enumerate([(1013, 1141), (1168, 1296), (1323, 1451), (1478, 1606)]):
    cs.crop((x0 + 13, 716, x1 - 13, 818)).resize((116, 116), Image.LANCZOS).save(f'{OUT}/ui/cs/lsk{k}.png', optimize=True)   # icon only, no Lv. label, square
# hero-select card + phone pick buttons
cs.crop((300, 40, 950, 740)).resize((520, 560), Image.LANCZOS).save(f'{OUT}/ui/lyra.jpg', quality=82)
print('lyra + frost done')
