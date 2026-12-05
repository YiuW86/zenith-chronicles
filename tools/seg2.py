import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
def fg_color(rgb, D=55, T=40):
    """parchment: bg = border-connected pixels close to local bg color, walls = dark outlines."""
    sm = np.array(Image.fromarray(rgb).filter(ImageFilter.MedianFilter(5))).astype(np.int32)
    # local bg estimate: big median of the border pixels
    b = np.concatenate([sm[0], sm[-1], sm[:,0], sm[:,-1]])
    bgc = np.median(b, axis=0)
    dist = np.abs(sm - bgc).sum(-1)
    lum = (sm[...,0]*3+sm[...,1]*6+sm[...,2])//10
    sat = sm.max(-1)-sm.min(-1)
    passable = (dist < D) 
    lab, n = nd.label(passable)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))) - {0}
    bg = np.isin(lab, list(border))
    fg = ~bg
    fg = nd.binary_opening(fg, iterations=2)
    fg = nd.binary_fill_holes(fg) if False else fg
    # drop tiny specks
    lab2, n2 = nd.label(fg)
    if n2:
        sizes = nd.sum(fg, lab2, range(1, n2+1))
        keep = np.isin(lab2, [i+1 for i,s in enumerate(sizes) if s > 150])
        fg = keep
    return fg, bgc
