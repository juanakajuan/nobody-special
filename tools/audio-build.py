#!/usr/bin/env python3
"""Turns audio-src/ (and a few synthesised voices) into public/audio/*.mp3 and src/audio/manifest.ts.

    python3 tools/audio-build.py            rebuild everything
    python3 tools/audio-build.py --check    only measure what is already in public/audio

Needs ffmpeg and numpy. No network. Same input, same output.
Each sample gets the same treatment: trim, high-pass, tune (instruments), normalise by role, limit, encode, decode, measure.
Sources that came back almost silent (kick, snare, hat, coin, tick) are replaced by synthesis.
"""
import re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT, MANIFEST = ROOT / 'audio-src', ROOT / 'public/audio', ROOT / 'src/audio/manifest.ts'
SR = 44100
rng = np.random.default_rng(1138)
TAU = 2 * np.pi

# Target loudness per role: the loudest 60 ms, K-weighted, in dBFS. Recipes in the game set the final balance.
ROLE_DB = {'impact': -12, 'soft': -16, 'sting': -13, 'ui': -17, 'note': -15, 'drum': -14, 'cymbal': -21}
CEILING = 10 ** (-2.0 / 20)


def ff(x, chain):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', chain, '-f', 'f32le', '-ac', '1', '-'],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)

def decode(path):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ar', str(SR), '-'], capture_output=True, check=True)
    ch = int(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=channels', '-of', 'csv=p=0', str(path)], capture_output=True, text=True).stdout.split()[0])
    s = np.frombuffer(r.stdout, np.float32).astype(np.float64).reshape(-1, ch)
    if ch == 2 and np.corrcoef(s[:, 0], s[:, 1])[0, 1] < 0.3:  # wide sources cancel when summed: keep the louder side
        return s[:, int(np.argmax((s ** 2).sum(0)))]
    return s.mean(1)

src = lambda name: decode(SRC / f'{name}.mp3')
db = lambda v: 20 * np.log10(max(float(v), 1e-9))
T = lambda sec: np.arange(int(sec * SR)) / SR
fit = lambda x, n: np.pad(x, (0, max(0, n - len(x))))[:n]
def mix(*parts):
    n = max(len(p) for p in parts)
    return sum(fit(p, n) for p in parts)
unit = lambda x: x / max(1e-9, np.abs(x).max())
late = lambda x, sec: np.concatenate([np.zeros(int(sec * SR)), x])

def trim(x, floor=-50, lead=0.0015):
    pk = np.abs(x).max()
    a = int(np.argmax(np.abs(x) > pk * 0.04))
    win = 441
    e = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, 'same'))
    loud = np.nonzero(e > pk * 10 ** (floor / 20))[0]
    return x[max(0, a - int(lead * SR)):loud[-1] + 1 if len(loud) else len(x)].copy()

def fade(x, i=0.001, o=0.02):
    x = x.copy(); a, b = max(1, int(i * SR)), max(1, min(len(x), int(o * SR)))
    x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x

def loud(x):
    k = ff(np.concatenate([x, np.zeros(4096)]), 'highshelf=f=1500:g=4:w=0.7,highpass=f=50')
    w = int(0.06 * SR)
    return db(np.sqrt(np.convolve(k ** 2, np.ones(w) / w, 'full').max()))

def limit(x):
    """Look-ahead limiter, so peaks are rounded and not cut."""
    g = np.minimum(1, CEILING / np.maximum(np.abs(x), 1e-9)); w = int(0.002 * SR)
    m = np.lib.stride_tricks.sliding_window_view(np.pad(g, (w, w), constant_values=1), 2 * w + 1).min(1)
    s = np.convolve(np.pad(m, (w // 2, w // 2), mode='edge'), np.ones(w // 2 * 2 + 1) / (w // 2 * 2 + 1), 'valid')
    return np.clip(x * s, -CEILING, CEILING)

# ---- pitch ---------------------------------------------------------------

def yin(x, lo=45, hi=1400, N=3072):
    L = SR // lo
    if len(x) < N + L: return 0.0, 1.0
    w = x[:N]; y = x[:N + L]; sq = np.cumsum(np.concatenate([[0], y ** 2]))
    M = 2 * (N + L); cross = np.fft.irfft(np.fft.rfft(y, M) * np.conj(np.fft.rfft(w, M)), M)[:L + 1]
    d = np.maximum(0, (w ** 2).sum() + sq[N:N + L + 1] - sq[:L + 1] - 2 * cross)
    c = np.ones(L + 1); c[1:] = d[1:] * np.arange(1, L + 1) / np.maximum(np.cumsum(d[1:]), 1e-12)
    a = SR // hi; t = next((t for t in range(a, L - 1) if c[t] < 0.12 and c[t] <= c[t + 1]), a + int(np.argmin(c[a:L])))
    y0, y1, y2 = c[t - 1], c[t], c[min(L, t + 1)]
    return SR / (t + (y0 - y2) / (2 * (y0 - 2 * y1 + y2) + 1e-12)), float(c[t])

midi = lambda f: 69 + 12 * np.log2(f / 440)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def track(x, **kw):
    """Pitch over time from confident frames only."""
    hop = 882; at, f = [], []
    for i in range(0, len(x) - 5000, hop):
        p, q = yin(x[i:], **kw)
        if q < 0.2: at.append(i); f.append(p)
    f = np.array(f); keep = np.abs(12 * np.log2(f / np.median(f))) < 1.5
    return np.array(at)[keep], f[keep]

def retune(x, target, flatten=False, **kw):
    """Resample so the measured pitch becomes exactly `target` (midi). `flatten` also removes drift."""
    at, f = track(x, **kw)
    n = np.arange(len(x)); f0 = np.interp(n, at, f) if flatten else np.full(len(x), np.median(f))
    phase = np.cumsum(f0) / SR
    t = np.arange(int(phase[-1] / hz(target) * SR)) / SR * hz(target)
    return np.interp(np.interp(t, phase, n), n, x), midi(float(np.median(f)))

# ---- synthesis -----------------------------------------------------------

noise = lambda sec: rng.standard_normal(int(sec * SR))
env = lambda t, a, d: np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)
def sweep(sec, f0, f1, tau):
    t = T(sec); return np.sin(TAU * np.cumsum(f1 + (f0 - f1) * np.exp(-t / tau)) / SR)
def modes(sec, fs, ds, gs):
    t = T(sec); return sum(g * np.sin(TAU * f * t + k) * np.exp(-t / d) for k, (f, d, g) in enumerate(zip(fs, ds, gs)))
def metal(sec, lo, hi, n, d):
    r = np.random.default_rng(7); fs = np.exp(r.uniform(np.log(lo), np.log(hi), n))
    return modes(sec, fs, d * (lo / fs) ** 0.35 * r.uniform(0.6, 1.4, n), r.uniform(0.4, 1, n)) / np.sqrt(n)

def pluck(note, sec, bright=0.62, pick=0.17, seed=3):
    """Karplus-Strong string, with a bridge pickup comb. Gives the sampled guitar its twang."""
    f = hz(note); p = int(SR / f); r = np.random.default_rng(seed)
    y = r.uniform(-1, 1, p); k = max(1, int(p * pick)); y = y - np.roll(y, k); y = bright * y + (1 - bright) * np.roll(y, 1)
    out = []
    for _ in range(int(sec * f) + 2):
        out.append(y); y = 0.9965 * (0.78 * y + 0.22 * np.roll(y, 1))
    x = np.concatenate(out); n = np.arange(len(x)); eff = p + 0.22  # the averaging filter adds 0.22 samples of delay
    return np.interp(np.arange(int(sec * SR)) * eff * f / SR, n, x)

def horn(env_hz, env_db, note, sec=1.42, bright=1.0):
    """Muted trumpet at any pitch, rebuilt from the spectral envelope measured in i_trumpet. Loops without a seam."""
    f = hz(note); cycles = round(f * 0.76); L = cycles / f; vib = 4 / L; a = 0.6
    t = T(a + L + 0.03); bend = -0.35 * np.exp(-t / 0.028); depth = 0.16 * np.clip((t - 0.22) / 0.3, 0, 1)
    ph = TAU * np.cumsum(f * 2 ** ((bend + depth * np.sin(TAU * vib * t)) / 12)) / SR
    x = np.zeros(len(t)); r = np.random.default_rng(note)
    for h in range(1, int(min(24, 9500 / f)) + 1):
        g = 10 ** (np.interp(h * f, env_hz, env_db) / 20) * bright ** (h - 1)
        bloom = 1 - np.exp(-t / (0.006 + 0.0035 * h))
        shimmer = 1 + 0.05 * np.sin(TAU * r.integers(1, 6) / L * t + r.uniform(0, TAU))
        x += g * bloom * shimmer * np.sin(h * ph + r.uniform(0, TAU))
    air = ff(noise(0.09), 'bandpass=f=1800:w=2:t=q') * np.exp(-T(0.09) / 0.02)
    return mix(unit(x), 0.12 * unit(air)), (a, a + L)

def envelope_of(x, f0):
    """Peak level at each harmonic of a steady note."""
    w = x[int(.05 * SR):int(.05 * SR) + 16384]; S = np.abs(np.fft.rfft(w * np.hanning(len(w)), 65536)); hs = np.arange(1, 25) * f0
    lv = [S[int(h * 0.98 * 65536 / SR):int(h * 1.02 * 65536 / SR) + 1].max() for h in hs]
    return hs, 20 * np.log10(np.array(lv) / max(lv))

# ---- the list ------------------------------------------------------------

samples = {}   # name -> dict(x, role, note, loop, hp, kbps)
measured = {}  # instrument -> measured pitch, for the log
def add(name, x, role, hp=35, note=None, loop=None, kbps=64, out=0.03, cut=True, eq=''):
    samples[name] = dict(x=x, role=role, hp=hp, note=note, loop=loop, kbps=kbps, out=out, cut=cut, eq=eq)

def onsets(x, rise=9, floor=-22, gap=0.11):
    h = 221; e = np.array([db(np.abs(x[i:i + h]).max()) for i in range(0, len(x) - h, h)]); at = [0]
    for i in range(6, len(e)):
        if e[i] > floor and e[i] - e[i - 6:i].min() > rise and (i * h - at[-1]) > gap * SR and e[i] >= e[i - 1]: at.append(i * h)
    return [max(0, a - 180) for a in at] + [len(x)]

def split(name, prefix, longest, role, hp, keep=None):
    x = src(name); cuts = onsets(x); parts = [trim(x[a:min(b, a + int(longest * SR))]) for a, b in zip(cuts, cuts[1:])]
    parts = [p for p in parts if len(p) > 0.05 * SR and db(np.abs(p).max()) > -20]
    for i, p in enumerate(parts if keep is None else [parts[k] for k in keep]): add(f'{prefix}{i + 1}', p, role, hp)
    print(f'split {name}: {len(parts)} parts of', ' '.join(f'{len(p) / SR:.2f}s' for p in parts))

def effects():
    split('pops', 'pop', 0.3, 'impact', 90, keep=(0, 1, 2, 3, 9))
    split('throws', 'throw', 0.3, 'soft', 120, keep=(1, 2, 3))
    hit = trim(src('hits'))[:int(0.42 * SR)]  # the source holds one hit, so the variations are made here
    t = np.arange(len(hit))
    add('hit1', hit, 'impact', 60)
    add('hit2', ff(np.interp(np.arange(0, len(hit), 0.8), t, hit), 'lowpass=f=5200') + 0, 'impact', 55)
    add('hit3', mix(np.interp(np.arange(0, len(hit), 1.22), t, hit), 0.5 * sweep(0.16, 190, 70, 0.03) * np.exp(-T(0.16) / 0.05)), 'impact', 60)
    sw = src('swipes'); add('swipe1', trim(sw[int(0.92 * SR):int(1.42 * SR)], floor=-34)[int(0.10 * SR):], 'soft', 300)
    s2 = sw[int(1.12 * SR):int(1.42 * SR)]; add('swipe2', np.interp(np.arange(0, len(s2), 1.3), np.arange(len(s2)), s2), 'soft', 300)
    crack = ff(noise(0.05), 'highpass=f=1800') * np.exp(-T(0.05) / 0.009)
    shine = metal(1.2, 2200, 9000, 26, 0.7) * np.minimum(1, T(1.2) / 0.05)
    add('reveal', mix(0.9 * unit(trim(src('reveal')) * np.exp(-np.arange(len(trim(src('reveal')))) / SR / 0.5)), 0.8 * unit(crack), 0.16 * unit(shine)), 'sting', 32, kbps=80)
    for name, role, hp, longest in [
        ('cover', 'soft', 60, .7), ('blown', 'sting', 70, .85), ('zap', 'impact', 180, .4), ('clang', 'impact', 200, .5), ('vines', 'soft', 180, .6),
        ('carcrash', 'impact', 45, 1.1), ('sonic', 'impact', 40, .5), ('laser', 'soft', 160, .8), ('ice', 'impact', 260, .7), ('chain', 'impact', 200, .55),
        ('meteor', 'impact', 45, 1.3), ('paper', 'soft', 200, .45), ('explosion', 'impact', 38, 1.3), ('smash', 'impact', 90, .7), ('levelup', 'sting', 90, 1.25),
        ('evolve', 'sting', 70, 2.1), ('bossin', 'sting', 30, 2.0), ('bossdown', 'sting', 36, 2.3), ('radio', 'soft', 250, .7),
        ('won', 'sting', 100, 1.1), ('lost', 'sting', 100, 1.0), ('hurt', 'impact', 55, .32), ('click', 'ui', 180, .15), ('confirm', 'ui', 200, .4), ('meow', 'soft', 250, .7),
        ('dawn', 'sting', 80, 3.0), ('defeat', 'sting', 40, 2.3), ('gulp', 'soft', 120, .4), ('magnet', 'soft', 300, .9), ('warn', 'sting', 120, .5), ('wind', 'soft', 90, .7),
    ]:
        add(name, trim(src(name))[:int(longest * SR)], role, hp, out=0.06, kbps=80 if name in ('bossdown', 'explosion', 'evolve') else 64)
    c = trim(src('chest'), floor=-75); e = np.sqrt(np.convolve(c ** 2, np.ones(2205) / 2205, 'same'))  # the glow after the latch is 30 dB down
    add('chest', c / (e + e.max() * 0.02) ** 0.75, 'sting', 140, out=0.4)
    samples['bossdown']['eq'] = 'lowpass=f=5000,'  # a wall of noise at source
    h = trim(src('heartbeat')); add('heart', mix(unit(h)[:int(.4 * SR)], 0.9 * sweep(0.22, 95, 48, 0.03) * np.exp(-T(0.22) / 0.07)), 'impact', 32, eq='lowpass=f=900,')
    # Replacements for sources that came back almost silent or without any decay.
    add('tick', modes(0.09, [1150, 2430, 3870, 6100], [.012, .009, .006, .003], [.7, 1, .7, .5]), 'ui', 400)
    add('coin', mix(modes(0.3, [2093, 3520, 5274, 7902], [.07, .1, .07, .04], [.5, 1, .6, .4]), late(modes(0.3, [2349, 3951, 5919, 8869], [.1, .14, .09, .05], [.5, 1, .6, .4]), 0.055)), 'ui', 800)
    add('gem', modes(0.26, [hz(88), 2 * hz(88), 2.76 * hz(88), 5.4 * hz(88)], [.07, .035, .025, .009], [1, .3, .22, .3]), 'ui', 500, note=88)
    add('stamp', mix(sweep(0.18, 150, 62, 0.02) * np.exp(-T(0.18) / 0.05), 0.35 * noise(0.03) * np.exp(-T(0.03) / 0.006)), 'ui', 50)

def instruments():
    x, m = retune(trim(src('i_bass')), 35, lo=45, hi=200); measured['i_bass'] = m
    warm = np.tanh(unit(x) * 3.2 + 0.25)  # overtones, so a phone speaker still gives the line
    body = 'lowshelf=f=95:g=-5,equalizer=f=750:t=q:w=0.8:g=9,lowpass=f=2600:p=1,'
    add('bass', warm, 'note', 38, note=35, eq=body)
    y = np.interp(np.arange(0, len(warm), 2 ** (10 / 12)), np.arange(len(warm)), warm); add('bass_hi', y, 'note', 45, note=45, eq='equalizer=f=750:t=q:w=0.8:g=6,lowpass=f=1800:p=1,')
    x, m = retune(trim(src('i_vibes')), 72); measured['i_vibes'] = m
    add('vibes', mix(unit(x), 0.13 * modes(0.4, [hz(72) * 3.98], [.09], [1])), 'note', 120, note=72)
    x, m = retune(trim(src('i_piano')), 60, hi=700); measured['i_piano'] = m
    add('keys', np.tanh(unit(x) * 1.7) + 0.25 * np.tanh(unit(x) * 3 + 0.5), 'note', 60, note=60)
    x, m = retune(trim(src('i_organ')), 60, hi=700); measured['i_organ'] = m
    p = SR / hz(60); a, n = int(0.35 * SR), int(round(160 * p)); xf = int(8 * p); w = np.linspace(0, 1, xf)
    loop = x[:a + n].copy(); loop[a + n - xf:] = loop[a + n - xf:] * np.cos(w * np.pi / 2) ** 2 + x[a - xf:a] * np.sin(w * np.pi / 2) ** 2
    add('organ', np.concatenate([loop, loop[a:a + 1400]]), 'note', 70, note=60, loop=(a / SR, (a + n) / SR), out=0.004, cut=False)
    x, m = retune(trim(src('i_guitar')), 52, hi=500); measured['i_guitar'] = m
    r = np.sqrt(np.convolve(x ** 2, np.ones(1764) / 1764, 'same')); steady = x / np.maximum(r, r.max() * 0.05) * np.exp(-np.arange(len(x)) / SR / 0.5)  # the mixer adds the tremolo, in time
    for name, note, g in [('guitar', 52, .55), ('guitar_hi', 64, .0)]:
        s = pluck(note, 1.3); add(name, mix(np.tanh(1.6 * unit(ff(s, 'highpass=f=140,equalizer=f=2300:t=q:w=1:g=5,lowpass=f=3600:p=2'))), g * unit(steady) if g else np.zeros(1)) * np.exp(-T(1.3) / 0.6), 'note', 90, note=note)
    x = trim(src('i_trumpet')); at, f = track(x, hi=700); measured['i_trumpet'] = midi(float(np.median(f)))
    flat, _ = retune(x, 61, flatten=True, hi=700); eh, ed = envelope_of(flat, hz(61))
    for note in (58, 64, 70, 76):
        y, lp = horn(eh, ed, note); add(f'horn{note}', y, 'note', 130, note=note, loop=lp, out=0.004, cut=False)
    x = trim(src('i_brass')); S = [yin(x[int(s * SR):], lo=60, hi=130)[0] for s in (.02, .05, .08)]; f = float(np.median(S)); measured['i_brass'] = midi(f)
    y = np.interp(np.arange(0, len(x), hz(43) / f), np.arange(len(x)), x); add('stab', y[:int(.5 * SR)], 'note', 60, note=43)
    x, m = retune(trim(src('i_bongo')), 64, hi=600); measured['i_bongo'] = m
    add('bongo', mix(unit(x), 0.25 * unit(ff(noise(.02), 'bandpass=f=2400:t=q:w=1')) * np.exp(-T(.02) / .004)), 'drum', 150)

def drums():
    n = lambda sec, chain, a, d: unit(ff(noise(sec), chain)) * env(T(sec), a, d)
    add('kick', mix(sweep(.3, 135, 50, .018) * np.exp(-T(.3) / .085), .25 * n(.02, 'lowpass=f=3500', .0005, .004)), 'drum', 34)
    add('snare', mix(modes(.2, [188, 331, 480], [.05, .035, .02], [1, .7, .3]), .8 * n(.24, 'highpass=f=1400,lowpass=f=9500', .0008, .06)), 'drum', 110)
    add('rim', mix(modes(.08, [830, 1740, 2610], [.014, .011, .006], [.8, 1, .5]), .2 * n(.01, 'highpass=f=2000', .0003, .002)), 'drum', 300)
    add('brush', n(.22, 'highpass=f=1500,lowpass=f=8000', .012, .05), 'drum', 500)
    add('swirl', unit(ff(noise(.5), 'highpass=f=2200,lowpass=f=7500')) * np.sin(np.pi * np.clip(T(.5) / .5, 0, 1)) ** 1.5, 'cymbal', 900, cut=False)
    add('hat', mix(.6 * unit(ff(metal(.1, 3500, 12000, 40, .05), 'highpass=f=6000')) * np.exp(-T(.1) / .022), .6 * n(.09, 'highpass=f=7500', .0005, .016)), 'cymbal', 3000, kbps=80)
    add('hat_open', mix(.7 * unit(ff(metal(.4, 3500, 12000, 40, .2), 'highpass=f=5500')) * np.exp(-T(.4) / .12), .6 * n(.36, 'highpass=f=7500', .001, .09)), 'cymbal', 2800, kbps=80)
    add('ride', mix(unit(ff(metal(1.0, 420, 9500, 60, 1.0), 'highpass=f=1500')) * np.exp(-T(1.0) / .34), .5 * modes(.05, [3300, 5100], [.008, .006], [1, .7])), 'cymbal', 500, kbps=80)
    add('crash', mix(unit(ff(metal(1.7, 500, 11000, 80, 1.2), 'highpass=f=1200')) * np.exp(-T(1.7) / .5), .7 * n(1.6, 'highpass=f=3500', .002, .35)), 'cymbal', 400, kbps=80)
    add('snap', mix(n(.03, 'bandpass=f=1500:t=q:w=1.5', .001, .006) * .4, late(n(.09, 'bandpass=f=2300:t=q:w=2.5', .0006, .013), .009), late(.12 * n(.16, 'bandpass=f=1900:t=q:w=1', .004, .04), .014)), 'drum', 500)
    add('shaker', n(.12, 'highpass=f=5200', .022, .022), 'cymbal', 2500)
    add('tamb', mix(n(.16, 'highpass=f=7000', .001, .03), .7 * unit(metal(.25, 5200, 11500, 14, .12))), 'cymbal', 3000, kbps=80)
    add('tom', mix(sweep(.34, 170, 98, .03) * np.exp(-T(.34) / .1), .12 * n(.02, 'lowpass=f=4000', .0005, .005)), 'drum', 55)

# ---- output --------------------------------------------------------------

def finish(s):
    x = s['x']
    if s['cut']: x = trim(x, floor=-46)
    x = ff(x, f"{s['eq']}highpass=f={s['hp']}:p=2")
    x = fade(x, 0.0008, min(s['out'], len(x) / SR / 3)) if s['loop'] is None else np.concatenate([x[:35] * np.linspace(0, 1, 35), x[35:]])
    x = x - x.mean() if s['loop'] is None else x
    return limit(x * 10 ** ((ROLE_DB[s['role']] - loud(x)) / 20))

def measure(name, role, path, note=None):
    x = decode(path); pk = np.abs(x).max(); S = np.abs(np.fft.rfft(x)); f = np.fft.rfftfreq(len(x), 1 / SR)
    first = np.argmax(np.abs(x) > pk * 0.05) / SR * 1000
    return dict(peak=db(pk), loud=loud(x), rms=db(np.sqrt((x ** 2).mean())), centroid=(S * f).sum() / S.sum(), lead=first, clipped=int((np.abs(x) >= 0.999).sum()), sec=len(x) / SR, kb=path.stat().st_size / 1024, role=role,
                cents=None if note is None or name == 'stab' or note > 80 else 100 * (midi(yin(x[int(.12 * SR):], hi=1200)[0]) - note))

def report(rows):
    total = sum(r['kb'] for r in rows.values()); bad = []
    print(f"{'name':10} {'role':7} {'sec':>5} {'KB':>5} {'peak':>6} {'loud':>6} {'rms':>6} {'centroid':>8} {'lead ms':>7}")
    for n, r in rows.items():
        print(f"{n:10} {r['role']:7} {r['sec']:5.2f} {r['kb']:5.1f} {r['peak']:6.1f} {r['loud']:6.1f} {r['rms']:6.1f} {r['centroid']:8.0f} {r['lead']:7.1f}" + ('' if r['cents'] is None else f"  tuned to {r['cents']:+.0f} cents"))
        if r['clipped'] or r['peak'] > -0.3: bad.append(f'{n}: peak {r["peak"]:.1f} dB')
        if r['role'] in ('impact', 'drum', 'ui', 'note') and r['lead'] > 10: bad.append(f'{n}: starts {r["lead"]:.0f} ms late')
    bad += [f'{n}: {r["cents"]:+.0f} cents out of tune' for n, r in rows.items() if r['cents'] is not None and abs(r['cents']) > 8]
    print(f'{len(rows)} files, {total:.0f} KB')
    if total > 1200: bad.append('over 1.2 MB')
    print('PROBLEMS: ' + '; '.join(bad) if bad else 'all checks pass'); return not bad

def main():
    if '--check' in sys.argv:
        found = re.findall(r"(\w+): \{ role: '(\w+)', sec: [\d.]+(?:, note: (\d+))?", MANIFEST.read_text())
        sys.exit(0 if report({n: measure(n, r, OUT / f'{n}.mp3', int(k) if k else None) for n, r, k in found}) else 1)
    effects(); instruments(); drums()
    print('measured pitch (midi): ' + ', '.join(f'{k} {v:.2f}' for k, v in measured.items()))
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*.mp3'): old.unlink()
    def make(item):
        name, s = item; x = finish(s); path = OUT / f'{name}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f"{s['kbps']}k", '-map_metadata', '-1', str(path)],
                       input=x.astype(np.float32).tobytes(), check=True)
        bits = [f"role: '{s['role']}'", f'sec: {len(x) / SR:.3f}']
        if s['note'] is not None: bits.append(f"note: {s['note']}")
        if s['loop'] is not None: bits.append(f"loop: [{s['loop'][0]:.6f}, {s['loop'][1]:.6f}]")
        return name, measure(name, s['role'], path, s['note']), f"  {name}: {{ {', '.join(bits)} }},"
    with ThreadPoolExecutor(6) as pool: done = list(pool.map(make, samples.items()))
    rows = {n: r for n, r, _ in done}; lines = [t for _, _, t in done]
    MANIFEST.write_text('/** Written by tools/audio-build.py. Do not edit. */\n'
        "export type SampleRole = 'impact' | 'soft' | 'sting' | 'ui' | 'note' | 'drum' | 'cymbal';\n"
        'export interface SampleInfo {\n  readonly role: SampleRole;\n  readonly sec: number;\n  /** Midi note the recording sounds at. */\n  readonly note?: number;\n'
        '  /** Seconds from the onset. The sample repeats this stretch without a seam. */\n  readonly loop?: readonly [number, number];\n}\n'
        'const defs = {\n' + '\n'.join(lines) + '\n} as const satisfies Record<string, SampleInfo>;\n\n'
        'export type SampleId = keyof typeof defs;\nexport const SAMPLES: Readonly<Record<SampleId, SampleInfo>> = defs;\n')
    sys.exit(0 if report(rows) else 1)

main()
