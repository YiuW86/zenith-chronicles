"""Writes the ComfyUI workflows in workflows/ (API format: File > Open / drag into ComfyUI, or POST to /prompt).

  zc_sheet_api.json          a NEW character in the game's style: style LoRA + OpenPose pose sheet
  zc_sheet_ref_api.json      the SAME character again (new animations, fixes): + IP-Adapter with a reference picture

Run: python3 tools/comfyui/make_workflows.py   (only needed after changing the settings below)
"""
import json, os

CKPT = 'Illustrious-XL-v1.0.safetensors'                 # models/checkpoints
LORA = 'zcstyle.safetensors'                             # models/loras   (trained with train/)
CNET = 'xinsir-controlnet-openpose-sdxl-1.0.safetensors' # models/controlnet
POSES = 'zc_hero_sheet.png'                              # input/  (tools/comfyui/poses/hero_sheet.png)
REF = 'zc_reference.png'                                 # input/  (a picture of the character to keep)

STYLE = ('zcstyle, sprite sheet, character sheet, animation frames, rows, multiple views, '
         'chibi, sprite, game sprite, thick dark outline, soft cel shading, painterly, full body, ')
CHAR = '1girl, solo, knight, silver hair, ponytail, red eyes, white armor, blue cape, spear'
BG = ', parchment background, simple background'
NEG = ('text, labels, letters, watermark, signature, logo, frame, border, grid, '
       'lowres, blurry, jpeg artifacts, bad anatomy, extra limbs, extra arms, missing limbs, fused bodies, cropped, '
       'realistic, 3d, photo, multiple girls, multiple boys, different characters')


def node(cls, title, **inputs):
    return {'class_type': cls, 'inputs': inputs, '_meta': {'title': title}}


def build(ref):
    g = {
        '1': node('CheckpointLoaderSimple', 'Base model (Illustrious-XL)', ckpt_name=CKPT),
        '2': node('LoraLoader', 'Style LoRA zcstyle', model=['1', 0], clip=['1', 1], lora_name=LORA,
                  strength_model=0.9, strength_clip=0.9),
        '3': node('CLIPTextEncode', 'Prompt (edit the character tags)', clip=['2', 1], text=STYLE + CHAR + BG),
        '4': node('CLIPTextEncode', 'Negative prompt', clip=['2', 1], text=NEG),
        '5': node('LoadImage', 'Pose sheet (OpenPose)', image=POSES),
        '6': node('ControlNetLoader', 'OpenPose ControlNet (SDXL)', control_net_name=CNET),
        '7': node('ControlNetApplyAdvanced', 'Apply poses', positive=['3', 0], negative=['4', 0], control_net=['6', 0],
                  image=['5', 0], strength=0.65, start_percent=0.0, end_percent=0.8, vae=['1', 2]),
        '8': node('EmptyLatentImage', 'Sheet size (= pose sheet size)', width=1536, height=1024, batch_size=1),
        '9': node('KSampler', 'Sampler', model=['2', 0], seed=1234, steps=30, cfg=6.0, sampler_name='euler_ancestral',
                  scheduler='normal', positive=['7', 0], negative=['7', 1], latent_image=['8', 0], denoise=1.0),
        '10': node('VAEDecode', 'Decode', samples=['9', 0], vae=['1', 2]),
        '11': node('SaveImage', 'Save sheet', images=['10', 0], filename_prefix='zc/sheet'),
    }
    if ref:
        g['12'] = node('LoadImage', 'Reference picture of the character', image=REF)
        g['13'] = node('IPAdapterUnifiedLoader', 'IP-Adapter loader', model=['2', 0], preset='PLUS (high strength)')
        g['14'] = node('IPAdapterAdvanced', 'Keep the character (IP-Adapter)', model=['13', 0], ipadapter=['13', 1],
                       image=['12', 0], weight=0.6, weight_type='linear', combine_embeds='concat',
                       start_at=0.0, end_at=0.9, embeds_scaling='V only')
        g['9']['inputs']['model'] = ['14', 0]
        g['11']['inputs']['filename_prefix'] = 'zc/sheet_ref'
    return g


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    for fn, ref in (('zc_sheet_api.json', False), ('zc_sheet_ref_api.json', True)):
        p = os.path.join(here, 'workflows', fn)
        json.dump(build(ref), open(p, 'w'), indent=1)
        print('wrote', p)
