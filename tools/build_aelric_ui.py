"""Aelric's character-screen pieces (same layout as Zen's and Lyra's mock-ups).
usage: python3 tools/build_aelric_ui.py art assets"""
import sys
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
cs = Image.open(f'{SRC}/aelric_screen.png').convert('RGB')
cs.crop((290, 0, 965, 760)).resize((560, 630), Image.LANCZOS).save(f'{OUT}/ui/cs/aelric_full.jpg', quality=84)
for r, (y0, y1) in enumerate([(400, 502), (510, 612)]):
    for k, (x0, x1) in enumerate([(993, 1094), (1106, 1207), (1218, 1319)]):
        cs.crop((x0 + 8, y0 + 8, x1 - 8, y1 - 8)).save(f'{OUT}/ui/cs/aeq{r * 3 + k}.png', optimize=True)
for k, (x0, x1) in enumerate([(1013, 1141), (1170, 1298), (1326, 1454), (1482, 1610)]):
    cs.crop((x0 + 13, 712, x1 - 13, 814)).resize((116, 116), Image.LANCZOS).save(f'{OUT}/ui/cs/ask{k}.png', optimize=True)   # square: no stretching
cs.crop((300, 40, 950, 740)).resize((520, 560), Image.LANCZOS).save(f'{OUT}/ui/aelric.jpg', quality=82)
print('aelric ui done')
