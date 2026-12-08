"""Training images for the Zenith Chronicles style LoRA ("zcstyle"), made from the game's own sprite sheets.

For every painted sheet in art/ it writes:
  - the whole sheet (teaches the style AND the sheet layout: rows of animation frames, labels, palette swatches);
  - 768 px crops at full resolution (2-4 frames each: how a single sprite is painted);
  - 512 px crops at full resolution (close detail: outlines, faces, shading).
Each image gets a caption .txt (Danbooru-style tags, the form anime SDXL models such as Illustrious / NoobAI expect),
starting with the trigger word "zcstyle".

Output: build/lora/zcstyle/img/  (kohya sd-scripts / OneTrainer / ai-toolkit can all read image + .txt pairs)
Run:    python3 tools/comfyui/make_dataset.py            (from the repo root; needs Pillow + numpy)
"""
import os, sys, shutil
import numpy as np
from PIL import Image

OUT = 'build/lora/zcstyle/img'
TRIGGER = 'zcstyle'
STYLE = 'chibi, sprite, game sprite, thick dark outline, soft cel shading, painterly, full body'

# sheet -> (subject tags, background tags, has text labels)
SHEETS = {
    'hero':       ('1boy, solo, blonde hair, spiky hair, blue eyes, red scarf, red cape, black armor, gauntlets, boots, sword, blue slash effect',
                   'parchment background', True),
    'lyra':       ('1girl, solo, witch, purple witch hat, long purple hair, purple eyes, purple dress, purple cape, magic staff, purple magic, crystals',
                   'parchment background', True),
    'aelric':     ('1boy, solo, elf, pointy ears, blonde hair, green hood, green cloak, leather armor, bow, arrow, archer, quiver, green leaves effect',
                   'parchment background', True),
    'darius':     ('1boy, solo, dark purple hair, messy hair, purple eyes, crimson scarf, tattered crimson cape, dark armor, greatsword, purple flames, purple crystals',
                   'parchment background', True),
    'darius_moves': ('1boy, solo, dark purple hair, messy hair, purple eyes, crimson scarf, tattered crimson cape, dark armor, greatsword, purple slash effect, shadow aura',
                   'parchment background', True),
    'nyx':        ('1girl, solo, assassin, white hair, red eyes, dark red hood, crimson scarf, leather armor, twin daggers, purple smoke, purple slash effect',
                   'parchment background', True),
    'nyx_moves':  ('1girl, solo, assassin, white hair, red eyes, dark red hood, crimson scarf, leather armor, twin daggers, shadow clones, purple smoke',
                   'parchment background', True),
    'sorcerer':   ('1other, solo, dark sorcerer, hooded robe, faceless, glowing yellow eyes, purple robe, gold trim, staff, floating spellbook, purple magic, vortex, shadow ghosts',
                   'parchment background', True),
    'demons':     ('monster, no humans, red imp, demon, bat demon, minotaur brute, horns, purple eyeball orb, fireball',
                   'checkered background, transparent background', True),
    'dragon':     ('dragon, no humans, purple dragon, wings, horns, claws, fire breath, meteor, boss',
                   'parchment background', True),
    'frost_mobs': ('monster, no humans, ice golem, crystal golem, tornado, wind spirit, ice shards, ice crystals',
                   'blue background', False),
    'slimes':     ('slime, no humans, blue slime, green slime, purple slime, yellow slime, halo, water splash',
                   'parchment background', True),
    'plants':     ('plant monster, no humans, sprout, leaf, carnivorous plant, purple flower monster, cactus, poison',
                   'checkered background, transparent background', True),
    'roster':     ('monster, no humans, multiple monsters, slime, skeleton, ghost, wolf, beetle, crab, shark, mushroom, dragon, hooded sorcerer, character sheet',
                   'parchment background', True),
}


def busy(a):
    """How much is painted in a crop (edges), to skip crops that are mostly empty background."""
    g = a.astype(np.float32).mean(axis=2)
    return float(np.abs(np.diff(g, axis=0)).mean() + np.abs(np.diff(g, axis=1)).mean())


def caption(kind, subj, bg, text):
    parts = [TRIGGER]
    if kind == 'sheet':
        parts += ['sprite sheet', 'character sheet', 'animation frames', 'multiple views', 'rows', 'idle, walking, running, jumping, attacking, hurt, defeated']
    else:
        parts += ['multiple views', 'animation frames']
    parts += [STYLE, subj, bg]
    if text: parts.append('text, labels')
    return ', '.join(parts)


def main():
    if os.path.isdir(OUT): shutil.rmtree(OUT)
    os.makedirs(OUT)
    n = 0
    for name, (subj, bg, text) in SHEETS.items():
        src = f'art/{name}.png'
        if not os.path.exists(src): print('missing', src); continue
        im = Image.open(src).convert('RGB'); a = np.asarray(im)
        H, W = a.shape[:2]
        im.save(f'{OUT}/{name}_sheet.jpg', quality=95)
        open(f'{OUT}/{name}_sheet.txt', 'w').write(caption('sheet', subj, bg, text)); n += 1
        for size, kind in ((768, 'crop'), (512, 'detail')):
            cands = []
            for y in range(0, H - size + 1, size // 2):
                for x in range(0, W - size + 1, size // 2):
                    cands.append((busy(a[y:y + size, x:x + size]), x, y))
            cands.sort(reverse=True)
            keep = cands[:6 if size == 768 else 8]
            top = cands[0][0]
            for i, (b, x, y) in enumerate(keep):
                if b < top * 0.45: continue          # mostly background
                fn = f'{OUT}/{name}_{kind}{i}'
                im.crop((x, y, x + size, y + size)).save(fn + '.jpg', quality=95)
                open(fn + '.txt', 'w').write(caption(kind, subj, bg, text)); n += 1
    print(n, 'images ->', OUT)


if __name__ == '__main__':
    if not os.path.isdir('art'): sys.exit('run from the repository root')
    main()
