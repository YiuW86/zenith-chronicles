# ComfyUI kit: new sprite sheets in the Zenith Chronicles style

This kit makes new character sheets that look like the game's hand-painted ones. You need your own PC with an
NVIDIA graphics card (12 GB of VRAM or more for training, 8 GB or more for making pictures).

There are three steps:

1. **Teach the style.** Train a small add-on model (a *LoRA* called `zcstyle`) on the game's own sheets in `art/`.
   This is done once.
2. **Draw a sheet.** In ComfyUI, the style LoRA paints the character, and a fixed *pose sheet* (OpenPose stick
   figures) sets every frame's pose, size and place. That keeps the frames consistent.
   For more sheets of the same character, add a reference picture (IP-Adapter) so the character stays the same.
3. **Bring it into the game.** `import_sheet.py` cuts the frames out, scales them to the game's size and writes
   a game atlas.

| File | What it is |
|---|---|
| `make_dataset.py` | Builds the training pictures and captions from `art/*.png` into `build/lora/zcstyle/img/`. |
| `train/train_zcstyle.toml`, `train/dataset.toml` | Training settings for kohya **sd-scripts**. |
| `make_poses.py` → `poses/` | The pose sheets: `hero_sheet.png` (1536×1024, 4 rows × 12 cells), one strip per animation, and `layout.json` with every cell. |
| `make_workflows.py` → `workflows/` | The ComfyUI workflows: `zc_sheet_api.json` (a new character) and `zc_sheet_ref_api.json` (the same character again, with a reference picture). |
| `import_sheet.py` | Turns a finished sheet into `assets/sprites/<name>.png` + `.json`. |

> **Untested on a GPU.** These files were checked against the source code of ComfyUI, ComfyUI_IPAdapter_plus
> and sd-scripts (December 2026): node names, inputs and option names. `import_sheet.py` was tested on a
> mock sheet. The workflows were never run on a GPU, and the models and plugins change over time. If ComfyUI
> reports a missing node or a renamed input, update that node in the graph. Results depend on the seed, so
> expect to try a few seeds per sheet.

---

## 1. Install

1. **ComfyUI.** Use the ComfyUI Desktop installer from comfy.org, or clone https://github.com/comfyanonymous/ComfyUI
   and follow its README.
2. **ComfyUI-Manager**, then **ComfyUI_IPAdapter_plus** (by cubiq). Open *Manager → Custom Nodes Manager*,
   search "IPAdapter plus" and install it. This plugin is only needed for the reference-picture workflow.
3. **Models.** Put each model in the folder shown, under the exact file name shown, or change the name in the workflow:

| Model | Folder in `ComfyUI/models/` | File name the workflow uses | Where |
|---|---|---|---|
| Illustrious-XL v1.0 (SDXL anime base model) | `checkpoints/` | `Illustrious-XL-v1.0.safetensors` | huggingface.co/OnomaAIResearch/Illustrious-XL-v1.0 |
| OpenPose ControlNet for SDXL (xinsir) | `controlnet/` | `xinsir-controlnet-openpose-sdxl-1.0.safetensors` | huggingface.co/xinsir/controlnet-openpose-sdxl-1.0 (download `diffusion_pytorch_model.safetensors` and rename it) |
| IP-Adapter Plus SDXL | `ipadapter/` (create it) | `ip-adapter-plus_sdxl_vit-h.safetensors` | https://huggingface.co/h94/IP-Adapter/resolve/main/sdxl_models/ip-adapter-plus_sdxl_vit-h.safetensors |
| CLIP-ViT-H image encoder | `clip_vision/` | `CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors` | https://huggingface.co/h94/IP-Adapter/resolve/main/models/image_encoder/model.safetensors (rename after download) |
| your style LoRA | `loras/` | `zcstyle.safetensors` | step 2 below |

Other SDXL anime models also work, such as NoobAI-XL (eps version) or an Illustrious merge. Train the LoRA on
the same model you will use to make pictures.

## 2. Train the style LoRA (once)

Run these from the repository root:

```bash
pip install pillow numpy scipy
python3 tools/comfyui/make_dataset.py        # -> build/lora/zcstyle/img/  (~130 pictures + captions)
```

Install **kohya sd-scripts** (https://github.com/kohya-ss/sd-scripts) as its README describes: Python venv,
PyTorch with CUDA, `pip install -r requirements.txt`, `accelerate config`. Then:

1. In `tools/comfyui/train/train_zcstyle.toml`, set `pretrained_model_name_or_path` to your base model file.
2. Start the training:

```bash
accelerate launch --num_cpu_threads_per_process 1 <path-to>/sd-scripts/sdxl_train_network.py \
  --config_file tools/comfyui/train/train_zcstyle.toml
```

It runs about 2,600 steps, roughly 1–2 hours on an RTX 3090 or 4090. A file is saved every 2 epochs in
`build/lora/out/` (`zcstyle-000002.safetensors` … `zcstyle.safetensors`). Copy them to `ComfyUI/models/loras/`
and compare them: earlier epochs follow your prompt more freely, later ones copy the style more closely. Keep the
one that looks most like the game, and rename it `zcstyle.safetensors` or pick it in the LoRA node.

The training settings:

| Setting | Value |
|---|---|
| Network | SDXL LoRA, dim 32 / alpha 16, U-Net only |
| Optimizer | AdamW8bit, learning rate 1e-4, cosine schedule, min-SNR 5 |
| Length | 10 epochs × 2 repeats |
| Buckets | 512–1536 px, with no upscaling |

The captions start with the trigger word `zcstyle`, followed by Danbooru-style tags. Sheets that have printed
labels are tagged `text, labels`, so the negative prompt can remove the labels.

**Other trainers.** OneTrainer and ai-toolkit read the same picture + `.txt` pairs; use similar settings.

**Low VRAM (8–10 GB).** Lower `max_bucket_reso` to 1024 and add `fp8_base = true` under `[training]`.

## 3. Make a sheet in ComfyUI

1. Copy `tools/comfyui/poses/hero_sheet.png` to `ComfyUI/input/zc_hero_sheet.png`.
2. Drag `workflows/zc_sheet_api.json` onto ComfyUI, or open it with *Workflow → Open*.
3. In the node **Prompt (edit the character tags)**, keep the style part and replace the character part:

   ```
   zcstyle, sprite sheet, character sheet, animation frames, rows, multiple views, chibi, sprite, game sprite,
   thick dark outline, soft cel shading, painterly, full body,
   1girl, solo, knight, silver hair, ponytail, red eyes, white armor, blue cape, spear,
   parchment background, simple background
   ```

   Describe the character with Danbooru tags: hair, eyes, clothes, weapon. Keep `parchment background`, because
   the cutter is tuned for that background. The negative prompt already removes text and labels.
4. Press **Run** (Queue). Change the seed until a sheet looks right.

   | If | Then |
   |---|---|
   | The frames ignore the poses | Raise **Apply poses** strength (0.65 → 0.8). |
   | The style looks flat or stiff | Lower the strength or `end_percent`. |
   | Frames drift off-style | Raise the LoRA strength (0.9 → 1.0). |

**Same character again** (more animations, a fixed frame, a second outfit): use `workflows/zc_sheet_ref_api.json`.

- Put a clean picture of the character in `ComfyUI/input/zc_reference.png`, such as one idle frame or a portrait.
- IP-Adapter weight 0.6 keeps face and colours. Go higher (0.8) if the character changes. Go lower (0.4) if
  every frame copies the reference pose.

**One animation at a time.** The 6-cell strips (`poses/attack.png` …, 1536×384) can replace the full sheet:

- set the latent size to 1536×384;
- add `--layout attack` to the import command.

SDXL works less well at such a wide shape, so the full sheet is usually better.

**Fixing frames.** The best fix is usually another seed. Otherwise, inpaint the bad cells, keeping the pose sheet
connected.

## 4. Into the game

From the repository root:

```bash
python3 tools/comfyui/import_sheet.py ComfyUI/output/zc/sheet_00001_.png knight --match hero
```

- This writes `assets/sprites/knight.png` and `knight.json`, the same atlas format as the other characters.
- Check `build/comfyui/knight_preview.png`: every frame on one ground line, with its anchor marked by a red +.
- Animations are named like the heroes' (`idle walk run jump attack skill hurt death`), and `cast` becomes
  `skill`.

| Option | What it does |
|---|---|
| `--height 125` | The idle height in game pixels. The hero is 125, Lyra 147, Darius 128, Nyx 118. |
| `--match hero` | Pulls the colours toward an existing atlas, so the new sprite sits well beside the others. `--match-strength 0` turns it off. |
| `--only idle,walk` | Keeps only some animations. |
| `--rename` | Changes the animation names. |
| `--no-clip` | Keeps whole shapes. By default, figures that touch are split at the cell lines. |
| `--kind checker` | For a transparency-checkerboard background. |

The game loads an atlas only when a character or monster in `js/` uses it (`assets.js` loads `sheet:<name>`).
A new playable class or monster still needs its own code: stats, skills and AI.
