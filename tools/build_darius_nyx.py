"""Darius and Nyx: sprite atlases from their two sheets each (art/<name>.png: the basic moves and skills,
art/<name>_moves.png: combos, specials, defeat, expressions and effects), cut with tools/cutter.py.
usage: python3 tools/build_darius_nyx.py art assets
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
import cutter as C
from cutter import Sheet, strip, one, scale, pack

SRC, OUT = sys.argv[1], sys.argv[2]
C.OUT = OUT
B = 'box'


def height(frames):
    return float(np.median([im.height for im, ax, ay in frames]))


# ======================================================================= Darius (Abyssal Berserker)
D, DM = 'darius', 'darius_moves'
Sheet(D, SRC, erase=[(28, 12, 122, 52), (733, 12, 842, 52), (12, 190, 118, 228), (733, 190, 842, 228), (12, 360, 132, 398),
                     (898, 358, 1068, 397), (12, 528, 308, 568), (855, 528, 1163, 568), (12, 686, 292, 724), (847, 686, 1143, 724),
                     (10, 858, 102, 897), (493, 860, 603, 900), (898, 860, 1008, 900)])
Sheet(DM, SRC, erase=[(12, 12, 283, 54), (942, 10, 1148, 54), (12, 208, 218, 250), (862, 208, 1038, 250), (12, 391, 303, 432),
                      (822, 391, 971, 434), (12, 586, 203, 627), (862, 588, 1023, 627), (12, 771, 193, 812), (592, 773, 688, 812),
                      (1222, 773, 1465, 812)])
db = {
 'idle':   strip(D, (15, 50, 620, 176), 4),
 'walk':   strip(D, (730, 50, 1515, 176), 6),
 'run':    strip(D, (10, 224, 725, 346), 5),
 'jump':   strip(D, (740, 198, 1505, 348), 4),
 'hurt':   strip(D, (12, 888, 488, 1008), 4),
}
# the combo: the slashes from the move sheet, then the heavy overhead blow with its crystal eruption
atk = strip(DM, (8, 40, 938, 198), 5, soft=False, cuts=[178, 345, 572, 748], clip=True)
heavy = strip(D, (925, 395, 1532, 528), 4, cuts=[1056, 1165, 1396], clip=True)
dskills = {
 'cleave': strip(D, (18, 566, 848, 678), 4, cuts=[[(598, 272), (630, 247), (678, 274)], 452, 700], clip=True),
 'wrath':  strip(D, (862, 530, 1532, 688), 4, cuts=[998, 1192, 1374], clip=True),
 'earth':  strip(D, (12, 712, 852, 850), 5, cuts=[172, 312, 432, 694], clip=True),
}
# the first cleave's slash runs behind the next frame's sword: fade it out at the cut, and take its glow off that sword
def _cleave_fix(fr):
    from PIL import Image
    im, ax, ay = fr[0]; a = np.asarray(im).astype(float)
    w = a.shape[1]; ramp = np.clip((w - 1 - np.arange(w)) / 34.0, 0, 1)
    a[..., 3] *= ramp[None, :]; fr[0] = (Image.fromarray(a.astype(np.uint8)), ax, ay)
    im, ax, ay = fr[1]; a = np.asarray(im).copy()
    rgb = a[..., :3].astype(int); glow = (rgb.mean(-1) > 135) & (rgb[..., 2] > rgb[..., 1] + 30)
    glow[:, 40:] = False; a[..., 3][glow] = 0
    fr[1] = (Image.fromarray(a), ax, ay)
    return fr
dskills['cleave'] = _cleave_fix(dskills['cleave'])
dm = {
 'spin':   strip(DM, (942, 50, 1532, 198), 4, cuts=[1078, 1226, 1388], clip=True),
 'fury':   strip(DM, (12, 405, 795, 585), 4, cuts=[162, 332, 540], clip=True),
 'rage':   strip(DM, (812, 395, 1532, 588), 3, cuts=[1002, 1272], clip=True),
 'death':  strip(DM, (12, 625, 872, 768), 5),
}
# the two sheets are drawn at slightly different sizes: match the move sheet to the main one by the standing pose
kd = height(db['idle']) / height(atk[:1])
DS = 128 / height(db['idle'])
anims = {k: scale(v, DS) for k, v in db.items()}
anims['attack'] = scale(atk, DS * kd) + scale(heavy, DS)
for k, v in dskills.items(): anims[k] = scale(v, DS)
for k, v in dm.items(): anims[k] = scale(v, DS * kd)
pack('darius', anims)
pack('darius_portraits', {'face': strip(DM, (878, 625, 1532, 758), 5, anchor=B)})
pack('darius_fx', {
 'crescent': one(D, (902, 895, 992, 1004)),
 'crescent2': one(D, (984, 895, 1068, 1004)),
 'flame':    one(D, (1064, 884, 1168, 1008)),
 'pillar':   one(D, (1164, 878, 1248, 1008)),
 'crystal':  one(D, (1244, 888, 1306, 1008)),
 'demon':    one(D, (1304, 878, 1428, 1008)),
 'ember':    one(D, (1424, 898, 1532, 1008)),
 'arc':      one(DM, (592, 815, 765, 995), keep='main'),
 'spikes':   one(DM, (766, 790, 928, 995)),
 'shade':    one(DM, (924, 815, 1098, 995)),
 'swirl':    one(DM, (1098, 840, 1224, 982)),
 'aura':     one(DM, (1240, 806, 1532, 995)),
})

# ======================================================================= Nyx (Shadow Assassin)
N, NM = 'nyx', 'nyx_moves'
Sheet(N, SRC, erase=[(40, 22, 112, 54), (730, 22, 800, 54), (40, 232, 104, 266), (795, 232, 870, 266), (40, 428, 122, 462),
                     (895, 428, 1172, 462), (35, 620, 245, 654), (780, 620, 1065, 654), (35, 815, 255, 850), (608, 815, 675, 850),
                     (940, 815, 1012, 850), (1265, 815, 1345, 850)])
Sheet(NM, SRC, erase=[(12, 14, 282, 56), (962, 20, 1142, 60), (12, 218, 312, 260), (978, 222, 1202, 262), (12, 432, 178, 470),
                      (868, 435, 1022, 472), (12, 606, 203, 648), (882, 610, 1035, 650), (12, 800, 118, 842), (1108, 804, 1206, 845)])
nb = {
 'idle':   strip(N, (22, 54, 605, 210), 4),
 'walk':   strip(N, (718, 54, 1515, 210), 6),
 'run':    strip(N, (25, 270, 775, 404), 5),
 'jump':   strip(N, (815, 252, 1505, 408), 4),
 'hurt':   strip(N, (604, 852, 935, 998), 3),
}
natk = strip(N, (22, 458, 872, 600), 5, cuts=[160, 375, 550, 752], clip=True)
ncombo = strip(NM, (12, 52, 945, 202), 5, cuts=[172, 352, 550, 748], clip=True)
nskills = {
 'sslash': strip(N, (895, 462, 1515, 604), 4, cuts=[1052, 1222, 1396], clip=True),
 'vanish': strip(N, (22, 652, 728, 796), 4, cuts=[190, 398, 568], clip=True),
 'twin':   strip(N, (795, 652, 1515, 796), 4, cuts=[1002, 1162, 1346], clip=True),
}
nm = {
 'nightfall': strip(NM, (12, 255, 990, 418), 5, cuts=[152, 368, 580, 792], clip=True),
 'sdash':  strip(NM, (12, 466, 862, 604), 5, cuts=[152, 396, 592, 738], clip=True),
 'blink':  strip(NM, (892, 468, 1525, 604), 4, cuts=[1032, 1182, 1372], clip=True),
 'step':   strip(NM, (962, 60, 1525, 204), 3, cuts=[1135, 1345], clip=True),
 'death':  strip(NM, (12, 648, 862, 795), 5),
}
kn = height(nb['idle']) / height(ncombo[:1])
NS = 118 / height(nb['idle'])
anims = {k: scale(v, NS) for k, v in nb.items()}
anims['attack'] = scale(natk, NS) + scale(ncombo, NS * kn)
for k, v in nskills.items(): anims[k] = scale(v, NS)
for k, v in nm.items(): anims[k] = scale(v, NS * kn)
pack('nyx', anims)
pack('nyx_portraits', {'face': strip(NM, (880, 645, 1532, 792), 5, anchor=B)})
pack('nyx_fx', {
 'crescent': one(NM, (12, 838, 212, 995)),
 'ring':     one(NM, (208, 848, 425, 995)),
 'smoke':    one(NM, (418, 838, 602, 985)),
 'daggers':  one(NM, (600, 858, 712, 992)),
 'sparkle':  one(NM, (712, 852, 795, 978)),
 'star':     one(NM, (790, 858, 905, 988)),
 'portal':   one(NM, (960, 852, 1118, 988)),
 'knife':    one(N, (1398, 858, 1512, 938)),
})
print('darius / nyx sprites done')
