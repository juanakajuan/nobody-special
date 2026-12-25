#!/usr/bin/env python3
"""Loudness and balance of rendered WAVs. python3 tools/audio-measure.py <folder> [--pictures]"""
import re, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

def picture(m, path, wide=1200, tall=320):
    """Log-frequency spectrogram, 40 Hz at the bottom to 16 kHz at the top, 80 dB from black to white."""
    n = 4096; at = np.linspace(0, len(m) - n - 1, wide).astype(int); w = np.hanning(n)
    S = 20 * np.log10(np.abs(np.fft.rfft(np.stack([m[a:a + n] * w for a in at]), axis=1)).T + 1e-6)
    rows = np.clip((np.geomspace(40, 16000, tall) * n / 44100), 0, n // 2 - 1); lo = rows.astype(int); img = S[lo] * (1 - (rows - lo))[:, None] + S[lo + 1] * (rows - lo)[:, None]
    k = np.clip((img - img.max() + 80) / 80, 0, 1)[::-1]
    rgb = (np.stack([np.clip(k * 2.2 - .4, 0, 1), np.clip(k * 2 - .9, 0, 1), np.clip(np.where(k < .5, k * 1.4, 1.4 - k * 1.4 + np.clip(k * 4 - 3, 0, 1)), 0, 1)], -1) * 255).astype(np.uint8)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{wide}x{tall}', '-i', '-', '-frames:v', '1', str(path)], input=rgb.tobytes(), check=True)

def one(p):
    with wave.open(str(p)) as w: x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(p), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    tail = err[err.rindex('Summary'):]; lufs = float(re.search(r'I:\s+(-?[\d.]+)', tail)[1]); lra = float(re.search(r'LRA:\s+(-?[\d.]+)', tail)[1])
    m = x.mean(1); S = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / 44100); total = S[(f > 25)].sum()
    band = lambda a, b: 10 * np.log10(S[(f >= a) & (f < b)].sum() / total + 1e-12)
    pk = np.abs(x).max()
    if '--pictures' in sys.argv: picture(m, p.with_suffix('.png'))
    return f'{p.stem:16} {lufs:6.1f} LUFS  range {lra:4.1f}  peak {20 * np.log10(pk + 1e-9):5.1f} dB  clipped {(np.abs(x) > .999).sum():3}   sub {band(25, 120):5.1f}  low {band(120, 400):5.1f}  mid {band(400, 2000):5.1f}  high {band(2000, 6000):5.1f}  air {band(6000, 20000):5.1f}'

with ThreadPoolExecutor(6) as pool:
    for line in pool.map(one, sorted(Path(sys.argv[1]).glob('*.wav'))): print(line)
