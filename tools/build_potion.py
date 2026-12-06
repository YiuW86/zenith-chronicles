"""Clean potion art: the bottle is cut from the town mock-up's potion button (dark disk, number '5'
and map removed); its left half is mirrored so the corner hidden by the number is restored.
Writes assets/ui/potion.png (bottle only: ground pickups, HUD) and assets/ui/ctl_pot.png (round button).
usage: python3 tools/build_potion.py art assets"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
SRC, OUT = sys.argv[1], sys.argv[2]
im = np.array(Image.open(f'{SRC}/town.png').convert('RGB')).astype(np.float32)
c = im[805:905, 1295:1390]
lum = c @ np.array([.3, .59, .11]); sat = c.max(-1) - c.min(-1)
like = (lum < 110) & (sat < 45)
lab, n = nd.label(like)
border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); border = border[border > 0]
fg = ~np.isin(lab, border)
lab, n = nd.label(fg); s = nd.sum(fg, lab, range(1, n + 1)); fg = nd.binary_fill_holes(lab == (np.argmax(s) + 1))
ys, xs = np.where(fg); top = ys.min()
cork = np.where(fg[top + 3])[0]; axis = (cork.min() + cork.max()) / 2.0      # mirror axis through the cork
L = int(np.floor(axis))
out = np.zeros((c.shape[0], c.shape[1], 4), np.float32)
out[..., :3] = c; out[..., 3] = fg * 255
for x in range(L + 1, c.shape[1]):
    m = int(round(2 * axis - x))
    if 0 <= m < c.shape[1]: out[:, x] = out[:, m]
    else: out[:, x] = 0
# soft 1px edge
a = out[..., 3] / 255
a = nd.gaussian_filter(a, 0.5); a[~nd.binary_dilation(out[..., 3] > 0)] = 0
out[..., 3] = np.clip(a * 255, 0, 255)
ys, xs = np.where(out[..., 3] > 8)
bottle = Image.fromarray(out[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.uint8), 'RGBA')
big = bottle.resize((bottle.width * 2, bottle.height * 2), Image.LANCZOS)
big.save(f'{OUT}/ui/potion.png', optimize=True)
# round button in the same style as the jump / dash buttons
S = 200
b = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(b)
d.ellipse((4, 4, S - 4, S - 4), fill=(74, 66, 54, 255), outline=(200, 178, 130, 255), width=8)
d.ellipse((18, 18, S - 18, S - 18), outline=(110, 98, 80, 255), width=3)
k = 128 / big.height; p = big.resize((int(big.width * k), int(big.height * k)), Image.LANCZOS)
b.alpha_composite(p, ((S - p.width) // 2, (S - p.height) // 2 + 2))
b.save(f'{OUT}/ui/ctl_pot.png', optimize=True)
print('potion', bottle.size)
