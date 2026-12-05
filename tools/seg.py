import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
def fg_mask(rgb, T=14, dark=70):
    a = rgb.astype(np.int32)
    lum = (a[...,0]*3+a[...,1]*6+a[...,2])//10
    d = np.zeros(lum.shape, np.int32)
    for ax in (0,1):
        for s in (1,-1):
            dd = np.abs(a - np.roll(a, s, axis=ax)).sum(-1)
            d = np.maximum(d, dd)
    edge = (d > T) | (lum < dark)
    lab, n = nd.label(~edge)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))) - {0}
    bg = np.isin(lab, list(border))
    # grow bg slightly into soft antialias? keep. fill holes in fg
    fg = ~bg
    fg = nd.binary_opening(fg, iterations=1)
    return fg
if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    T = int(sys.argv[3]) if len(sys.argv)>3 else 14
    im = Image.open(src).convert('RGB'); rgb = np.array(im)
    fg = fg_mask(rgb, T)
    vis = rgb.copy(); vis[~fg] = (255,0,255)
    Image.fromarray(vis).save(out)
