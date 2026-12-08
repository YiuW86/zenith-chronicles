"""Sprite cutter v3: clean cut-outs from painted sprite sheets.

Two kinds of sheet:
  'parch'   – sprites painted on parchment (hero, lyra, aelric, slimes, dragon, ...)
  'checker' – sprites on a baked-in grey/white transparency checkerboard (plants, demons)

How a sheet is cut:
  1. a smooth background-colour image is estimated (parchment) or modelled (checker);
  2. a pixel is "background-like" when it is the background colour or a darker shade of it
     (soft ground shadows), or – on checker sheets – unsaturated and light;
  3. background = background-like pixels connected to the sheet border, plus enclosed pockets
     (the gaps between arms, legs and weapons) that look like background, not like a light sprite part;
  4. edge pixels get a soft alpha from their distance to the background colour, and their colour is
     un-mixed from the background (no light halo around the dark outline);
  5. frames are cut from rows by connected shape, each shape going to the frame its centre falls in.
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

OUT = 'assets'
SHEETS = {}


def masked_blur(img, m, sigma):
    m = m.astype(np.float32)
    num = np.dstack([nd.gaussian_filter(img[..., c] * m, sigma) for c in range(3)])
    den = nd.gaussian_filter(m, sigma)[..., None]
    return num / np.maximum(den, 1e-3)


class Sheet:
    def __init__(self, name, src='art', kind='parch', erase=(), shadow=True, calm_t=14, edge_only=False, seal=0, pockets=True, dark_t=30):
        # seal: the background flood may not pass through openings narrower than about 2*seal+1 px
        #       (gaps in the outline of sprites with large parchment-coloured areas, like the dragon's belly)
        # pockets: also remove enclosed background-coloured areas
        self.name = name
        rgb = np.array(Image.open(f'{src}/{name}.png').convert('RGB'))
        self.rgb = rgb
        a = rgb.astype(np.float32)
        lum = a @ np.array([0.3, 0.59, 0.11], np.float32)
        sat = a.max(-1) - a.min(-1)
        H, W = lum.shape
        if kind == 'checker':
            v = np.clip(a.mean(-1), 226, 255)
            bg = np.dstack([v, v, v])
            like = (sat < 22) & (lum > 160)
        elif kind == 'dark':
            # smooth dark gradient: the background is whatever is smooth; sprites have black outlines,
            # effects glow (their glow fades into the background and gets a soft alpha, see soft=True)
            gy, gx = np.gradient(nd.gaussian_filter(lum, 1.2))
            calm = np.hypot(gx, gy) < 2.2
            bg = masked_blur(a, calm, 22)
            close = calm & (np.abs(a - bg).sum(-1) < 30)
            bg = masked_blur(a, close, 22)
            dist0 = np.abs(a - bg).sum(-1)
            like = (dist0 < dark_t) | (calm & (dist0 < dark_t * 1.8) & (lum < bg.mean(-1) + 40))
            bgs = bg.max(-1) - bg.min(-1)
            self.glowlike = calm & (lum > (bg @ np.array([0.3, 0.59, 0.11], np.float32)) + 30) & (lum > 95)
        else:
            gy, gx = np.gradient(nd.gaussian_filter(lum, 1.0))
            calm = (np.hypot(gx, gy) < 3.5) & (lum > 150) & (sat < 70)
            bg = masked_blur(a, calm, 18)
            # refine once with the pixels that match the first estimate
            close = calm & (np.abs(a - bg).sum(-1) < 24)
            bg = masked_blur(a, close, 18)
            bgs = bg.max(-1) - bg.min(-1)
            k = (a * bg).sum(-1) / np.maximum((bg * bg).sum(-1), 1)
            res = np.abs(a - bg * k[..., None]).sum(-1)
            like = (k > (0.55 if shadow else 0.9)) & (k < 1.07) & (res < (40 if shadow else 26))
            # pale ground ellipses (lighter than the parchment, same tint)
            like |= (k >= 1.07) & (k < 1.32) & (res < 16) & (sat < bgs + 8)
            # plus anything smooth and not dark: parchment stains and soft ground shadows
            # (every sprite has a dark outline, so the flood cannot leak inside)
            ai = rgb.astype(np.int32); d = np.zeros(lum.shape, np.int32)
            for ax_ in (0, 1):
                for s_ in (1, -1):
                    d = np.maximum(d, np.abs(ai - np.roll(ai, s_, axis=ax_)).sum(-1))
            like |= (d <= calm_t) & (lum > 95)
            if edge_only:   # white / pale sprites (wind spirits): only the outline separates them
                like = (d <= calm_t) & (lum > 95)
                shadow = False
            self.k, self.res, self.bgs = k, res, bgs
        for x0, y0, x1, y1 in erase: like[y0:y1, x0:x1] = True      # labels printed on the sheet
        flood = nd.binary_opening(like, iterations=seal) if seal else like
        lab, n = nd.label(flood)
        border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        border = border[border > 0]
        isbg = np.isin(lab, border)
        if seal:   # give back the rim the opening took off, but no further
            isbg = nd.binary_dilation(isbg, iterations=seal + 1, mask=like)
            lab, n = nd.label(like & ~isbg)
        for x0, y0, x1, y1 in erase: isbg[y0:y1, x0:x1] = True
        # enclosed pockets that are really background
        idx = np.arange(1, n + 1)
        size = nd.sum(np.ones_like(lum), lab, idx)
        if kind == 'checker':
            mean_l = nd.mean(lum, lab, idx); sd_l = nd.standard_deviation(lum, lab, idx)
            pocket = (size >= 30) & ((sd_l > 6.5) | ((mean_l > 236) & (size > 400)))
        elif kind == 'dark':
            dist = np.abs(a - bg).sum(-1)
            md = nd.mean(dist, lab, idx); sd_l = nd.standard_deviation(lum, lab, idx)
            pocket = (size >= 40) & (md < 16) & (sd_l < 6) & pockets
        else:
            dist = np.abs(a - bg).sum(-1)
            md = nd.mean(dist, lab, idx)
            msat = nd.mean(sat - bgs, lab, idx)
            pocket = (size >= 24) & (md < 20) & (np.abs(msat) < 12) & (not edge_only) & pockets
        isbg |= np.isin(lab, idx[pocket])
        if kind == 'parch' and shadow:
            # soft ground shadows with a hard rim: grow the background a few pixels into
            # shadow-coloured pixels (a darker / lighter shade of the parchment), stopping at outlines
            grow = (k > 0.45) & (k < 1.35) & (res < 36) & (lum > 90)
            isbg = nd.binary_dilation(isbg, iterations=8, mask=grow | isbg)
        if kind == 'checker':
            # grey ground shadows: grow into unsaturated mid-grey pixels, stopping at the dark outline
            isbg = nd.binary_dilation(isbg, iterations=6, mask=((sat < 18) & (lum > 85)) | isbg)
        fg = ~isbg
        fg = nd.binary_opening(fg, iterations=1)
        # drop dust specks
        lab2, n2 = nd.label(fg)
        if n2:
            s2 = nd.sum(fg, lab2, np.arange(1, n2 + 1))
            fg = np.isin(lab2, np.arange(1, n2 + 1)[s2 >= 22])
        # soft edge + colour un-mixing
        inner = nd.binary_erosion(fg, iterations=2)
        band = fg & ~inner
        dist = np.abs(a - bg).sum(-1)
        alpha = np.where(fg, 1.0, 0.0).astype(np.float32)
        alpha[band] = np.clip((dist[band] - 12) / 85.0, 0, 1)
        al = np.maximum(alpha, 1e-3)[..., None]
        un = np.clip(bg + (a - bg) / al, 0, 255)
        col = np.where(band[..., None], un, a)
        self.fg = fg
        self.alpha = alpha
        self.col = col.astype(np.uint8)
        # soft version for glowing effects: alpha from the distance to the background everywhere,
        # colour un-mixed from it, and the faint outer glow kept (it is not cut at the flood edge)
        if kind == 'dark':
            glow = (nd.binary_dilation(fg, iterations=10) & (dist > 14)) | fg
            sa = np.clip((dist - 14) / 150.0, 0, 1) ** 0.8
            sa = np.where(glow, sa, 0).astype(np.float32)
            sal = np.maximum(sa, 1e-3)[..., None]
            # the character itself stays solid: only smooth, brighter-than-background pixels are glow
            solid = fg & ~self.glowlike
            self.salpha = np.where(solid, alpha, sa).astype(np.float32)
            self.scol = np.where(solid[..., None], col, np.clip(bg + (a - bg) / sal, 0, 255)).astype(np.uint8)
            self.sfg = glow
        SHEETS[name] = self

    def rgba(self, m, box, soft=False):
        """RGBA image of mask m (local to box), cropped to its bounding box. Returns (img, (y0,x0)).
        soft: glowing effect on a dark sheet: soft alpha, including the glow around the mask"""
        x0, y0, x1, y1 = box
        if soft:
            m = nd.binary_dilation(m, iterations=10) & self.sfg[y0:y1, x0:x1]
        ys, xs = np.where(m)
        a, b, c, d = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        A = self.salpha if soft else self.alpha
        C = self.scol if soft else self.col
        al = (A[y0:y1, x0:x1] * m * 255).astype(np.uint8)
        im = np.dstack([C[y0:y1, x0:x1], al])[a:b, c:d]
        return Image.fromarray(im, 'RGBA'), (a, c)

    def debug(self, path):
        vis = self.rgb.copy()
        vis[~self.fg] = (255, 0, 255)
        Image.fromarray(vis).save(path)


def _runs(fg, n, gap=4, minw=14):
    """Column runs of a row of figures -> exactly n (start, end, split_left, split_right) when possible.
    Too many runs: the closest neighbours are merged. Too few (figures whose cloaks, hair or effects touch):
    the widest run is cut at the thinnest column between the figures (the valley of the column profile)."""
    prof = fg.sum(0).astype(np.float32)
    cols = prof > 0
    runs = []; start = None; last = -99
    for i, v in enumerate(cols):
        if v:
            if start is None: start = i
            elif i - last > gap: runs.append([start, last + 1, False, False]); start = i
            last = i
    if start is not None: runs.append([start, last + 1, False, False])
    runs = [r for r in runs if r[1] - r[0] >= minw]
    if n:
        while len(runs) > n:
            gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
            j = int(np.argmin(gaps)); runs[j:j + 2] = [[runs[j][0], runs[j + 1][1], runs[j][2], runs[j + 1][3]]]
        sm = nd.uniform_filter1d(prof, 9)
        while 0 < len(runs) < n:
            avg = sum(r[1] - r[0] for r in runs) / n
            j = max(range(len(runs)), key=lambda i: (runs[i][1] - runs[i][0]) / avg)
            a, b, sl, sr = runs[j]; w = b - a
            parts = max(2, int(round(w / avg)))
            want = a + w / parts; lo = int(max(a + 8, want - 0.35 * w / parts)); hi = int(min(b - 8, want + 0.35 * w / parts))
            if hi <= lo: break
            c = lo + int(np.argmin(sm[lo:hi]))
            runs[j:j + 1] = [[a, c, sl, True], [c, b, True, sr]]
    return runs


def strip(sheet, box, n, anchor='head', gap=4, cuts=None, minpart=0.012, soft=False, clip=False):
    """Slice a row (box) into n frames. cuts: optional explicit x positions (sheet coords) between frames."""
    S = SHEETS[sheet]
    x0, y0, x1, y1 = box
    fg = S.fg[y0:y1, x0:x1]
    lab, k = nd.label(fg)
    if not k: return []
    idx = np.arange(1, k + 1)
    sizes = np.array(nd.sum(fg, lab, idx)); cents = nd.center_of_mass(fg, lab, idx)
    H = fg.shape[0]
    def line(c):
        # a cut is a column, or a stepped line [(y_end, x), ...]: x holds for the rows above y_end (sheet coords)
        if not isinstance(c, (list, tuple)): return c - x0
        col = np.full((H, 1), c[-1][1] - x0)
        for ye, cx in reversed(c): col[:max(0, ye - y0)] = cx - x0
        return col
    if cuts:
        xs = [0] + [line(c) for c in cuts] + [x1 - x0]
        # clip: cut the pixels at the given lines (glows that join neighbouring frames)
        runs = [(xs[i], xs[i + 1], clip and i > 0, clip and i < len(xs) - 2) for i in range(len(xs) - 1)]
    else:
        runs = _runs(fg, n, gap)
    W = fg.shape[1]; colx = np.arange(W)[None, :]
    frames = []
    for (a, b, sl, sr) in runs:
        # whole parts whose centre is in the run; where the run was cut between touching figures,
        # the parts crossing the cut are clipped at that column
        am, bm = np.median(a), np.median(b)
        mine = [i for i in idx if am <= cents[i - 1][1] < bm]
        sub = np.isin(lab, mine)
        if sl or sr:
            cross = np.zeros_like(fg)
            for i in idx:
                if i in mine or sizes[i - 1] <= 400: continue
                xs_ = np.where(lab == i)[1]
                if xs_.min() < np.max(b) and xs_.max() >= np.min(a): cross |= lab == i
            sub = sub | cross
            if sl: sub &= colx >= a
            if sr: sub &= colx < b
        if not sub.any(): continue
        l2, k2 = nd.label(sub)
        s2 = np.array(nd.sum(sub, l2, np.arange(1, k2 + 1)))
        keep = np.arange(1, k2 + 1)[s2 >= max(22, s2.max() * minpart)]
        if sl or sr:   # small pieces lying against a cut belong to the neighbouring figure
            sl_, sr_ = nd.find_objects(l2), []
            for i, sl2 in enumerate(sl_):
                if sl2 is None: continue
                lo, hi = sl2[1].start, sl2[1].stop
                if s2[i] < s2.max() * 0.2 and ((sl and lo <= np.max(a)) or (sr and hi >= np.min(b))): sr_.append(i + 1)
            keep = np.array([k_ for k_ in keep if k_ not in sr_])
        if not len(keep): continue          # only specks in this frame
        sub = np.isin(l2, keep)
        im, (ty, tx) = S.rgba(sub, box, soft)
        if soft:
            sub2 = nd.binary_dilation(sub, iterations=10) & S.sfg[y0:y1, x0:x1]
            tx = np.where(sub2)[1].min(); ty = np.where(sub2)[0].min()
        ys, xs = np.where(sub)
        if anchor == 'head':
            # head = top 35% of the biggest shape (ignores sparks, '!' marks and stray leaves)
            main = keep[int(np.argmax(s2[keep - 1]))]
            my, mx = np.where(l2 == main)
            top = my.min(); hh = top + int((my.max() - top) * 0.35)
            sel = my < hh
            ax = mx[sel].mean() - tx
        elif anchor == 'feet':
            bot = ys.max(); sel = ys > bot - (bot - ys.min()) * 0.25
            ax = xs[sel].mean() - tx
        else:
            ax = im.width / 2
        frames.append((im, ax, (ys.max() + 1 - ty) if soft else im.height))
    return frames


def one(sheet, box, keep='all', anchor='box', soft=False):
    """A single sprite inside box. keep='main' keeps only the biggest shape (and ones close to its size)."""
    S = SHEETS[sheet]
    x0, y0, x1, y1 = box
    fg = S.fg[y0:y1, x0:x1].copy()
    if keep == 'main':
        lab, k = nd.label(fg)
        s = nd.sum(fg, lab, np.arange(1, k + 1))
        fg = np.isin(lab, np.arange(1, k + 1)[s >= s.max() * 0.05])
    im, _ = S.rgba(fg, box, soft)
    return [(im, im.width / 2, im.height)]


def scale(frames, s):
    if s == 1: return frames
    out = []
    for im, ax, ay in frames:
        # resize in premultiplied space so edges stay clean
        a = np.array(im).astype(np.float32)
        a[..., :3] *= a[..., 3:4] / 255
        p = Image.fromarray(a.astype(np.uint8), 'RGBA')
        w, h = max(1, round(im.width * s)), max(1, round(im.height * s))
        r = np.array(p.resize((w, h), Image.LANCZOS)).astype(np.float32)
        al = np.maximum(r[..., 3:4], 1)
        r[..., :3] = np.clip(r[..., :3] * 255 / al, 0, 255)
        out.append((Image.fromarray(r.astype(np.uint8), 'RGBA'), ax * s, ay * s))
    return out


def hue_shift(frames, target_h, sat_mul=1.0, val_mul=1.0):
    out = []
    for im, ax, ay in frames:
        a = np.array(im).astype(np.float32) / 255
        rgb = a[..., :3]
        mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn + 1e-6
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
        s = np.where(mx > 0, d / (mx + 1e-6), 0); v = mx
        blue = (h > 170) & (h < 250) & (s > 0.15)
        h2 = np.where(blue, target_h, h); s2 = np.where(blue, np.clip(s * sat_mul, 0, 1), s); v2 = np.where(blue, np.clip(v * val_mul, 0, 1), v)
        c = v2 * s2; x = c * (1 - np.abs((h2 / 60) % 2 - 1)); m = v2 - c
        hi = (h2 // 60).astype(int) % 6
        z = np.zeros_like(c)
        R = np.choose(hi, [c, x, z, z, x, c]); G = np.choose(hi, [x, c, c, x, z, z]); B = np.choose(hi, [z, z, x, c, c, x])
        o = np.dstack([R + m, G + m, B + m, a[..., 3]])
        out.append((Image.fromarray((o * 255).astype(np.uint8), 'RGBA'), ax, ay))
    return out


def pack(name, anims, maxw=2048):
    """anims: {anim: [(img, ax, ay)]} -> atlas png + json {anims:{name:[[sx,sy,w,h,ax,ay]...]}}"""
    items = []
    for an, fr in anims.items():
        for i, (im, ax, ay) in enumerate(fr): items.append((an, i, im, ax, ay))
    order = sorted(range(len(items)), key=lambda k: -items[k][2].height)
    x = y = rowh = 0; pos = {}; W = 0
    for k in order:
        im = items[k][2]
        if x + im.width + 2 > maxw: x = 0; y += rowh + 2; rowh = 0
        pos[k] = (x, y); x += im.width + 2; rowh = max(rowh, im.height); W = max(W, x)
    H = y + rowh
    atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    meta = {'anims': {}}
    for k, (an, i, im, ax, ay) in enumerate(items):
        px, py = pos[k]; atlas.paste(im, (px, py))
        meta['anims'].setdefault(an, []).append([int(px), int(py), int(im.width), int(im.height), round(float(ax), 1), round(float(ay), 1)])
    # fully transparent pixels: zero colour (smaller PNG, no fringes when filtered)
    arr = np.array(atlas); arr[arr[..., 3] == 0] = 0
    Image.fromarray(arr, 'RGBA').save(f'{OUT}/sprites/{name}.png', optimize=True)
    json.dump(meta, open(f'{OUT}/sprites/{name}.json', 'w'), separators=(',', ':'))
    print(name, atlas.size, os.path.getsize(f'{OUT}/sprites/{name}.png') // 1024, 'KB')
