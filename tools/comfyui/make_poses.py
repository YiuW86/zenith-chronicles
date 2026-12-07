"""OpenPose guide sheets for generating sprite sheets in ComfyUI (ControlNet OpenPose).

The skeletons have chibi proportions (big head, short limbs), face right, stand on a shared ground line per row and
sit in a fixed grid, so every generated frame lands in a known cell at the same size and height: that is what keeps
an animation from jittering, and lets tools/comfyui/import_sheet.py cut the result without guessing.

Writes tools/comfyui/poses/:
  hero_sheet.png   1536x1024, 4 rows x 12 cells: idle 6 | walk 6, run 6 | jump 6, attack 6 | cast 6, hurt 4 + defeat 4
  <anim>.png       one animation per image (1536x384, 6 cells), to (re)generate a single row
  layout.json      the cell boxes of every image (used by import_sheet.py)
Run: python3 tools/comfyui/make_poses.py
"""
import json, math, os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), 'poses')

# OpenPose (COCO 18) – keypoint order, limb pairs and colours as drawn by the ControlNet annotator
KP = ['nose', 'neck', 'rsho', 'relb', 'rwri', 'lsho', 'lelb', 'lwri', 'rhip', 'rkne', 'rank', 'lhip', 'lkne', 'lank', 'reye', 'leye', 'rear', 'lear']
LIMBS = [(1, 2), (1, 5), (2, 3), (3, 4), (5, 6), (6, 7), (1, 8), (8, 9), (9, 10), (1, 11), (11, 12), (12, 13), (1, 0), (0, 14), (14, 16), (0, 15), (15, 17)]
COLORS = [(255, 0, 0), (255, 85, 0), (255, 170, 0), (255, 255, 0), (170, 255, 0), (85, 255, 0), (0, 255, 0), (0, 255, 85), (0, 255, 170),
          (0, 255, 255), (0, 170, 255), (0, 85, 255), (0, 0, 255), (85, 0, 255), (170, 0, 255), (255, 0, 255), (255, 0, 170), (255, 0, 85)]


def skeleton(p, H):
    """Keypoints of a chibi facing right, ground at y=0, x=0 under the hips. Angles in degrees: 0 = hanging straight
    down, positive = swung forward (toward +x). p: lean, dy (lift), rot (whole body, for lying down),
    ra/la upper arms, rf/lf forearm bend, rt/lt thighs, rs/ls shin bend (positive = knee bends, foot goes back)."""
    g = lambda k, d=0.0: p.get(k, d)
    thigh, shin, torso, uarm, farm = 0.11 * H, 0.1 * H, 0.17 * H, 0.095 * H, 0.085 * H     # chibi: short limbs, big head
    hip = (0.0, -(thigh + shin) - g('dy') * H)

    def seg(o, ang, ln):
        a = math.radians(ang)
        return (o[0] + math.sin(a) * ln, o[1] + math.cos(a) * ln)
    lean = g('lean')
    neck = seg(hip, 180 - lean, torso)        # up, tilted forward by lean
    pts = {'neck': neck}
    side = 0.085 * H
    pts['rsho'] = (neck[0] - side * 0.55, neck[1] + 0.02 * H)     # 3/4 view: the far shoulder sits closer
    pts['lsho'] = (neck[0] + side * 0.75, neck[1] + 0.02 * H)
    pts['rhip'] = (hip[0] - 0.045 * H, hip[1]); pts['lhip'] = (hip[0] + 0.06 * H, hip[1])
    for s, sho, ua, fb in (('r', 'rsho', g('ra'), g('rf')), ('l', 'lsho', g('la'), g('lf'))):
        e = seg(pts[sho], ua + lean * 0.5, uarm); pts[s + 'elb'] = e
        pts[s + 'wri'] = seg(e, ua + lean * 0.5 + fb, farm)
    for s, hp, th, sb in (('r', 'rhip', g('rt'), g('rs')), ('l', 'lhip', g('lt'), g('ls'))):
        k = seg(pts[hp], th, thigh); pts[s + 'kne'] = k
        pts[s + 'ank'] = seg(k, th - sb, shin)
    # head: big chibi head above the neck
    hc = seg(neck, 180 - lean * 1.2 + g('nod'), 0.21 * H)
    pts['nose'] = (hc[0] + 0.09 * H, hc[1] + 0.05 * H)
    pts['reye'] = (hc[0] + 0.03 * H, hc[1] + 0.01 * H); pts['leye'] = (hc[0] + 0.115 * H, hc[1] + 0.01 * H)
    pts['rear'] = (hc[0] - 0.14 * H, hc[1] + 0.02 * H); pts['lear'] = (hc[0] + 0.17 * H, hc[1] + 0.03 * H)
    rot = math.radians(g('rot'))
    if rot:            # tip over around the feet (lying on the ground)
        c, s_ = math.cos(rot), math.sin(rot)
        pts = {k: (x * c - y * s_, x * s_ + y * c) for k, (x, y) in pts.items()}
        lo = max(y for x, y in pts.values())
        pts = {k: (x - 0.25 * H * math.sin(rot), y - lo) for k, (x, y) in pts.items()}
    return [pts[k] for k in KP]


def draw(img, pts, ox, oy, sw):
    """OpenPose-style limbs (translucent ellipses) and joints, as the ControlNet preprocessor draws them."""
    base = img.copy(); d = ImageDraw.Draw(base)
    for i, (a, b) in enumerate(LIMBS):
        (x1, y1), (x2, y2) = pts[a], pts[b]
        x1, y1, x2, y2 = x1 + ox, y1 + oy, x2 + ox, y2 + oy
        ln = math.hypot(x2 - x1, y2 - y1); ang = math.atan2(y2 - y1, x2 - x1)
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        poly = [(mx + math.cos(t) * ln / 2 * math.cos(ang) - math.sin(t) * sw * math.sin(ang),
                 my + math.cos(t) * ln / 2 * math.sin(ang) + math.sin(t) * sw * math.cos(ang)) for t in [k * math.pi / 18 for k in range(36)]]
        d.polygon(poly, fill=COLORS[i])
    img.paste(Image.blend(img, base, 0.6))
    d = ImageDraw.Draw(img)
    r = max(3, sw)
    for i, (x, y) in enumerate(pts):
        d.ellipse((x + ox - r, y + oy - r, x + ox + r, y + oy + r), fill=COLORS[i])


def cyc(i, n, a=1.0, ph=0.0): return a * math.sin(2 * math.pi * (i / n) + ph)


# ---------------------------------------------------------------- the animations (6 frames unless noted)
def idle(i, n=6):
    b = (1 - math.cos(2 * math.pi * i / n)) / 2
    return dict(dy=-0.012 * b, ra=12 + 4 * b, la=-10 - 4 * b, rf=12, lf=-8, rt=-4, lt=6, nod=3 * b)

def walk(i, n=6):
    s = cyc(i, n)
    return dict(lean=4, rt=26 * s, lt=-26 * s, rs=max(0, -s) * 30 + 6, ls=max(0, s) * 30 + 6, ra=-22 * s, la=22 * s, rf=18, lf=18,
                dy=0.012 * abs(cyc(i, n, 1, math.pi / 2)))

def run(i, n=6):
    s = cyc(i, n)
    return dict(lean=14, rt=45 * s, lt=-45 * s, rs=max(0, -s) * 70 + 15, ls=max(0, s) * 70 + 15, ra=-45 * s, la=45 * s, rf=70, lf=70,
                dy=0.035 * abs(cyc(i, n, 1, math.pi / 2)))

JUMP = [dict(dy=-0.06, lean=10, rt=40, lt=30, rs=80, ls=75, ra=-30, la=-20, rf=40, lf=40),          # crouch
        dict(dy=0.08, lean=6, rt=-10, lt=10, rs=10, ls=20, ra=150, la=140, rf=20, lf=20),           # take off, arms up
        dict(dy=0.28, lean=4, rt=55, lt=35, rs=100, ls=90, ra=120, la=100, rf=30, lf=30),           # rising, knees tucked
        dict(dy=0.34, lean=2, rt=60, lt=45, rs=110, ls=100, ra=95, la=80, rf=40, lf=40),            # peak
        dict(dy=0.18, lean=-2, rt=20, lt=-5, rs=30, ls=15, ra=70, la=60, rf=30, lf=30),             # falling, legs reach down
        dict(dy=-0.05, lean=12, rt=35, lt=25, rs=70, ls=60, ra=20, la=-15, rf=40, lf=30)]           # landing

ATTACK = [dict(lean=-4, rt=-15, lt=20, rs=10, ls=15, ra=-160, la=10, rf=-20, lf=20),                # wind-up: sword raised behind
          dict(lean=-6, rt=-20, lt=25, rs=12, ls=15, ra=-185, la=25, rf=-10, lf=25),
          dict(lean=10, rt=-25, lt=30, rs=15, ls=20, ra=-230, la=40, rf=0, lf=30),                  # swing overhead
          dict(lean=18, rt=-25, lt=40, rs=10, ls=35, ra=-290, la=20, rf=10, lf=30),                 # strike forward
          dict(lean=22, rt=-30, lt=45, rs=10, ls=40, ra=-310, la=0, rf=20, lf=20),                  # follow-through, low
          dict(lean=8, rt=-12, lt=20, rs=8, ls=15, ra=30, la=-10, rf=30, lf=15)]                    # recover

CAST = [dict(lean=2, ra=20, la=-10, rf=40, lf=30, rt=-6, lt=8),
        dict(lean=0, ra=60, la=40, rf=50, lf=50, rt=-8, lt=10, dy=0.01),                             # hands gather
        dict(lean=-4, ra=130, la=120, rf=20, lf=20, rt=-10, lt=12, dy=0.02),                         # raise
        dict(lean=-6, ra=165, la=155, rf=0, lf=0, rt=-12, lt=14, dy=0.03),                           # power at the top
        dict(lean=12, ra=95, la=85, rf=-10, lf=-10, rt=-18, lt=24, rs=8, ls=20),                     # release forward
        dict(lean=6, ra=70, la=60, rf=10, lf=10, rt=-12, lt=18, ls=10)]

HURT = [dict(lean=-14, ra=-35, la=-50, rf=50, lf=40, rt=20, lt=-10, ls=10, nod=-10),
        dict(lean=-22, ra=-60, la=-70, rf=60, lf=50, rt=28, lt=-14, rs=10, ls=20, nod=-16),
        dict(lean=-16, ra=-30, la=-40, rf=40, lf=40, rt=20, lt=-8, ls=10, nod=-8),
        dict(lean=-6, ra=0, la=-10, rf=20, lf=20, rt=10, lt=-4, nod=-2)]

DEFEAT = [dict(lean=-18, ra=-40, la=-50, rf=40, lf=40, rt=30, lt=-10, rs=30, ls=20, nod=-12),
          dict(lean=10, dy=-0.16, ra=40, la=30, rf=30, lf=30, rt=90, lt=80, rs=150, ls=140, nod=10),    # knees
          dict(lean=40, dy=-0.2, ra=60, la=50, rf=20, lf=20, rt=100, lt=90, rs=150, ls=150, rot=-45),   # tipping over
          dict(ra=170, la=160, rf=0, lf=0, rt=4, lt=-4, rot=-90)]                                       # lying down

ANIMS = {
    'idle': [idle(i) for i in range(6)], 'walk': [walk(i) for i in range(6)], 'run': [run(i) for i in range(6)],
    'jump': JUMP, 'attack': ATTACK, 'cast': CAST, 'hurt': HURT, 'defeat': DEFEAT,
}
SHEET_ROWS = [['idle', 'walk'], ['run', 'jump'], ['attack', 'cast'], ['hurt', 'defeat']]


def render(rows, W, H, cells_per_row=12, name=''):
    img = Image.new('RGB', (W, H), 'black')
    rh = H / len(rows); cw = W / cells_per_row; fig = rh * 0.8; sw = max(3, round(fig * 0.025))
    layout = {}
    for r, anims in enumerate(rows):
        c = 0; ground = (r + 1) * rh - rh * 0.08
        for an in anims:
            boxes = []
            for p in ANIMS[an]:
                wide = 2 if abs(p.get('rot', 0)) >= 60 else 1        # lying down: two cells wide
                pts = skeleton(p, fig)
                cx = (c + wide / 2) * cw - fig * 0.03
                if wide > 1: cx = (c + wide / 2) * cw - (min(x for x, y in pts) + max(x for x, y in pts)) / 2
                draw(img, pts, cx, ground, sw)
                boxes.append([round(c * cw), round(r * rh), round((c + wide) * cw), round((r + 1) * rh)])
                c += wide
            layout[an] = boxes
    return img, layout


def main():
    os.makedirs(OUT, exist_ok=True)
    allout = {}
    img, lay = render(SHEET_ROWS, 1536, 1024)
    img.save(f'{OUT}/hero_sheet.png'); allout['hero_sheet'] = {'size': [1536, 1024], 'anims': lay}
    for an in ANIMS:
        img, lay = render([[an]], 1536, 384, cells_per_row=6)
        img.save(f'{OUT}/{an}.png'); allout[an] = {'size': [1536, 384], 'anims': lay}
    json.dump(allout, open(f'{OUT}/layout.json', 'w'), indent=1)
    print('poses ->', OUT, ', '.join(allout))


if __name__ == '__main__':
    main()
