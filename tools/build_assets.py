import sys, json, os, colorsys
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from seg import fg_mask as fg_edge
from seg2 import fg_color

SRC = sys.argv[1]; OUT = sys.argv[2]
os.makedirs(OUT + '/sprites', exist_ok=True); os.makedirs(OUT + '/bg', exist_ok=True); os.makedirs(OUT + '/ui', exist_ok=True)
imgs = {n: np.array(Image.open(f'{SRC}/{n}.png').convert('RGB')) for n in ['hero','slimes','roster','dragon','buttons','charscreen','town','forest','temple']}

HERO_FG = fg_edge(imgs['hero'])
def mask(rgb, method, D, box=None):
    if method == 'edge':
        x0,y0,x1,y1 = box; return HERO_FG[y0:y1, x0:x1]
    fg, _ = fg_color(rgb, D)
    return nd.binary_fill_holes(fg)

def cut(sheet, box, method='color', D=55, keep_main=False):
    x0,y0,x1,y1 = box
    rgb = imgs[sheet][y0:y1, x0:x1]
    fg = mask(rgb, method, D, box)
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
    rgb, fg = cut(sheet, box, method, D)
    frames=[]
    for (a,b) in segments(fg, n, gap):
        sub = fg[:, a:b]
        # drop tiny components
        lab, k = nd.label(sub)
        if k:
            sizes = nd.sum(sub, lab, range(1,k+1)); big=sizes.max()
            sub = np.isin(lab, [i+1 for i,s in enumerate(sizes) if s > max(60, big*0.01)])
        ys, xs = np.where(sub)
        y0,y1,x0,x1 = ys.min(), ys.max()+1, xs.min(), xs.max()+1
        im = to_rgba(rgb[:, a:b], sub)
        # anchor: x = head centroid (top 35%) or bbox center, y = bottom
        if anchor=='head':
            hh = y0 + int((y1-y0)*0.35)
            hy, hx = np.where(sub[y0:hh])
            ax = hx.mean() - x0
        else:
            ax = (x1-x0)/2
        frames.append((im, ax, y1-y0))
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

# ---------------- HERO ----------------
E='edge'
hero = {
 'idle':  strip('hero',(25,50,680,208),5,E),
 'walk':  strip('hero',(700,50,1440,208),6,E),
 'run':   strip('hero',(10,255,690,408),5,E),
 'jump':  strip('hero',(730,262,1525,415),6,E),
 'attack':strip('hero',(15,468,995,618),6,E),
 'skill': strip('hero',(995,468,1535,632),3,E),
 'hurt':  strip('hero',(15,665,580,815),4,E),
 'death': strip('hero',(585,665,1010,815),3,E),
}
pack('hero', scale(hero['idle'],0.85) and {k: scale(v,0.85) for k,v in hero.items()})
pack('portraits', {'face': strip('hero',(1035,668,1530,815),4,E,anchor='box')})
fx = {
 'crescent': strip('hero',(20,860,205,1005),1,E,anchor='box'),
 'crescent2':strip('hero',(205,860,430,1005),1,E,anchor='box'),
 'spikes':   strip('hero',(430,860,555,1005),1,E,anchor='box'),
 'star':     strip('hero',(550,860,645,1005),1,E,anchor='box'),
 'swirl':    strip('hero',(645,860,840,1005),1,E,anchor='box'),
 'flame':    single('dragon',(1355,725,1535,830)),
 'splash':   single('slimes',(940,790,1100,950)),
 'blob':     single('slimes',(880,600,940,680)),
 'meteor':   single('dragon',(1395,860,1475,925),D=40),
}
pack('fx', fx)

# ---------------- SLIMES ----------------
sl = {
 'idle':  strip('slimes',(35,175,505,280),4,anchor='box'),
 'walk':  strip('slimes',(535,175,1005,290),4,anchor='box'),
 'jump':  strip('slimes',(35,350,595,490),5,anchor='box'),
 'hurt':  strip('slimes',(640,352,1045,480),3,anchor='box'),
 'defeat':strip('slimes',(1070,375,1505,485),3,anchor='box'),
}
sl = {k: scale(v,0.8) for k,v in sl.items()}
pack('slime_blue', sl)
pack('slime_green', {k: hue_shift(v, 95, 0.9, 0.9) for k,v in sl.items()})
pack('slime_purple', {k: hue_shift(v, 275, 0.8, 0.85) for k,v in sl.items()})

# ---------------- ROSTER (static monsters, per level) ----------------
R = lambda box, D=55: single('roster', box, D)
pack('mobs1', {
 'kingslime': R((350,135,445,250)),
 'wolf':      R((510,150,645,255)),
 'bee':       R((1160,140,1260,250)),
 'mushroom':  R((1165,470,1270,590),30),
})
pack('mobs2', {
 'skeleton': R((18,295,150,425),28),
 'archer':   R((145,295,255,425),28),
 'ghost':    R((378,295,495,425)),
 'bat':      R((135,475,265,590)),
 'golem':    R((1265,470,1400,590)),
})

# ---------------- DRAGON ----------------
dr = {
 'idle':  strip('dragon',(20,160,605,268),3,anchor='box'),
 'walk':  strip('dragon',(20,302,650,400),4,anchor='box'),
 'roar':  strip('dragon',(735,372,1525,508),5,anchor='box'),
 'claw':  strip('dragon',(15,710,780,828),5,anchor='box'),
 'fire':  strip('dragon',(780,715,1532,830),4,anchor='box'),
 'hurt':  strip('dragon',(15,872,468,990),3,anchor='box'),
 'defeat':strip('dragon',(478,880,912,992),3,anchor='box'),
 'meteor':strip('dragon',(922,874,1530,1002),4,anchor='box'),
}
pack('dragon', dr)

# ---------------- UI ----------------
def save_crop(sheet, box, path, size=None, q=None):
    im = Image.fromarray(imgs[sheet]).crop(box)
    if size: im = im.resize(size, Image.LANCZOS)
    if path.endswith('.jpg'): im.save(path, quality=q or 80, optimize=True, progressive=False)
    else: im.save(path, optimize=True)
def save_cut(sheet, box, path, D=55, size=None):
    rgb, fg = cut(sheet, box, 'color', D, keep_main=True)
    im = to_rgba(rgb, fg)
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(path, optimize=True)

save_crop('forest',(0,0,1672,941), f'{OUT}/bg/forest.jpg',(1280,720))
save_crop('temple',(0,0,1672,941), f'{OUT}/bg/temple.jpg',(1280,720))
save_crop('town',(560,0,1440,495), f'{OUT}/bg/title.jpg',(1280,720),q=75)
save_crop('charscreen',(300,40,950,740), f'{OUT}/ui/zen.jpg',(520,560),q=82)
names=['equipment','skills','stats','items','quests','options']
ys=[(140,258),(275,390),(410,525),(545,660),(680,795),(815,930)]
for n,(a,b) in zip(names,ys):
    save_cut('buttons',(140,a,670,b), f'{OUT}/ui/btn_{n}.png', size=(360,78))
    save_cut('buttons',(835,a,1420,b), f'{OUT}/ui/btn_{n}_on.png', size=(400,78))
# phone controller art (round buttons from the town mock-up)
for n,box in {'pad':(78,642,322,888),'atk':(1448,732,1648,932),'sk1':(1366,618,1500,750),'sk2':(1522,578,1660,712),'pot':(1280,768,1404,892)}.items():
    save_crop('town',box, f'{OUT}/ui/ctl_{n}.png')
for i,box in enumerate([(1013,726,1142,842),(1124,726,1252,842),(1235,726,1365,842),(1350,726,1480,842)]):
    pass
save_crop('charscreen',(1015,728,1138,842), f'{OUT}/ui/icon_slash.png',(96,88))
save_crop('charscreen',(1325,728,1448,842), f'{OUT}/ui/icon_power.png',(96,88))


# ---------------- jump / dash buttons for the phone (made from Zen's own frames) ----------------
from PIL import ImageDraw
def round_button(frame, path, lines=False, arrow=False):
    S = 200
    b = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(b)
    d.ellipse((4, 4, S - 4, S - 4), fill=(74, 66, 54, 255), outline=(200, 178, 130, 255), width=8)
    d.ellipse((18, 18, S - 18, S - 18), outline=(110, 98, 80, 255), width=3)
    im = frame[0]; k = 140 / max(im.width, im.height); im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    if lines:
        for y, w in ((80, 46), (104, 60), (128, 40)):
            d.line((26, y, 26 + w, y), fill=(240, 220, 170, 255), width=6)
    if arrow:
        d.polygon([(158, 40), (178, 70), (138, 70)], fill=(250, 214, 110, 255)); d.rectangle((152, 68, 164, 104), fill=(250, 214, 110, 255))
    b.alpha_composite(im, ((S - im.width) // 2 + (14 if lines else 0), (S - im.height) // 2 + 4))
    b.save(path, optimize=True)
round_button(hero['jump'][2], f'{OUT}/ui/ctl_jump.png', arrow=True)
round_button(hero['run'][1], f'{OUT}/ui/ctl_dash.png', lines=True)

# ---------------- tab buttons: clear the parchment corners ----------------
PARCH = np.array([250, 215, 165])
def clear_corners(path, ref=None, D=60):
    a = np.array(Image.open(path).convert('RGBA')).astype(np.int32); rgb = a[..., :3]
    if ref is None: ref = PARCH
    passable = (np.abs(rgb - ref).sum(-1) < D) | (a[..., 3] < 40)
    lab, _ = nd.label(passable)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge)); a[..., 3][bg] = 0
    soft = nd.binary_dilation(bg) & ~bg; a[..., 3][soft] = np.minimum(a[..., 3][soft], 150)
    Image.fromarray(a.astype(np.uint8), 'RGBA').save(path, optimize=True)
for n, (a_, b_) in zip(names, ys):
    clear_corners(f'{OUT}/ui/btn_{n}.png')
    crop = Image.fromarray(imgs['buttons']).crop((835, a_, 1420, b_)).resize((400, 78), Image.LANCZOS)
    crop.save(f'{OUT}/ui/btn_{n}_on.png')
    edge_px = np.array(crop)[:, list(range(3)) + list(range(397, 400))].reshape(-1, 3)
    clear_corners(f'{OUT}/ui/btn_{n}_on.png', ref=np.median(edge_px, axis=0), D=40)

# ---------------- character screen pieces (from the character screen mock-up) ----------------
os.makedirs(f'{OUT}/ui/cs', exist_ok=True)
cs = Image.fromarray(imgs['charscreen'])
for i, n in enumerate(['hp', 'mp', 'atk', 'def', 'spd']):
    cs.crop((994, 92 + i * 44, 1032, 130 + i * 44)).save(f'{OUT}/ui/cs/st_{n}.png', optimize=True)
for i, n in enumerate(['crit', 'acc', 'eva', 'resfire', 'resice']):
    cs.crop((1337, 92 + i * 44, 1375, 130 + i * 44)).save(f'{OUT}/ui/cs/st_{n}.png', optimize=True)
for r, (y0, y1) in enumerate([(414, 516), (525, 627)]):
    for k, (x0, x1) in enumerate([(993, 1094), (1103, 1204), (1213, 1314)]):
        cs.crop((x0 + 8, y0 + 8, x1 - 8, y1 - 8)).save(f'{OUT}/ui/cs/eq{r * 3 + k}.png', optimize=True)
for k, (x0, x1) in enumerate([(1013, 1141), (1168, 1296), (1323, 1451), (1478, 1606)]):
    cs.crop((x0, 725, x1, 838)).save(f'{OUT}/ui/cs/sk{k}.png', optimize=True)
cs.crop((1575, 15, 1658, 97)).save(f'{OUT}/ui/cs/close.png', optimize=True)
cs.crop((18, 12, 162, 152)).save(f'{OUT}/ui/cs/compass.png', optimize=True)
clear_corners(f'{OUT}/ui/cs/close.png', ref=np.array([240, 220, 190]), D=70)
clear_corners(f'{OUT}/ui/cs/compass.png', ref=np.array([240, 220, 190]), D=70)
cs.crop((290, 0, 965, 760)).resize((560, 630), Image.LANCZOS).save(f'{OUT}/ui/cs/zen_full.jpg', quality=84)

# ---------------- app icons for the phone gamepad (installable, full screen) ----------------
face = hero_face = Image.open(f'{OUT}/sprites/portraits.png')
pm = json.load(open(f'{OUT}/sprites/portraits.json'))['anims']['face'][0]
f0 = face.crop((pm[0], pm[1], pm[0] + pm[2], pm[1] + pm[3]))
for size in (192, 512):
    ic = Image.new('RGBA', (size, size), (42, 26, 12, 255))
    k = size * 0.9 / max(f0.size); ff = f0.resize((int(f0.width * k), int(f0.height * k)), Image.LANCZOS)
    ic.alpha_composite(ff, ((size - ff.width) // 2, size - ff.height))
    ic.convert('RGB').save(f'{OUT}/ui/icon-{size}.png', optimize=True)
print('ui done')
