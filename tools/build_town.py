"""Builds the town hub art from art/town.png (the town mock-up):
 - assets/bg/town.jpg: the mock-up with its baked-in UI and hero painted out (OpenCV inpainting)
 - assets/ui/npc_*.png: portraits for the conversation box
usage: python3 tools/build_town.py art assets   (needs pillow numpy scipy opencv-python-headless)
"""
import sys, os, json
import numpy as np, cv2
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
from seg import fg_mask

SRC, OUT = sys.argv[1], sys.argv[2]
im = Image.open(f'{SRC}/town.png').convert('RGB')
W, H = im.size
rgb = np.array(im)

def patch_fill(img, hole, B=48, M=12, R=360, allow=None):
    """Fill `hole` block by block, copying the best-matching known patch nearby (simple image quilting)."""
    img = img.astype(np.float32).copy()
    known = ~hole
    Hh, Ww = hole.shape
    rng = np.random.default_rng(3)
    while not known.all():
        unk = ~known
        border = unk & cv2.dilate(known.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        ys, xs = np.nonzero(border if border.any() else unk)
        # fill from the top of the hole downward (keeps horizontal structures like cliffs and water lines)
        i = np.lexsort((xs, ys))[0]
        cy, cx = ys[i], xs[i]
        y0, x0 = max(0, cy - M), max(0, cx - B // 2 - M)
        y1, x1 = min(Hh, y0 + B + 2 * M), min(Ww, x0 + B + 2 * M)
        th, tw = y1 - y0, x1 - x0
        T = img[y0:y1, x0:x1]
        tm = np.repeat(known[y0:y1, x0:x1, None], 3, axis=2).astype(np.float32)
        sy0, sx0 = max(0, y0 - R), max(0, x0 - R)
        sy1, sx1 = min(Hh, y1 + R), min(Ww, x1 + R)
        Sg = img[sy0:sy1, sx0:sx1]
        res = cv2.matchTemplate(Sg, T, cv2.TM_SQDIFF, mask=tm)
        # only patches made entirely of known pixels are allowed as sources
        bad = (~known[sy0:sy1, sx0:sx1]).astype(np.float32)
        if allow is not None: bad = np.maximum(bad, (~allow[sy0:sy1, sx0:sx1]).astype(np.float32))
        badsum = cv2.boxFilter(bad, -1, (tw, th), normalize=False, anchor=(0, 0), borderType=cv2.BORDER_CONSTANT)
        badsum = badsum[:res.shape[0], :res.shape[1]]
        res[badsum > 0] = np.inf
        if not np.isfinite(res).any():
            R *= 2; continue
        # pick among the few best matches for a less repetitive look
        flat = res.ravel(); k = min(3, np.isfinite(flat).sum())
        idx = np.argpartition(flat, k - 1)[:k]
        j = idx[rng.integers(k)] if flat[idx].max() < flat[idx].min() * 1.6 + 1 else idx[np.argmin(flat[idx])]
        by, bx = np.unravel_index(j, res.shape)
        src = img[sy0 + by: sy0 + by + th, sx0 + bx: sx0 + bx + tw]
        u = ~known[y0:y1, x0:x1]
        img[y0:y1, x0:x1][u] = src[u]
        known[y0:y1, x0:x1] = True
    return np.clip(img, 0, 255).astype(np.uint8)

# ---- mask of everything to paint out (source pixel coordinates)
mask = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(mask)
d.rectangle((0, 0, 565, 150), fill=255)                 # HUD panel
d.ellipse((2, 2, 222, 222), fill=255)                   # HUD portrait
d.rectangle((1436, 14, 1646, 222), fill=255)            # minimap
d.ellipse((70, 636, 332, 898), fill=255)                # joystick
d.polygon([(770, 520), (800, 440), (850, 430), (895, 470), (900, 545), (880, 595), (770, 595), (760, 560)], fill=255)  # baked hero
m = np.array(mask)
m = cv2.dilate(m, np.ones((7, 7), np.uint8))
bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
out = patch_fill(bgr, m > 0)
# the action buttons sat on a busy corner: refill it from the woods just above it only, so it reads as forest edge
mb = Image.new('L', (W, H), 0); db = ImageDraw.Draw(mb)
for cx, cy, r in [(1342, 830, 76), (1432, 684, 78), (1590, 645, 80), (1548, 833, 112)]:
    db.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
db.polygon([(1290, 760), (1380, 600), (1672, 560), (1672, 941), (1260, 941)], fill=255)
hole2 = np.array(mb) > 0
allow = np.zeros((H, W), bool); allow[250:560, 1380:1672] = True
out = patch_fill(out, hole2, allow=allow)
town = Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB)).resize((1280, 720), Image.LANCZOS)
town.save(f'{OUT}/bg/town.jpg', quality=82, optimize=True)

# ---- portraits of the villagers for the conversation box
NPCS = {'pip': (488, 378, 585, 512), 'hood': (1118, 292, 1208, 412), 'mira': (1232, 432, 1332, 568), 'bram': (1100, 625, 1228, 770)}
for k, box in NPCS.items():
    pw = box[2] - box[0]
    im.crop((box[0] - 6, box[1] - 4, box[2] + 6, box[1] + pw + 12)).resize((120, 126), Image.LANCZOS).save(f'{OUT}/ui/npc_{k}.png', optimize=True)
print('town done')
