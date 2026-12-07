"""Turn a sprite sheet made in ComfyUI (with a pose sheet from make_poses.py) into a game atlas.

  python3 tools/comfyui/import_sheet.py  ComfyUI/output/zc/sheet_00001_.png  knight  --match hero

What it does:
  1. finds every animation frame by the cells of the pose sheet it was made with (poses/layout.json);
     figures that touch their neighbours (a sword or a cape reaching into the next cell) are split at the cell line;
  2. cuts each figure off the background with the same cutter as the hand-painted sheets (tools/cutter.py):
     soft edges, no light halo, enclosed background pockets removed;
  3. scales the frames to the game's sprite size (idle height --height, 125 px like the hero);
  4. optionally pulls the colours towards an existing atlas (--match hero), so the new sprite sits well
     beside the painted ones;
  5. writes assets/sprites/<name>.png + .json in the game's atlas format, and a preview with the anchors
     to build/comfyui/<name>_preview.png.

Animations are renamed for the heroes' conventions (cast -> skill, defeat -> death); change with --rename.
The game only uses a new atlas once a character or monster in js/ refers to it (assets.js loads 'sheet:<name>').
Needs Pillow, numpy, scipy. Run from the repository root.
"""
import argparse, json, os, shutil, sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import cutter  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))


def colour_match(frames, ref_png, strength):
    """Move the mean and spread of each colour channel of the painted pixels towards the reference atlas."""
    ref = np.asarray(Image.open(ref_png).convert('RGBA')).astype(np.float32)
    rp = ref[ref[..., 3] > 200][:, :3]
    px = np.concatenate([np.asarray(im).reshape(-1, 4) for im, _, _ in frames]).astype(np.float32)
    px = px[px[:, 3] > 200][:, :3]
    if not len(rp) or not len(px): return frames
    m0, s0 = px.mean(0), px.std(0) + 1e-3
    m1, s1 = rp.mean(0), rp.std(0) + 1e-3
    out = []
    for im, ax, ay in frames:
        a = np.asarray(im).astype(np.float32)
        c = (a[..., :3] - m0) / s0 * s1 + m1
        a[..., :3] = np.clip(a[..., :3] * (1 - strength) + c * strength, 0, 255)
        out.append((Image.fromarray(a.astype(np.uint8), 'RGBA'), ax, ay))
    return out


def preview(anims, path):
    pad = 10
    rows = [(k, v) for k, v in anims.items() if v]
    W = max(sum(im.width + pad for im, _, _ in v) for _, v in rows) + 90
    H = sum(max(im.height for im, _, _ in v) + 2 * pad for _, v in rows)
    sheet = Image.new('RGBA', (W, H), (70, 74, 82, 255))
    d = ImageDraw.Draw(sheet)
    y = 0
    for name, fr in rows:
        rh = max(im.height for im, _, _ in fr) + 2 * pad
        d.text((6, y + 6), name, fill=(255, 230, 160, 255))
        x = 86
        for im, ax, ay in fr:
            top = y + pad + (rh - 2 * pad - im.height)        # frames stand on one ground line
            sheet.alpha_composite(im, (x, top))
            gx, gy = x + ax, top + ay
            d.line((gx - 5, gy, gx + 5, gy), fill=(255, 60, 60, 255))
            d.line((gx, gy - 5, gx, gy + 5), fill=(255, 60, 60, 255))
            x += im.width + pad
        y += rh
    sheet.save(path)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('image', help='the sheet ComfyUI saved')
    p.add_argument('name', help='atlas name: assets/sprites/<name>.png/.json')
    p.add_argument('--layout', default='hero_sheet', help='pose sheet it was made with (poses/layout.json key)')
    p.add_argument('--height', type=float, default=125, help='idle frame height in the game, px (hero 125, lyra 147)')
    p.add_argument('--kind', default='parch', choices=['parch', 'checker', 'dark'], help='background (see tools/cutter.py)')
    p.add_argument('--anchor', default='head', choices=['head', 'feet', 'box'], help='x anchor of each frame')
    p.add_argument('--rename', default='cast=skill,defeat=death', help='old=new,... ("" for none)')
    p.add_argument('--no-clip', action='store_true',
                   help='keep whole shapes (default: figures that touch are split at the cell lines)')
    p.add_argument('--only', default='', help='comma list of animations to keep')
    p.add_argument('--match', default='', help='pull colours towards this atlas, e.g. hero')
    p.add_argument('--match-strength', type=float, default=0.5)
    p.add_argument('--out', default='assets', help='writes <out>/sprites/<name>.*')
    p.add_argument('--force', action='store_true', help='overwrite an existing atlas')
    a = p.parse_args()

    lay = json.load(open(os.path.join(HERE, 'poses', 'layout.json')))[a.layout]
    dst = os.path.join(a.out, 'sprites', a.name + '.png')
    if os.path.exists(dst) and not a.force:
        sys.exit(dst + ' exists: pick another name or add --force')

    # the cutter reads <src>/<name>.png
    work = os.path.join('build', 'comfyui'); src = os.path.join(work, 'src')
    os.makedirs(src, exist_ok=True)
    im = Image.open(a.image).convert('RGB')
    im.save(os.path.join(src, a.name + '.png'))
    W, H = im.size; fx, fy = W / lay['size'][0], H / lay['size'][1]
    if abs(fx / fy - 1) > 0.02:
        print('warning: the picture is %dx%d but the pose sheet is %dx%d (other proportions)' % (W, H, *lay['size']))
    cutter.Sheet(a.name, src=src, kind=a.kind)

    rename = dict(kv.split('=') for kv in a.rename.split(',') if '=' in kv)
    only = set(x for x in a.only.split(',') if x)
    anims = {}
    for anim, cells in lay['anims'].items():
        if only and anim not in only: continue
        cells = [[round(c[0] * fx), round(c[1] * fy), round(c[2] * fx), round(c[3] * fy)] for c in cells]
        box = (min(c[0] for c in cells), min(c[1] for c in cells), max(c[2] for c in cells), max(c[3] for c in cells))
        cuts = [c[0] for c in cells[1:]]
        fr = cutter.strip(a.name, box, len(cells), anchor=a.anchor, cuts=cuts, clip=not a.no_clip)
        if len(fr) < len(cells): print('%s: %d of %d frames found (empty cells?)' % (anim, len(fr), len(cells)))
        if fr: anims[rename.get(anim, anim)] = fr
    if not anims: sys.exit('no figures found: is the background plain? try --kind')

    base = anims.get('idle') or next(iter(anims.values()))
    s = a.height / float(np.median([im.height for im, _, _ in base]))
    anims = {k: cutter.scale(v, s) for k, v in anims.items()}
    if a.match:
        ref = os.path.join('assets', 'sprites', a.match + '.png')
        allf = [f for v in anims.values() for f in v]
        allf = colour_match(allf, ref, a.match_strength)
        i = 0
        for k in anims:
            n = len(anims[k]); anims[k] = allf[i:i + n]; i += n

    cutter.OUT = a.out
    os.makedirs(os.path.join(a.out, 'sprites'), exist_ok=True)
    cutter.pack(a.name, anims)
    pv = os.path.join(work, a.name + '_preview.png')
    preview(anims, pv)
    print('frames:', ', '.join('%s %d' % (k, len(v)) for k, v in anims.items()))
    print('scale %.3f  preview: %s' % (s, pv))
    shutil.rmtree(src, ignore_errors=True)


if __name__ == '__main__':
    if not os.path.isdir('assets'): sys.exit('run from the repository root')
    main()
