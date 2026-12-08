"""The blue MP potion: the red HP potion's art with its red liquid turned to the same family of blue
(the cork, glass and outline stay as they are).
usage: python3 tools/make_mp_potion.py assets/ui"""
import sys
import numpy as np
from PIL import Image

UI = sys.argv[1]
BLUE = 0.60      # hue (0-1) of the MP blue


def to_blue(src, dst):
    im = Image.open(f'{UI}/{src}.png').convert('RGBA')
    a = np.asarray(im).astype(float) / 255
    rgb = a[..., :3]
    mx, mn = rgb.max(-1), rgb.min(-1); d = mx - mn
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.zeros_like(mx); nz = d > 1e-6
    i = nz & (mx == r); h[i] = ((g - b)[i] / d[i]) % 6
    i = nz & (mx == g) & ~(mx == r); h[i] = (b - r)[i] / d[i] + 2
    i = nz & (mx == b) & ~(mx == r) & ~(mx == g); h[i] = (r - g)[i] / d[i] + 4
    h = h / 6.0
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0); v = mx
    # red and pink pixels (the liquid and its highlights), not the orange cork
    red = ((h < 0.045) | (h > 0.90)) & (s > 0.18)
    h2 = np.where(red, BLUE, h); v2 = np.where(red, np.clip(v * 1.04, 0, 1), v)
    k = (h2 * 6) % 6; c = v2 * s; x = c * (1 - np.abs(k % 2 - 1)); m = v2 - c
    z = np.zeros_like(k); seg = np.floor(k).astype(int)
    rr = np.choose(seg, [c, x, z, z, x, c]); gg = np.choose(seg, [x, c, c, x, z, z]); bb = np.choose(seg, [z, z, x, c, c, x])
    out = np.stack([rr + m, gg + m, bb + m, a[..., 3]], -1)
    Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8)).save(f'{UI}/{dst}.png', optimize=True)


to_blue('potion', 'mpotion')
to_blue('ctl_pot', 'ctl_mpot')
print('mp potion done')
