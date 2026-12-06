"""Kael's character-screen pieces (same layout as the other heroes' mock-ups).
usage: python3 tools/build_kael_ui.py art assets"""
import sys
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
cs = Image.open(f'{SRC}/kael_screen.png').convert('RGB')
cs.crop((300, 0, 962, 745)).resize((560, 630), Image.LANCZOS).save(f'{OUT}/ui/cs/kael_full.jpg', quality=84)
for r, (y0, y1) in enumerate([(393, 493), (503, 601)]):
    for k, (x0, x1) in enumerate([(1000, 1099), (1112, 1211), (1224, 1323)]):
        cs.crop((x0 + 8, y0 + 8, x1 - 8, y1 - 8)).save(f'{OUT}/ui/cs/keq{r * 3 + k}.png', optimize=True)
# skill art (square, without the name plate under it)
for k, x0 in enumerate([1021, 1180, 1337, 1492]):
    cs.crop((x0 + 12, 700, x0 + 110, 798)).resize((116, 116), Image.LANCZOS).save(f'{OUT}/ui/cs/ksk{k}.png', optimize=True)
cs.crop((302, 30, 952, 730)).resize((520, 560), Image.LANCZOS).save(f'{OUT}/ui/kael.jpg', quality=82)
print('kael ui done')
