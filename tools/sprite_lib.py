"""Shared sprite-cutting helpers (used by build_lyra_frost.py).
Set sprite_lib.OUT and call load(name, erase=[boxes]) for each sheet before cutting."""
import json, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from seg import fg_mask as fg_edge
from seg2 import fg_color

OUT = 'assets'
imgs = {}
EDGE = {}
def load(name, src='art', erase=()):
    imgs[name] = np.array(Image.open(f'{src}/{name}.png').convert('RGB'))
    fg = fg_edge(imgs[name])
    for x0, y0, x1, y1 in erase: fg[y0:y1, x0:x1] = False   # labels on the sheet
    EDGE[name] = fg

def mask(rgb, method, D, box=None, sheet=None):
    if method == 'edge':
        x0, y0, x1, y1 = box; return EDGE[sheet][y0:y1, x0:x1]
    fg, _ = fg_color(rgb, D)
    return nd.binary_fill_holes(fg)

def cut(sheet, box, method='color', D=55, keep_main=False):
    x0,y0,x1,y1 = box
    rgb = imgs[sheet][y0:y1, x0:x1]
    fg = mask(rgb, method, D, box, sheet)
    if keep_main:
        lab, n = nd.label(fg)
        if n:
            sizes = nd.sum(fg, lab, range(1,n+1)); big = sizes.max()
            fg = np.isin(lab, [i+1 for i,s in enumerate(sizes) if s > big*0.04])
    return rgb, fg

def to_rgba(rgb, fg):
    ys, xs = np.where(fg)
    if len(ys)==0: return None
    a,b,c,d = ys.min(), ys.max()+1, xs.min(), xs.max()+1
    alpha = (fg*255).astype(np.uint8)
    # soften edge by 1px
    alpha = np.array(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(0.6)))
    alpha[~nd.binary_dilation(fg)] = 0
    rgba = np.dstack([rgb, alpha])[a:b, c:d]
    return Image.fromarray(rgba, 'RGBA')

def segments(fg, expected=None, gap=4, minw=18):
    cols = fg.sum(0) > 0
    runs=[]; start=None; lastOn=-99
    for i,v in enumerate(cols):
        if v:
            if start is None: start=i
            elif i-lastOn > gap: runs.append((start,lastOn+1)); start=i
            lastOn=i
    if start is not None: runs.append((start,lastOn+1))
    runs=[r for r in runs if r[1]-r[0]>=minw]
    if expected and len(runs)!=expected:
        W=fg.shape[1]; runs=[(int(W*k/expected), int(W*(k+1)/expected)) for k in range(expected)]
    return runs

def strip(sheet, box, n, method='color', D=55, anchor='head', gap=4):
    """Slice a row into n frames. Each connected shape goes to the frame its centre falls in,
    so a frame never carries slivers of its neighbours (and may extend past the slice line)."""
    rgb, fg = cut(sheet, box, method, D)
    lab, k = nd.label(fg)
    if not k: return []
    idx = list(range(1, k + 1))
    sizes = np.array(nd.sum(fg, lab, idx)); cents = nd.center_of_mass(fg, lab, idx)
    frames = []
    for (a, b) in segments(fg, n, gap):
        mine = [i + 1 for i in range(k) if a <= cents[i][1] < b]
        if not mine: continue
        big = max(sizes[m - 1] for m in mine)
        mine = [m for m in mine if sizes[m - 1] > max(60, big * 0.01)]
        sub = np.isin(lab, mine)
        ys, xs = np.where(sub)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        im = to_rgba(rgb, sub)
        if anchor == 'head':
            hh = y0 + int((y1 - y0) * 0.35)
            hy, hx = np.where(sub[y0:hh])
            ax = hx.mean() - x0
        else:
            ax = (x1 - x0) / 2
        frames.append((im, ax, y1 - y0))
    return frames

def single(sheet, box, D=55, method='color'):
    rgb, fg = cut(sheet, box, method, D, keep_main=True)
    im = to_rgba(rgb, fg)
    return [(im, im.width/2, im.height)]

def hue_shift(frames, target_h, sat_mul=1.0, val_mul=1.0):
    out=[]
    for im,ax,ay in frames:
        a = np.array(im).astype(np.float32)/255
        rgb = a[...,:3]
        mx = rgb.max(-1); mn = rgb.min(-1); d = mx-mn+1e-6
        # hue
        r,g,b = rgb[...,0],rgb[...,1],rgb[...,2]
        h = np.where(mx==r, ((g-b)/d)%6, np.where(mx==g, (b-r)/d+2, (r-g)/d+4))*60
        s = np.where(mx>0, d/(mx+1e-6), 0); v = mx
        blue = (h>170)&(h<250)&(s>0.15)
        h2 = np.where(blue, target_h, h); s2=np.where(blue, np.clip(s*sat_mul,0,1), s); v2=np.where(blue, np.clip(v*val_mul,0,1), v)
        c = v2*s2; x = c*(1-np.abs((h2/60)%2-1)); m = v2-c
        hi = (h2//60).astype(int)%6
        z=np.zeros_like(c)
        R=np.choose(hi,[c,x,z,z,x,c]); G=np.choose(hi,[x,c,c,x,z,z]); B=np.choose(hi,[z,z,x,c,c,x])
        o = np.dstack([R+m,G+m,B+m,a[...,3]])
        out.append((Image.fromarray((o*255).astype(np.uint8),'RGBA'),ax,ay))
    return out

def scale(frames, s):
    if s==1: return frames
    return [(im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))), Image.LANCZOS), ax*s, ay*s) for im,ax,ay in frames]

def pack(name, anims, maxw=2048):
    """anims: {anim: [(img, ax, ay)]} -> atlas png + json"""
    items=[]
    for an, fr in anims.items():
        for i,(im,ax,ay) in enumerate(fr): items.append((an,i,im,ax,ay))
    order = sorted(range(len(items)), key=lambda k: -items[k][2].height)
    x=y=rowh=0; pos={}; W=0
    for k in order:
        im=items[k][2]
        if x+im.width+2>maxw: x=0; y+=rowh+2; rowh=0
        pos[k]=(x,y); x+=im.width+2; rowh=max(rowh,im.height); W=max(W,x)
    H=y+rowh
    atlas=Image.new('RGBA',(W,H),(0,0,0,0))
    meta={'anims':{}}
    for k,(an,i,im,ax,ay) in enumerate(items):
        px,py=pos[k]; atlas.paste(im,(px,py))
        meta['anims'].setdefault(an,[]).append([int(px),int(py),int(im.width),int(im.height),round(float(ax),1),round(float(ay),1)])
    atlas.save(f'{OUT}/sprites/{name}.png', optimize=True)
    json.dump(meta, open(f'{OUT}/sprites/{name}.json','w'), separators=(',',':'))
    print(name, atlas.size, os.path.getsize(f'{OUT}/sprites/{name}.png')//1024,'KB')

