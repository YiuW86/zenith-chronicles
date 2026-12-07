"""Music for the Violet Abyss (level 4). Needs ffmpeg.

  assets/music/violet_arch.mp3     – the level track (streamed, loops whole)
  assets/music/godless_arena.mp3   – the boss track (streamed: the ending after the Sorcerer falls, and the
                                     fallback when Web Audio is missing)
  assets/music/godless_loop.mp3    – mono, 0 s .. LOOP_B: decoded once with Web Audio so the boss fight loops
                                     without a gap (loopStart LOOP_A, loopEnd LOOP_B). The last 0.12 s before
                                     LOOP_B are cross-faded into the music just before LOOP_A, so the jump is seamless.

Loop points: 152 BPM; LOOP_A / LOOP_B are 48 bars apart and were picked where the spectrum before and after
both points matches best (tools: a band-energy similarity search). OUTRO is a 4-bar phrase into the climax ending.
These numbers are mirrored in js/music.js.
Run: python3 tools/build_music.py
"""
import subprocess
import numpy as np

SR = 44100
LOOP_A, LOOP_B, FADE = 19.46, 95.159, 0.12


def enc(src, dst, extra):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src] + extra + [dst], check=True)


enc('art/violet_arch.mp3', 'assets/music/violet_arch.mp3', ['-ac', '2', '-ar', str(SR), '-b:a', '112k'])
enc('art/godless_arena.mp3', 'assets/music/godless_arena.mp3', ['-ac', '2', '-ar', str(SR), '-b:a', '112k'])

raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'art/godless_arena.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                     check=True, capture_output=True).stdout
x = np.frombuffer(raw, np.float32).copy()
a, b, f = int(LOOP_A * SR), int(LOOP_B * SR), int(FADE * SR)
y = x[:b].copy()
t = np.linspace(0, np.pi / 2, f)
y[b - f:b] = x[b - f:b] * np.cos(t) + x[a - f:a] * np.sin(t)
y = np.concatenate([y, x[a:a + int(0.3 * SR)]])      # a little run-out past loopEnd (never heard when looping)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k',
                'assets/music/godless_loop.mp3'], input=y.astype(np.float32).tobytes(), check=True)
print('ok')
