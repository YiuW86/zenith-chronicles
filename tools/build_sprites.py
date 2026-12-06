"""All character / monster / effect sprite atlases, cut with tools/cutter.py.
usage: python3 tools/build_sprites.py art assets
(UI pieces, backgrounds and buttons are made by build_assets.py, build_lyra_frost.py and build_town.py;
run this script after them – it replaces their sprite atlases with cleaner cuts.)
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image
import cutter as C
from cutter import Sheet, strip, one, scale, pack, hue_shift

SRC, OUT = sys.argv[1], sys.argv[2]
C.OUT = OUT
B = 'box'

# ======================================================================= heroes
Sheet('hero', SRC)
zen = {
 'idle':   strip('hero', (25, 50, 680, 210), 5),
 'walk':   strip('hero', (700, 50, 1440, 210), 6),
 'run':    strip('hero', (10, 258, 690, 410), 5),
 'jump':   strip('hero', (730, 262, 1525, 415), 6),
 'attack': strip('hero', (15, 465, 995, 620), 6),
 'skill':  strip('hero', (995, 462, 1535, 632), 3),
 'hurt':   strip('hero', (15, 668, 580, 815), 4),
 'death':  strip('hero', (585, 668, 1010, 815), 3),
}
pack('hero', {k: scale(v, 0.85) for k, v in zen.items()})
pack('portraits', {'face': strip('hero', (1035, 670, 1530, 815), 4, anchor=B)})

Sheet('lyra', SRC)
ly = {
 'idle':   strip('lyra', (25, 50, 690, 205), 5),
 'walk':   strip('lyra', (725, 50, 1530, 205), 7),
 'run':    strip('lyra', (15, 255, 690, 398), 5),
 'jump':   strip('lyra', (725, 228, 1515, 405), 6),
 'attack': strip('lyra', (15, 455, 945, 605), 6),
 'skill':  strip('lyra', (955, 418, 1535, 615), 3),
 'hurt':   strip('lyra', (15, 658, 425, 805), 3),
 'death':  strip('lyra', (425, 658, 1005, 805), 4),
}
pack('lyra', {k: scale(v, 1.04) for k, v in ly.items()})   # her hat is tall: scaled so her face and body match the others
pack('lyra_portraits', {'face': strip('lyra', (1030, 662, 1535, 808), 4, anchor=B)})
pack('lyra_fx', {
 'vortex':   one('lyra', (18, 862, 195, 985)),
 'crescent': one('lyra', (195, 862, 365, 990)),
 'burst':    one('lyra', (350, 845, 490, 990)),
 'orb':      one('lyra', (495, 840, 655, 990)),
 'crystals': one('lyra', (655, 840, 795, 1010)),
 'circle':   one('lyra', (795, 845, 1015, 995)),
})

AEL_LABELS = [(18, 14, 130, 52), (706, 14, 824, 52), (18, 220, 128, 260), (723, 220, 840, 260), (18, 413, 137, 454),
              (923, 416, 1037, 457), (18, 620, 132, 662), (538, 620, 660, 662), (1003, 620, 1292, 662),
              (16, 826, 152, 867), (976, 826, 1107, 867), (1396, 828, 1536, 872), (1418, 868, 1512, 1004)]
Sheet('aelric', SRC, erase=AEL_LABELS)
ae = {
 'idle':   strip('aelric', (25, 52, 690, 202), 5),
 'walk':   strip('aelric', (705, 52, 1530, 202), 6),
 'run':    strip('aelric', (15, 255, 690, 398), 5),
 'jump':   strip('aelric', (725, 240, 1525, 405), 6),
 'attack': strip('aelric', (15, 448, 915, 606), 5, cuts=[165, 330, 490, 665]),
 'skill':  strip('aelric', (920, 440, 1535, 612), 3),
 'hurt':   strip('aelric', (15, 660, 420, 806), 3),
 'death':  strip('aelric', (420, 660, 990, 806), 4, cuts=[550, 680, 800]),
}
pack('aelric', {k: scale(v, 0.85) for k, v in ae.items()})
pack('aelric_portraits', {'face': strip('aelric', (1005, 662, 1535, 806), 4, anchor=B)})
pack('aelric_fx', {
 'swirl':    one('aelric', (20, 858, 205, 1010)),
 'crescent': one('aelric', (205, 858, 432, 1004)),
 'burst':    one('aelric', (438, 855, 586, 1004)),
 'sprout':   one('aelric', (588, 850, 706, 1004)),
 'target':   one('aelric', (712, 848, 856, 1004)),
 'leaves':   one('aelric', (848, 850, 978, 1004)),
 'charged':  one('aelric', (802, 478, 912, 548)),     # the glowing arrow from the last attack frame
})

# ======================================================================= old monsters (recut)
Sheet('slimes', SRC)
sl = {
 'idle':   strip('slimes', (35, 175, 505, 285), 4, anchor=B),
 'walk':   strip('slimes', (535, 175, 1005, 292), 4, anchor=B),
 'jump':   strip('slimes', (35, 345, 595, 492), 5, anchor=B),
 'hurt':   strip('slimes', (640, 350, 1045, 484), 3, anchor=B),
 'defeat': strip('slimes', (1070, 372, 1505, 488), 3, anchor=B),
}
sl = {k: scale(v, 0.8) for k, v in sl.items()}
pack('slime_blue', sl)
pack('slime_green', {k: hue_shift(v, 95, 0.9, 0.9) for k, v in sl.items()})
pack('slime_purple', {k: hue_shift(v, 275, 0.8, 0.85) for k, v in sl.items()})

Sheet('roster', SRC)
R = lambda box: one('roster', box, keep='main')
pack('mobs1', {'kingslime': R((350, 135, 445, 250)), 'wolf': R((510, 150, 645, 255)),
               'bee': R((1160, 140, 1260, 250)), 'mushroom': R((1165, 470, 1270, 590))})
pack('mobs2', {'skeleton': R((18, 302, 150, 425)), 'archer': R((145, 295, 255, 425)),
               'ghost': R((378, 295, 495, 425)), 'bat': R((135, 475, 265, 590)), 'golem': R((1265, 470, 1400, 590))})

Sheet('dragon', SRC, seal=2, pockets=False)
dr = {
 'idle':   strip('dragon', (20, 160, 605, 270), 3, anchor=B),
 'walk':   strip('dragon', (20, 308, 650, 402), 4, anchor=B),
 'roar':   strip('dragon', (735, 370, 1525, 510), 5, anchor=B),
 'claw':   strip('dragon', (15, 708, 780, 830), 5, anchor=B),
 'fire':   strip('dragon', (780, 712, 1532, 832), 4, anchor=B),
 'hurt':   strip('dragon', (15, 870, 468, 992), 3, anchor=B),
 'defeat': strip('dragon', (478, 878, 912, 994), 3, anchor=B),
 'meteor': strip('dragon', (922, 872, 1530, 1004), 4, anchor=B),
}
pack('dragon', dr)

pack('fx', {
 'crescent':  one('hero', (20, 860, 205, 1005)),
 'crescent2': one('hero', (205, 860, 430, 1005)),
 'spikes':    one('hero', (430, 860, 555, 1005)),
 'star':      one('hero', (550, 860, 645, 1005)),
 'swirl':     one('hero', (645, 860, 840, 1005)),
 'flame':     one('dragon', (1355, 725, 1535, 830), keep='main'),
 'splash':    one('slimes', (940, 790, 1100, 950), keep='main'),
 'blob':      one('slimes', (880, 600, 940, 680), keep='main'),
 'meteor':    one('dragon', (1395, 860, 1475, 925), keep='main'),
})

Sheet('frost_mobs', SRC, edge_only=True)
F = 'frost_mobs'
pack('wind', {k: scale(v, 0.7) for k, v in {
 'idle':   strip(F, (5, 15, 770, 172), 6, anchor=B),
 'walk':   strip(F, (860, 35, 1530, 172), 5, anchor=B),
 'attack': strip(F, (20, 180, 515, 352), 3, anchor=B),
 'spin':   strip(F, (515, 180, 835, 352), 2, anchor=B),
 'gust':   strip(F, (1085, 195, 1265, 328), 1, anchor=B),
 'hurt':   strip(F, (265, 355, 505, 502), 2, anchor=B),
 'defeat': strip(F, (900, 355, 1530, 502), 5, anchor=B),
}.items()})
pack('frostgolem', {k: scale(v, 0.75) for k, v in {
 'idle':   strip(F, (5, 530, 775, 672), 6, anchor=B),
 'walk':   strip(F, (785, 545, 1530, 682), 5, anchor=B),
 'attack': strip(F, (5, 680, 360, 837), 2, anchor=B),
 'spikes': strip(F, (495, 670, 655, 827), 1, anchor=B),
 'shard':  strip(F, (1060, 705, 1270, 792), 1, anchor=B),
 'hurt':   strip(F, (285, 840, 445, 1017), 1, anchor=B),
 'defeat': strip(F, (575, 840, 1410, 1017), 5, anchor=B, cuts=[745, 962, 1112, 1272]),
}.items()})

# ======================================================================= new monsters
# Each sheet holds four monsters with idle / walk / run / attack / hurt / death rows.
# Attack rows also carry the projectile and its impact: they become 'shot' and 'impact' animations.
Sheet('plants', SRC, kind='checker', erase=[(10, 40, 90, 1010), (775, 40, 855, 1010)])
P = 'plants'
pack('sprout', {
 'idle':   strip(P, (95, 15, 600, 104), 6),
 'walk':   strip(P, (95, 108, 680, 198), 7),
 'run':    strip(P, (95, 200, 625, 286), 6),
 'attack': strip(P, (95, 288, 575, 388), 5, cuts=[195, 292, 392, 478]),
 'shot':   one(P, (575, 298, 680, 380), keep='main'),
 'impact': one(P, (680, 290, 772, 388)),
 'hurt':   strip(P, (95, 384, 470, 466), 4),
 'defeat': strip(P, (95, 466, 770, 548), 7),
})
pack('flytrap', {
 'idle':   strip(P, (855, 15, 1420, 108), 6),
 'walk':   strip(P, (855, 110, 1425, 200), 6),
 'run':    strip(P, (855, 200, 1460, 288), 6),
 'attack': strip(P, (855, 290, 1150, 395), 3, cuts=[952, 1052]) + strip(P, (1195, 290, 1295, 395), 1, anchor=B),
 'shot':   one(P, (1148, 318, 1200, 372), keep='main'),
 'impact': strip(P, (1295, 290, 1530, 395), 3, anchor=B, cuts=[1385, 1448]),
 'hurt':   strip(P, (855, 395, 1335, 472), 5),
 'defeat': strip(P, (855, 472, 1530, 552), 7),
})
pack('eyeflower', {
 'idle':   strip(P, (95, 565, 565, 648), 5),
 'walk':   strip(P, (95, 652, 615, 722), 6),
 'run':    strip(P, (95, 724, 615, 798), 6),
 'attack': strip(P, (95, 798, 452, 880), 4, cuts=[195, 295, 392]),
 'shot':   one(P, (452, 805, 502, 875), keep='main') + strip(P, (572, 805, 672, 875), 2, anchor=B, cuts=[624]),
 'impact': one(P, (502, 800, 572, 880), keep='main'),
 'hurt':   strip(P, (95, 880, 460, 948), 4),
 'defeat': strip(P, (95, 948, 770, 1018), 7),
})
pack('cactus', {
 'idle':   strip(P, (855, 562, 1335, 650), 5),
 'walk':   strip(P, (855, 652, 1340, 734), 5),
 'run':    strip(P, (855, 734, 1340, 808), 5),
 'attack': strip(P, (855, 805, 1250, 884), 4, cuts=[952, 1050, 1150]),
 'shot':   strip(P, (1250, 810, 1360, 880), 2, anchor=B, cuts=[1305]),
 'impact': strip(P, (1360, 805, 1530, 884), 2, anchor=B, cuts=[1452]),
 'hurt':   strip(P, (855, 884, 1340, 952), 5),
 'defeat': strip(P, (855, 952, 1530, 1018), 7),
})

Sheet('demons', SRC, kind='checker', erase=[(5, 30, 92, 1010), (775, 30, 862, 1010)])
D = 'demons'
pack('imp', {
 'idle':   strip(D, (95, 12, 700, 102), 6),
 'walk':   strip(D, (95, 104, 700, 192), 6),
 'run':    strip(D, (95, 192, 700, 278), 6),
 'attack': strip(D, (95, 280, 720, 368), 6, cuts=[208, 315, 420, 520, 600]),
 'hurt':   strip(D, (95, 370, 500, 448), 4),
 'defeat': strip(D, (95, 446, 765, 512), 7),
})
pack('batdemon', {
 'idle':   strip(D, (865, 18, 1420, 100), 5, anchor=B),
 'walk':   strip(D, (865, 104, 1430, 186), 5, anchor=B),
 'run':    strip(D, (865, 190, 1440, 270), 5, anchor=B),
 'attack': strip(D, (870, 280, 1215, 368), 3, anchor=B, cuts=[985, 1100]) + strip(D, (1295, 280, 1390, 368), 1, anchor=B),
 'shot':   one(D, (1212, 285, 1298, 362)),
 'impact': one(D, (1388, 278, 1532, 370)),
 'hurt':   strip(D, (865, 375, 1340, 445), 4, anchor=B),
 'defeat': strip(D, (865, 452, 1530, 520), 6, anchor=B),
})
pack('brute', {
 'idle':   strip(D, (95, 528, 700, 618), 6),
 'walk':   strip(D, (95, 618, 700, 702), 6),
 'run':    strip(D, (95, 702, 700, 782), 6),
 'attack': strip(D, (95, 780, 718, 872), 4, cuts=[205, 385, 592]),
 'shot':   one(D, (712, 790, 765, 865), keep='main'),        # the thrown bone-axe crescent
 'hurt':   strip(D, (95, 870, 590, 946), 5),
 'defeat': strip(D, (95, 944, 765, 1012), 7),
})
pack('eyeorb', {
 'idle':   strip(D, (865, 535, 1410, 625), 5, anchor=B),
 'walk':   strip(D, (865, 622, 1410, 708), 5, anchor=B),
 'run':    strip(D, (865, 706, 1410, 790), 5, anchor=B),
 'attack': one(D, (866, 795, 962, 872)) + one(D, (1032, 792, 1102, 875)),
 'beam':   one(D, (1030, 795, 1245, 872)),
 'shot':   one(D, (960, 800, 1040, 865)),
 'impact': one(D, (1245, 790, 1350, 878)) + one(D, (1388, 795, 1530, 875)),
 'hurt':   strip(D, (865, 872, 1215, 948), 3, anchor=B),
 'defeat': strip(D, (865, 945, 1530, 1018), 6, anchor=B),
})

# ======================================================================= Kael (dark gradient sheet, glowing effects)
Sheet('kael', SRC, kind='dark', pockets=False)
K = 'kael'; KS = 0.82
ka = {
 'idle':   strip(K, (20, 15, 735, 186), 5),
 'walk':   strip(K, (790, 15, 1495, 186), 5),
 'run':    strip(K, (15, 190, 748, 356), 5),
 'jump':   strip(K, (780, 190, 1495, 356), 5),
 'attack': strip(K, (15, 352, 1535, 532), 9, soft=True, cuts=[165, 312, 476, 652, 812, 990, 1166, 1352], clip=True),
 'pose':   strip(K, (168, 545, 455, 718), 2),
 'skill':  strip(K, (462, 538, 1525, 722), 5, soft=True, cuts=[650, 808, 1038, 1250], clip=True),
 'hurt':   strip(K, (12, 722, 442, 860), 3),
 'death':  strip(K, (442, 735, 1520, 860), 7, anchor=B),
}
pack('kael', {k: scale(v, KS) for k, v in ka.items()})
pack('kael_portraits', {'face': strip(K, (12, 862, 702, 1012), 5, anchor=B)})
pack('kael_fx', {
 'burst':    scale(one(K, (18, 540, 168, 722), soft=True), 0.8),
 'sword':    one(K, (692, 868, 878, 1000), keep='main'),
 'slash':    one(K, (1072, 872, 1140, 1002), soft=True),
 'flame':    one(K, (1136, 868, 1218, 1004), soft=True),
 'vortex':   one(K, (1212, 880, 1348, 998), soft=True),
 'sparkle':  one(K, (1346, 866, 1440, 1004), soft=True),
})
print('sprites done')
