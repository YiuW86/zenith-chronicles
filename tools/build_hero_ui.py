"""Character-screen pieces for Darius and Nyx from their mock-ups (art/<name>_screen.png): the full art,
the select card, the six equipment icons and the skill art. The fifth skill has no art on the mock-up, so its
icon is drawn from the hero's own effect sprites (assets/sprites/<name>_fx).
usage: python3 tools/build_hero_ui.py art assets"""
import sys, json
from PIL import Image, ImageDraw, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]

# name, letter, art box, card box, equipment offset, skill-art frames (left edges, top of the art), fifth-skill effects
HEROES = [
    ('darius', 'd', (300, 0, 962, 745), (302, 30, 952, 730), (0, 0), ([1012, 1172, 1330, 1485], 714), ['arc', 'ember']),
    ('nyx', 'n', (300, 20, 962, 765), (302, 50, 952, 750), (2, 24), ([1015, 1172, 1328, 1482], 732), ['portal', 'crescent']),
]


def fx_icon(name, parts, size=116):
    atlas = Image.open(f'{OUT}/sprites/{name}_fx.png').convert('RGBA')
    meta = json.load(open(f'{OUT}/sprites/{name}_fx.json'))['anims']
    # a dark violet plate with a soft glow, like the mock-up's skill art
    bg = Image.new('RGBA', (size, size), (24, 12, 38, 255)); d = ImageDraw.Draw(bg)
    for r in range(size // 2, 0, -2):
        t = 1 - r / (size / 2.0)
        d.ellipse((size / 2 - r, size / 2 - r, size / 2 + r, size / 2 + r), fill=(int(24 + 70 * t), int(12 + 20 * t), int(38 + 90 * t), 255))
    for k, p in enumerate(parts):
        sx, sy, w, h = meta[p][0][:4]
        im = atlas.crop((sx, sy, sx + w, sy + h))
        s = (size * (0.92 if k == 0 else 0.6)) / max(w, h)
        im = im.resize((max(1, int(w * s)), max(1, int(h * s))), Image.LANCZOS)
        bg.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2 + (0 if k == 0 else 8)))
    # thin gold frame
    d = ImageDraw.Draw(bg)
    d.rectangle((0, 0, size - 1, size - 1), outline=(150, 112, 60, 255), width=3)
    d.rectangle((3, 3, size - 4, size - 4), outline=(60, 36, 20, 255), width=1)
    return bg.convert('RGB')


for name, L, art, card, (dx, dy), (sxs, sy), five in HEROES:
    cs = Image.open(f'{SRC}/{name}_screen.png').convert('RGB')
    cs.crop(art).resize((560, 630), Image.LANCZOS).save(f'{OUT}/ui/cs/{name}_full.jpg', quality=84)
    for r, (y0, y1) in enumerate([(393, 493), (503, 601)]):
        for k, (x0, x1) in enumerate([(1000, 1099), (1112, 1211), (1224, 1323)]):
            cs.crop((x0 + 8 + dx, y0 + 8 + dy, x1 - 8 + dx, y1 - 8 + dy)).save(f'{OUT}/ui/cs/{L}eq{r * 3 + k}.png', optimize=True)
    for k, x0 in enumerate(sxs):
        cs.crop((x0 + 14, sy, x0 + 110, sy + 96)).resize((116, 116), Image.LANCZOS).save(f'{OUT}/ui/cs/{L}sk{k}.png', optimize=True)
    fx_icon(name, five).save(f'{OUT}/ui/cs/{L}sk4.png', optimize=True)
    cs.crop(card).resize((520, 560), Image.LANCZOS).save(f'{OUT}/ui/{name}.jpg', quality=82)
print('hero ui done')
