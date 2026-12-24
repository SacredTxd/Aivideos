"""The sound of "The long walk": python3 dev/films/humans_score.py [music]
The music is written for this film. One tune, "the walkers", in D, that begins with a step up of a fifth: alone on the piano
in the cave, on two feet in the grass, for the whole orchestra along the line of mothers. Under it goes a walking pulse."""
import os
import sys

from score import *

m = marks('humans')
L, C, S = m['line'], m['cut'], m['stage']
at = lambda i: L[i][0]
end = lambda i: L[i][1]
SEC, title, credits = m['seconds'], m['title'], m['credits']
t = Track(SEC)

strings = t.part('strings', 48, gain=0.95, hall=0.42)
slow = t.part('slow', 49, gain=0.8, hall=0.45, pan=-0.1)
high = t.part('high', 48, gain=0.55, hall=0.5, pan=-0.25, low=300)
low = t.part('low', 43, gain=1.0, hall=0.25, pan=0.3)
celli = t.part('celli', 48, gain=0.75, hall=0.35, pan=0.3, high=3500)
cello = t.part('cello', 42, gain=0.95, hall=0.45, pan=0.15)
viola = t.part('viola', 41, gain=0.7, hall=0.45, pan=-0.2)
choir = t.part('choir', 52, gain=0.75, hall=0.55)
ooh = t.part('ooh', 53, gain=0.6, hall=0.6)
horn = t.part('horn', 60, gain=0.9, hall=0.5, pan=-0.35)
bones = t.part('bones', 57, gain=0.65, hall=0.4, pan=0.4, high=2600)
harp = t.part('harp', 46, gain=1.05, hall=0.45, pan=-0.4)
cel = t.part('cel', 8, gain=0.7, hall=0.55, pan=0.35)
piano = t.part('piano', 0, gain=0.95, hall=0.5, pan=-0.05, high=6500)
pizz = t.part('pizz', 45, gain=0.9, hall=0.4, pan=0.2)
wood = t.part('wood', 12, gain=0.7, hall=0.4, pan=0.3)
thumb = t.part('thumb', 108, gain=0.9, hall=0.35, pan=-0.25)
drum = t.part('drum', 116, gain=0.55, hall=0.4, pan=0.05, high=1800)
timp = t.part('timp', 47, gain=1.1, hall=0.45, pan=0.1)
pad = t.part('pad', 89, gain=0.55, hall=0.35)
flute = t.part('flute', 73, gain=0.6, hall=0.5, pan=-0.2)
clar = t.part('clar', 71, gain=0.65, hall=0.42, pan=0.18)
oboe = t.part('oboe', 68, gain=0.5, hall=0.5, pan=-0.1)

WIDE = {'D': 'D2 A2 D3 F#3 A3', 'Em': 'E2 B2 E3 G3 B3', 'G': 'G1 D2 G2 B2 D3 G3', 'A': 'A1 E2 A2 C#3 E3 A3', 'Bm': 'B1 F#2 B2 D3 F#3', 'F#m': 'F#2 C#3 F#3 A3 C#4', 'Dm': 'D2 A2 D3 F3 A3', 'Gm': 'G1 D2 G2 Bb2 D3 G3', 'Bb': 'Bb1 F2 Bb2 D3 F3', 'C': 'C2 G2 C3 E3 G3', 'Am': 'A1 E2 A2 C3 E3 A3', 'F': 'F2 C3 F3 A3 C4', 'Asus': 'A1 E2 A2 D3 E3 A3'}
HIGH = {'D': 'F#4 A4 D5', 'Em': 'G4 B4 E5', 'G': 'G4 B4 D5', 'A': 'E4 A4 C#5', 'Bm': 'F#4 B4 D5', 'F#m': 'F#4 A4 C#5'}
TUNE = ['D4:2 A4:2', 'G4:1 F#4:1 E4:2', 'G4:2 B4:2', 'A4:4', 'B4:2 D5:1 C#5:1', 'C#5:1 A4:3', 'B4:1 A4:1 G4:1 E4:1', 'D4:4']
HARM = ['D', 'Em', 'G', 'A', 'Bm', 'F#m', 'G', 'D']
BASS = ['D2', 'E2', 'G1', 'A1', 'B1', 'F#2', 'G1', 'D2']


def tune(part, t0, beat, bars, v, up=0):
    for i, b in enumerate(bars):
        part.tune(t0 + i * 4 * beat, beat, TUNE[b], v, up=up)


def hands(t0, bar, chords, v, steps=8, up=12, part=None):
    """the harp runs through each chord"""
    for i, c in enumerate(chords):
        ks = keys(WIDE[c])[-4:]
        run = ks + [k + 12 for k in ks[1:]]
        run = (run + run[-2:0:-1])[:steps]
        for j in range(steps):
            (part or harp).note(t0 + i * bar + j * bar / steps, bar / steps * 4, run[j % len(run)] + up - 12, v * (1.1 if j == 0 else 0.92))


def walk(t0, until, beat, chords, v=54, every=4, soft=1.0):
    """the pulse of two feet: a deep note and a light one, and a thumb piano that goes along"""
    i = 0
    x = t0
    while x < until - 0.05:
        c = keys(WIDE[chords[(i // every) % len(chords)]])
        root = c[0] + (12 if c[0] < 36 else 0)
        pizz.note(x, beat * 0.9, root if i % 2 == 0 else c[2], v if i % 2 == 0 else v * 0.86)
        drum.note(x, 0.5, 'D2' if i % 2 == 0 else 'A2', (40 if i % 2 == 0 else 30) * soft)
        up = [k + 12 for k in c[-3:]]
        thumb.note(x + beat / 2, 1.2, up[i % 3], v * 0.92)
        if i % 4 == 3:
            thumb.note(x + beat * 0.75, 1.0, up[(i + 1) % 3], v * 0.8)
        x += beat
        i += 1


# ---- sounds made from sine waves and noise ---------------------------------------------------------------------------------------
def shape(x, *points):
    return x * curve(len(x) / SR + 0.01, *points)[: len(x)]


def drop(f=900, seed=1):
    """a drop of water that falls into a pool in the cave"""
    u = np.arange(int(0.35 * SR)) / SR
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.55 * np.minimum(1, u / 0.06))) / SR
    return np.sin(ph) * np.exp(-u * 26) * np.minimum(1, u / 0.002) * 0.12


def crackle(seconds, rate=40, seed=16):
    """a fire: a low roar and many small snaps"""
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    x = np.zeros((n, 2))
    for i in r.integers(0, n - 2000, int(rate * seconds)):
        d = r.integers(120, 900)
        s = r.standard_normal(d) * np.exp(-np.arange(d) / (d / 5)) * r.uniform(0.1, 1) ** 2.5
        x[i:i + d, r.integers(0, 2)] += s
    x = band(x, 700, 8000)
    return x * 0.5 + noise(seconds, 60, 420, seed + 1) * wander(seconds, 2.2, seed + 2, 0.55, 1)[:, None] * 0.1


def chirps(seconds, n, seed, lo=2100, hi=5200):
    """small birds, each with a song of its own"""
    r = np.random.default_rng(seed)
    out = np.zeros((int(seconds * SR) + SR, 2))
    for _ in range(n):
        a = r.uniform(0, max(0.1, seconds - 1.6))
        f, kind, pan, g = r.uniform(lo, hi), r.integers(0, 3), r.uniform(0.1, 0.9), r.uniform(0.25, 1)
        for k in range(r.integers(2, 7)):
            d = r.uniform(0.05, 0.13)
            u = np.arange(int(d * SR)) / SR
            w = f * (1 + [0.22 * u / d, -0.25 * u / d, 0.09 * np.sin(2 * np.pi * 34 * u)][kind])
            x = np.sin(2 * np.pi * np.cumsum(w) / SR) * np.sin(np.pi * u / d) ** 1.4 * g
            i = int((a + k * d * 1.45) * SR)
            out[i:i + len(u), 0] += x * math.cos(pan * math.pi / 2)
            out[i:i + len(u), 1] += x * math.sin(pan * math.pi / 2)
    return out[: int(seconds * SR)] * 0.045


def insects(seconds, seed=14, rate=17, lo=4300, hi=5600):
    u = np.arange(int(seconds * SR)) / SR
    a = noise(seconds, lo, hi, seed) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rate * u)))[:, None] * (wander(seconds, 0.6, seed + 1) ** 2)[:, None]
    return a * 0.02


def hoot(f=260.0, n=4, seed=3):
    """a soft row of hoots, like those that apes use to keep in touch"""
    out = np.zeros(int((n * 0.42 + 0.6) * SR))
    r = np.random.default_rng(seed)
    for k in range(n):
        d = 0.24 + 0.03 * k
        u = np.arange(int(d * SR)) / SR
        w = f * (1 + 0.1 * k) * (0.86 + 0.2 * np.sin(np.pi * u / d))
        x = np.sin(2 * np.pi * np.cumsum(w) / SR) + 0.22 * np.sin(4 * np.pi * np.cumsum(w) / SR + 1)
        x += noise(d + 0.01, 200, 1100, seed + k, False)[: len(u)] * 0.12
        i = int((k * 0.42 + r.uniform(0, 0.04)) * SR)
        out[i:i + len(u)] += x * np.sin(np.pi * u / d) ** 1.2 * (0.6 + 0.12 * k)
    return out * 0.12


def knock(seed=1, f=1500, bright=1.0):
    """stone on stone"""
    u = np.arange(int(0.25 * SR)) / SR
    r = np.random.default_rng(seed)
    x = sum(np.sin(2 * np.pi * f * k * u + r.uniform(0, 6)) * np.exp(-u * d) * g for k, d, g in [(1, 60, 1), (1.63, 80, 0.7), (2.41, 110, 0.5), (3.3, 150, 0.3)])
    return (x * 0.5 * bright + noise(0.25, 900, 9000, seed, False)[: len(u)] * np.exp(-u * 130) * 0.6) * 0.32


def foot(seed=1, wet=False):
    """a bare foot on the ground"""
    u = np.arange(int(0.3 * SR)) / SR
    x = noise(0.31, 90, 1300 if wet else 800, seed, False)[: len(u)] * np.exp(-u * (17 if wet else 26)) * np.minimum(1, u / 0.01)
    return (x * 0.5 + np.sin(2 * np.pi * 70 * u) * np.exp(-u * 28) * 0.5) * 0.12


# ==== the hand on the rock ========================================================================================================
f0 = C['forest']
t.sound(0, fade(wind(f0 + 1, 11, 240, 0.08), 3, 2), 0.42, wet=0.3)
t.sound(0, fade(crackle(f0 + 1, 16, 12), 3, 2), 0.34, wet=0.15)
r = np.random.default_rng(3)
for x in [1.1, 3.4, 9.2, 15.0, 17.9, 21.3, 26.2, 30.0, 33.0]:
    t.sound(x + r.uniform(-0.2, 0.2), drop(r.uniform(700, 1300)), 1.1, r.uniform(-0.8, 0.8), 1.4)
low.note(0.6, 15.5, 'D2', 52)
low.note(at('a3') - 0.4, f0 - at('a3'), 'D2', 52)
low.swell((0, 0.2), (4, 0.5), (at('a4'), 0.5), (f0 - 0.5, 0.75), (title, 1), (title + 8, 0.7), (at('b1') + 3, 0.4), (C['tree'], 0.3))
pad.chord(1.2, 14.5, 'D3 A3', 44)
pad.chord(at('a3') - 0.5, f0 - at('a3'), 'D3 A3 E4', 46)
pad.swell((0, 0), (4, 0.6), (at('a3'), 0.7), (f0, 0.7), (C['ape'], 0.4))
piano.tune(1.2, 0.62, 'D4:2 A4:3', 50)
piano.tune(end('a1') + 0.1, 0.5, 'G4:1 F#4:1 E4:1', 42)
# the breath and the paint
a, b = m['sprayFrom'], m['sprayTo']
u = np.arange(int((b - a) * SR)) / SR
puff = 0.35 + 0.65 * np.clip((np.sin(u * 3.4 + 1.2) + 0.35) / 0.55, 0, 1)
t.sound(a, fade(noise(b - a, 900, 6000, 5) * puff[:, None], 0.25, 0.4), 0.05, 0.1, 0.35)
piano.tune(end('a2') + 0.2, 0.62, 'D4:1 A4:2', 46)
slow.bars(at('a3') - 0.3, 3.4, ['D3 A3 F#4', 'B2 F#3 D4', 'G2 D3 B3'], 54)
slow.swell((at('a3') - 0.4, 0.1), (at('a3') + 3, 0.6), (at('a4'), 0.5), (f0 - 1.2, 0.8), (f0 + 0.6, 0.3))
piano.tune(at('a3') + 3.5, 0.62, 'B4:2 D5:1 C#5:1 | A4:3', 40)
cello.tune(at('a4') - 0.7, 0.72, TUNE[0] + ' | ' + TUNE[1] + ' | G4:2', 58, up=-12)
cello.swell((at('a4') - 1, 0.4), (at('a4') + 3, 0.75), (f0, 0.4))
slow.bars(at('a4') - 0.5, 2.6, ['D3 F#3 A3', 'E3 G3 B3', 'G3 B3 D4', 'A2 E3 A3 D4'], 58)
t.sound(title - 2.4, cymbal(7, 2.4, 3), 0.42, 0.2)

# ==== the forest ==================================================================================================================
fo = C['tree'] - f0
t.sound(f0 - 0.6, fade(chirps(fo + 0.8, 46, 21, 1500, 4200), 1, 1), 0.75, wet=0.5)
t.sound(f0 - 0.6, fade(insects(fo + 0.8, 22), 1, 1), 0.8, wet=0.05)
t.sound(f0 - 0.6, fade(noise(fo + 0.8, 250, 1700, 23) * wander(fo + 0.8, 1.2, 24, 0.35, 1)[:, None], 1.5, 1.5), 0.013, wet=0.05)
b = (C['tree'] - 0.2 - title) / 32
bar = 4 * b
strings.bars(title, bar, [WIDE[c] for c in HARM], 78)
strings.swell((title - 0.2, 0.6), (title + 2, 1), (title + 6, 0.85), (at('b1') + 0.3, 0.45), (C['tree'] - 1.5, 0.45), (C['tree'], 0.15))
low.bars(title, bar, BASS, 74)
tune(horn, title, b, range(4), 82)
horn.swell((title, 0.9), (title + 6, 0.8), (at('b1'), 0.4))
tune(high, title, b, range(4), 72, up=12)
high.swell((title, 0.85), (title + 6, 0.8), (at('b1'), 0.4))
tune(flute, title + 4 * bar, b, [4, 5, 6, 7], 54, up=0)
choir.bars(title, bar, [HIGH[c] for c in HARM[:4]], 58)
choir.swell((title, 0.5), (title + 3, 0.85), (at('b1'), 0.2))
hands(title, bar, HARM, 50)
timp.note(title, 3, 'D2', 74)
t.sound(C['ape'] + 0.4, hoot(235, 4, 5), 0.8, -0.2, 0.9)
t.sound(end('b1') + 0.05, hoot(300, 3, 8), 0.45, 0.5, 1.2)

# ==== the family tree =============================================================================================================
T = S['tree']
tr, dry = C['tree'], C['dry']
pad.chord(tr, dry - tr, 'D3 A3', 46)
pad.swell((tr, 0.3), (tr + 3, 0.6), (dry - 1, 0.55), (dry, 0.2))
low.note(tr + 0.2, T['split'] - tr, 'D2', 50)
b = 0.3
wood.arp(tr + 0.4, T['split'], 'D4 A4 E5 A4', b, 40, 1.2)
cel.chord(T['split'], 4, 'A4 D5 A5', 56, 0.08)
t.sound(T['split'], glass(1174.7, 3), 0.9, 0, 0.8)
wood.arp(T['split'], T['cousins'], 'D4 F#4 A4 D5 A4 F#4', b, 42, 1.2)
clar.tune(T['split'] + 0.5, 0.52, 'F#4:1 G4:1 A4:2', 46)
horn.tune(T['us'], 0.6, 'D4:1 A4:3', 50)
horn.swell((T['us'], 0.5), (T['us'] + 2, 0.7), (T['cousins'], 0.3))
for x, k in [(T['chimps'], 'F#5'), (T['chimps'] + 1.1, 'A5'), (T['us'] + 1.3, 'D6')]:
    cel.note(x, 3, k, 48)
celli.bars(T['cousins'] - 0.2, (T['apes'] - T['cousins']) / 2, ['B2 F#3 D4', 'G2 D3 B3'], 52)
celli.swell((T['cousins'] - 0.3, 0.2), (T['cousins'] + 2, 0.6), (T['apes'], 0.6), (dry, 0.2))
wood.arp(T['cousins'], T['apes'], 'B3 F#4 D5 F#4', b, 36, 1.2)
strings.bars(T['apes'] - 0.2, (dry - T['apes']) / 3, [WIDE['D'], WIDE['G'], WIDE['D']], 62)
strings.swell((T['apes'] - 0.3, 0.2), (T['apes'] + 2, 0.75), (dry - 1, 0.6), (dry + 0.3, 0.1), (C['walkers'] - 1, 0.1))
hands(T['apes'], (dry - T['apes']) / 3, ['D', 'G', 'D'], 46)
for i, k in enumerate(['D5', 'A5', 'F#5', 'D6', 'A6']):
    cel.note(T['apes'] + 0.7 + i * 0.45, 3, k, 46)

# ==== the land dries, and two feet ================================================================================================
w0, ash0 = C['walkers'], C['ash']
t.sound(dry - 0.5, fade(wind(ash0 - dry + 1, 31, 360, 0.35), 1.5, 1.2), 0.75, wet=0.12)
t.sound(dry - 0.5, fade(chirps(5, 12, 32), 0.5, 3), 0.4, wet=0.5)
b = (w0 - dry) / 4
slow.bars(dry, b, [WIDE['Bm'], WIDE['Em'], WIDE['G'], WIDE['Asus']], 60)
slow.swell((dry - 0.1, 0.2), (dry + 3.5, 0.75), (w0 - 0.5, 0.6), (w0 + 1, 0.3))
low.bars(dry, b, ['B1', 'E2', 'G1', 'A1'], 56)
low.swell((dry, 0.4), (w0, 0.6), (ash0, 0.5))
cello.tune(dry + 0.4, b / 4, 'F#3:3 B3:1 | G3:4 | B3:3 A3:1 | E3:4', 56)
cello.swell((dry, 0.5), (dry + 4, 0.75), (w0, 0.4))
b = 0.56
walk(w0 + 0.1, ash0 - 0.4, b, ['D', 'Em', 'G', 'A'], 56)
clar.tune(w0 + 0.1 + 4 * b, b, 'D4:2 A4:2 | G4:1 F#4:1 E4:2 | G4:2 B4:1', 58)
celli.bars(w0 + 0.1, 4 * b, ['D3 A3', 'E3 B3', 'G2 D3', 'A2 E3'], 46)
celli.swell((w0, 0.2), (w0 + 4, 0.5), (ash0, 0.2))

# ==== the ash =====================================================================================================================
pr, lu = C['prints'], C['lucy']
rain = m['rain']
t.sound(ash0 - 0.6, fade(rumble(rain - ash0 + 3, 41, 110), 1.2, 2.5), 1.7, wet=0.1)
t.sound(ash0 + 0.5, boom(6, 48, 22, 42, 0.2), 0.5, wet=0.5)
t.sound(ash0 - 0.5, fade(wind(pr - ash0 + 2, 43, 260, 0.2), 1, 2), 0.7, wet=0.1)
rn = pr - rain + 1.6
t.sound(rain, fade(noise(rn, 1200, 9000, 44) * wander(rn, 2, 45, 0.7, 1)[:, None], 1.6, 2.2), 0.028, wet=0.15)
bones.bars(ash0 + 0.2, (C['feet'] - ash0) / 2, ['D2 A2 D3', 'Bb1 F2 Bb2'], 56)
bones.swell((ash0, 0.3), (ash0 + 3, 0.65), (C['feet'], 0.3), (pr, 0.1))
low.bars(ash0, (C['feet'] - ash0) / 2, ['D1', 'Bb1'], 62)
slow.chord(C['feet'], pr - C['feet'] + 1, 'D3 A3 E4', 50)
slow.swell((C['feet'], 0.2), (pr, 0.6), (pr + 1.5, 0.35), (lu, 0.4))
x = m['walk'] + 0.35
i = 0
while x < pr - 0.2:
    t.sound(x, foot(50 + i, True), 1.0, -0.15 + 0.1 * (i % 2), 0.25)
    x += 0.56
    i += 1
# the prints: the tune, as they were left, one step after another
b = 0.62
piano.tune(pr + 0.2, b, 'D4:1 A4:2 -:1 | G4:1 F#4:1 E4:2', 50)
pad.chord(pr, lu - pr, 'D3 A3 E4', 46)
pad.swell((pr, 0.3), (pr + 4, 0.6), (lu, 0.3))
piano.chord(m['ash']['toe'], 4, 'D4 A4 D5', 50, 0.05)
t.sound(m['ash']['toe'], glass(1760, 2.6), 0.75, 0.1, 0.8)
piano.chord(m['ash']['ape'] + 0.5, 4, 'B3 F#4 D5', 48, 0.05)
t.sound(m['ash']['ape'] + 0.5, glass(1480, 2.6), 0.75, -0.3, 0.8)
piano.tune(m['ash']['ape'] + 1.8, b, 'B4:1 D5:1 C#5:2', 42)

# ==== Lucy ========================================================================================================================
h0, cl, th, st = C['height'], C['climb'], C['third'], C['stones']
t.sound(lu - 0.4, fade(wind(h0 - lu + 1, 51, 380, 0.3), 0.8, 0.8), 0.6, wet=0.1)
t.sound(lu - 0.4, fade(insects(h0 - lu + 1, 52), 0.8, 0.8), 0.7, wet=0.05)
b = (h0 - 0.2 - lu) / 12
oboe.tune(lu + 0.1, b, 'D5:2 A5:2 | G5:1 F#5:1 E5:2 | F#5:4', 58)
oboe.swell((lu, 0.6), (lu + 4, 0.85), (h0 + 0.5, 0.3))
celli.bars(lu, 4 * b, ['D3 A3 F#4', 'E3 B3 G4', 'D3 A3 F#4'], 56)
celli.swell((lu - 0.1, 0.3), (lu + 3, 0.65), (h0, 0.4))
low.bars(lu, 4 * b, ['D2', 'E2', 'D2'], 50)
pizz.arp(h0 + 0.2, cl - 0.2, 'D3 A3 D4 A3 G2 D3 B3 D3', 0.3, 52, 1.1)
clar.tune(h0 + 0.8, 0.6, 'A4:1 B4:1 D5:2', 44)
cel.note(S['height']['line'] + 1.0, 3, 'D6', 52)
t.sound(cl - 0.3, fade(chirps(th - cl + 0.4, 14, 53, 1700, 4200), 0.4, 0.6), 0.55, wet=0.5)
t.sound(cl - 0.3, fade(noise(th - cl + 0.4, 400, 3000, 54) * wander(th - cl + 0.4, 1.6, 55, 0.2, 1)[:, None], 0.5, 0.7), 0.014, wet=0.1)
harp.arp(cl, th - 0.2, 'G3 D4 B4 D4 A3 E4 C#5 E4', 0.3, 46)
flute.tune(cl + 0.3, 0.6, 'B4:2 A4:1 G4:1 | A4:4', 52)
pad.chord(th, st - th, 'B2 F#3 D4', 48)
pad.swell((th, 0.3), (th + 3, 0.6), (st - 0.6, 0.4), (st, 0.1))
piano.tune(th + 0.6, 0.62, 'F#4:1 D5:3', 46)
low.note(th + 0.3, 3.8, 'B1', 52)
low.note(part2 := at('d3') + (end('d3') - at('d3')) * 0.55, st - part2, 'G1', 54)
slow.chord(part2 - 0.2, st - part2 + 0.8, 'G2 D3 B3 F#4', 52)
slow.swell((part2 - 0.3, 0.1), (st - 1, 0.65), (st + 0.4, 0.1))

# ==== the first tools =============================================================================================================
# the blows of the stone give the beat
q = 0.625
hits = [m['blows'] + 1.25 * (n + 0.8) for n in range(-1, 12)]
hits = [x for x in hits if st <= x < C['edge'] - 0.05]
for i, x in enumerate(hits):
    t.sound(x, knock(70 + i, 1350 + 130 * (i % 3)), 1.25, 0.05, 0.5)
g0 = hits[0]
t.sound(st - 0.4, fade(wind(C['route'] - st, 61, 380, 0.25), 1, 1.5), 0.5, wet=0.1)
wood.arp(g0, C['erectus'] - 0.3, 'D3 A3 D4 F#4 A3 D4 E4 A4', q / 2, lambda x: 40 + 10 * (x - g0) / (C['erectus'] - g0), 1.1)
pizz.arp(g0, C['erectus'] - 0.3, 'D2 D3 A2 D3', q, 56, 1)
drum.swell((0, 0.7), (g0, 0.7), (C['erectus'], 0.9), (C['line'], 0.8), (C['fly'], 1))
x = g0 + q
while x < C['erectus'] - 0.3:
    drum.note(x, 0.4, 'A2', 34)
    x += 2 * q
celli.bars(g0 + 4 * q, 4 * q, ['D3 A3', 'E3 B3', 'G2 D3', 'A2 E3', 'D3 A3'], 48)
celli.swell((g0 + 3 * q, 0.2), (C['edge'], 0.6), (C['erectus'], 0.4))
horn.tune(C['edge'] + 0.1, q, 'D4:1 A4:3', 48)
t.sound(C['edge'] + 0.6, glass(2349, 2), 0.6, 0.2, 0.7)
for k in range(3):
    x = m['boneHit'] + 1.25 * k
    if x < C['erectus'] - 0.1:
        t.sound(x, knock(90 + k, 620, 0.8), 1.3, 0, 0.4)
        drum.note(x, 0.6, 'D2', 60)

# ==== Homo erectus, on the way ====================================================================================================
er, ro, fi = C['erectus'], C['route'], C['fire']
b = 0.52
walk(er, ro - 0.2, b, ['D', 'Em', 'G', 'A'], 62, soft=1.2)
strings.bars(er, 4 * b, [WIDE[c] for c in ['D', 'Em', 'G', 'A']], 66)
strings.swell((er - 0.1, 0.35), (er + 4, 0.8), (ro - 0.3, 0.7), (ro + 1, 0.8), (fi - 1, 0.75), (fi, 0.2))
low.bars(er, 4 * b, BASS[:4], 62)
low.swell((er, 0.6), (ro, 0.75), (fi, 0.3))
tune(horn, er, b, range(4), 68)
horn.swell((er - 0.1, 0.6), (er + 4, 0.9), (ro, 0.7), (fi - 1, 0.8), (fi, 0.2))
b = (fi - ro - 0.3) / 12
strings.bars(ro, 4 * b, [WIDE['Bm'], WIDE['G'], WIDE['A']], 72)
low.bars(ro, 4 * b, ['B1', 'G1', 'A1'], 66)
tune(high, ro, b, [4], 66, up=12)
high.tune(ro + 4 * b, b, 'B5:2 D6:2 | C#6:3', 64)
high.swell((ro - 0.2, 0.4), (ro + 3, 0.85), (fi - 0.6, 0.6), (fi, 0.1))
harp.arp(ro, ro + 4 * b, 'B3 D4 F#4 B4 D5 F#5 B5 F#5 D5 B4', b / 2, 50)
harp.arp(ro + 4 * b, ro + 8 * b, 'G3 B3 D4 G4 B4 D5 G5 D5 B4 G4', b / 2, 52)
harp.arp(ro + 8 * b, ro + 12 * b, 'A3 C#4 E4 A4 C#5 E5 A5 C#6 E6 A6', b / 2, 54)
cel.note(end('e4') - 0.1, 4, 'A6', 54)

# ==== the fire ====================================================================================================================
li = C['line']
fd = li - fi
t.sound(fi - 0.5, fade(crackle(fd + 0.9, 42, 71), 1, 1.2), 0.75, wet=0.12)
t.sound(fi - 0.5, fade(insects(fd + 0.9, 72, 11, 3300, 4300), 1, 1.2), 0.7, wet=0.1)
b = fd / 6
FIRE = ['D3 A3 F#4', 'B2 F#3 D4', 'G2 D3 B3', 'D3 A3 F#4', 'G2 D3 B3', 'A2 E3 C#4']
slow.bars(fi, b, FIRE, 56)
slow.swell((fi - 0.1, 0.2), (fi + 4, 0.65), (li - 2, 0.6), (li + 0.3, 0.1))
low.bars(fi, b, ['D2', 'B1', 'G1', 'D2', 'G1', 'A1'], 46)
low.swell((fi, 0.4), (fi + 5, 0.5), (li, 0.3))
cello.tune(fi + 0.5, b / 4, 'D3:2 A3:2 | F#3:1 G3:1 F#3:2 | G3:2 B3:2 | A3:4 | B3:1 A3:1 G3:1 E3:1 | E3:3', 60)
cello.swell((fi, 0.5), (fi + 6, 0.8), (li, 0.3))
ooh.bars(fi + 2 * b, b, ['D4 G4', 'D4 F#4', 'D4 G4', 'E4 A4'], 52)
ooh.swell((fi + 2 * b, 0.1), (fi + 4 * b, 0.6), (li, 0.1))
harp.arp(fi + 0.2, li - 0.8, 'D4 A4 F#4 A4', b / 4, 34)

# ==== the line of mothers =========================================================================================================
mp, en, fl, se = C['map'], C['end'], C['fly'], C['select']
t.sound(li - 0.5, fade(wind(se - li + 1, 81, 380, 0.25), 1, 1), 0.5, wet=0.1)
b = (at('f2') - 0.4 - li) / 16
piano.tune(li + 0.3, b, ' | '.join(TUNE[:4]), 54)
harp.bars(li + 0.3, 4 * b, ['D3 A3', 'E3 B3', 'G3 D4', 'A3 E4'], 44)
slow.bars(li + 0.3 + 4 * b, 4 * b, ['E3 G3 B3', 'G3 B3 D4', 'A2 E3 C#4'], 48)
slow.swell((li, 0.2), (at('f2'), 0.6), (mp, 0.6), (mp + 0.5, 0.3), (en, 0.4))
f2 = at('f2') - 0.4
b = (mp - f2) / 4
strings.bars(f2, 2 * b, [WIDE['Bm'], WIDE['A']], 58)
strings.swell((f2 - 0.1, 0.3), (mp - 0.2, 0.75), (mp + 0.4, 0.4), (en, 0.5), (fl - 0.2, 0.55), (fl + 2, 1), (se - 1, 0.95), (se + 0.4, 0.1))
pizz.arp(mp, en - 0.1, 'G3 D4 B3 D4 A3 E4 C#4 E4', (en - mp) / 16, 50, 1.1)
strings.bars(mp, (en - mp) / 2, [WIDE['G'], WIDE['A']], 52)
cel.note(en - 0.7, 3, 'A5', 50)
celli.chord(en, fl - en, 'B2 F#3 D4', 54)
celli.swell((en - 0.1, 0.4), (en + 1.6, 0.6), (fl, 0.7), (se, 0.3))
low.chord(en, fl - en, 'B1', 58)
low.swell((en, 0.5), (fl, 0.8), (se - 0.5, 0.9), (se + 0.5, 0.2))
t.sound(en + 1.2, hoot(230, 3, 85), 0.5, 0.3, 0.6)
# along the line, back to the ape: everybody plays
b = (se + 0.1 - fl) / 16
t.sound(fl - 1.8, cymbal(6, 1.8, 86), 0.4, 0.2)
timp.note(fl, 3, 'D2', 74)
for bank, v in [(strings, 80)]:
    bank.bars(fl, 4 * b, [WIDE[c] for c in HARM[4:7] + ['D']], v)
low.bars(fl, 4 * b, BASS[4:8], 76)
tune(horn, fl, b, [4, 5, 6, 7], 82)
tune(high, fl, b, [4, 5, 6, 7], 74, up=12)
horn.swell((fl - 0.1, 0.7), (fl + 3, 1), (se - 0.6, 0.8), (se + 0.4, 0.1))
high.swell((fl - 0.1, 0.6), (fl + 3, 0.95), (se - 0.6, 0.7), (se + 0.4, 0.1))
choir.bars(fl, 4 * b, [HIGH[c] for c in HARM[4:7] + ['D']], 66)
choir.swell((fl - 0.1, 0.5), (fl + 3, 0.95), (se - 0.6, 0.7), (se + 0.4, 0.05))
walk(fl, se - 0.5, b, ['Bm', 'F#m', 'G', 'D'], 60, soft=1.3)
hands(fl, 4 * b, ['Bm', 'F#m', 'G', 'D'], 52)

# ==== natural selection ===========================================================================================================
br, pe = C['brains'], C['people']
g = S['select']['grow']
nm = S['select']['name']
pad.chord(se + 0.3, br - se, 'D3 A3', 48)
pad.swell((se, 0.2), (se + 3, 0.55), (br - 1, 0.6), (br, 0.2))
# one row of notes for each generation, and each a little higher
rows = 12
d = (nm + 0.6 - g) / rows
SC = keys('D4 E4 F#4 A4 B4 D5 E5 F#5 A5 B5 D6 E6 F#6')
for i in range(rows):
    for j in range(4):
        wood.note(g + i * d + j * d / 4, 0.5, SC[min(12, i // 2 + [0, 2, 1, 3][j] + (i % 2))], 42 + i * 1.6)
    if i % 2 == 0:
        pizz.note(g + i * d, d * 1.6, ['D3', 'G2', 'B2', 'A2', 'G2', 'A2'][i // 2], 52)
celli.bars(g, 4 * d, ['D3 A3', 'B2 F#3', 'G2 D3 B3'], 48)
strings.chord(nm - 0.05, br - nm - 0.1, WIDE['D'], 62)
strings.swell((nm - 0.2, 0.3), (nm + 1, 0.7), (br - 0.4, 0.4), (br, 0.1), (C['people'] - 0.3, 0.2))
cel.chord(nm, 4, 'D5 A5 D6', 52, 0.07)

# ==== the brain ===================================================================================================================
B = S['brains']
pad.chord(br, pe - br, 'B2 F#3', 46)
pad.swell((br, 0.3), (br + 4, 0.55), (pe, 0.3))
for x, c, l, k in [(B['lucy'], 'B3 F#4', 'B1', 740), (B['erectus'], 'G3 D4 B4', 'G1', 988), (B['us'], 'A3 E4 C#5 E5', 'A1', 1318.5)]:
    piano.chord(x + 0.1, 4, c, 52, 0.03)
    low.note(x, 3.2, l, 54)
    t.sound(x + 0.1, glass(k, 3), 0.7, 0, 0.8)
low.swell((br, 0.5), (pe, 0.6))
clar.tune(br + 0.5, 0.55, 'F#4:1 B4:2', 44)
slow.chord(B['us'] + 0.4, pe - B['us'], 'A2 E3 A3 D4', 54)
slow.swell((B['us'] + 0.3, 0.1), (pe - 0.8, 0.75), (pe + 0.5, 0.2))

# ==== our own kind, and the others ================================================================================================
fr, sa, me, al, wa = C['four'], C['sea'], C['meet'], C['alone'], C['wall']
F = S['four']
t.sound(pe - 0.4, fade(chirps(fr - pe + 0.4, 12, 91), 0.6, 0.6), 0.45, wet=0.5)
b = (fr - 0.1 - pe) / 16
strings.bars(pe, 4 * b, [WIDE[c] for c in HARM[:4]], 66)
strings.swell((pe - 0.1, 0.3), (pe + 3, 0.8), (fr - 0.6, 0.6), (fr + 0.2, 0.1))
low.bars(pe, 4 * b, BASS[:4], 58)
tune(viola, pe, b, range(4), 62)
tune(flute, pe, b, range(4), 58, up=12)
walk(pe, fr - 0.2, b, HARM[:4], 52, soft=0.9)
viola.swell((pe, 0.7), (fr, 0.6), (sa, 0.6))
# four voices, one for each kind of human, that make one chord
q = 0.5
low.chord(fr + 0.2, sa - fr - 0.3, 'D2', 48)
low.swell((fr, 0.4), (sa, 0.4), (sa + 3, 0.6), (me, 0.4))
VO = [(cello, 'D3', F['from'] + 0.3), (clar, 'A3', F['neander']), (viola, 'E4', F['denisovan']), (oboe, 'F#4', F['flores'])]
for p, k, x in VO:
    p.note(x, sa - x + 0.2, k, 56)
    cel.note(x, 3, key(k) + 24, 48)
cello.swell((fr, 0.3), (fr + 1.5, 0.7), (sa, 0.4), (me, 0.6))
clar.swell((F['neander'] - 0.1, 0.2), (F['neander'] + 1.5, 0.6), (sa, 0.3), (sa + 1, 0.6))
oboe.swell((F['flores'] - 0.1, 0.2), (F['flores'] + 1.5, 0.6), (sa, 0.3), (me, 0.6))

# ==== the low sea =================================================================================================================
sd = me - sa
t.sound(sa - 0.4, fade(noise(sd + 0.8, 150, 1400, 101) * wander(sd + 0.8, 0.42, 102, 0.15, 1)[:, None], 1.2, 1.5), 0.05, wet=0.2)
b = sd / 6
strings.bars(sa, b, [WIDE['Bm'], WIDE['G'], WIDE['D'], WIDE['G'], WIDE['A'], WIDE['D']], 62)
strings.swell((sa - 0.1, 0.2), (sa + 5, 0.75), (at('g4'), 0.55), (me - 2, 0.65), (me, 0.15))
low.bars(sa, b, ['B1', 'G1', 'D2', 'G1', 'A1', 'D2'], 58)
harp.arp(sa, sa + 2 * b, 'F#5 D5 B4 F#4 D4 B3 D4 F#4 B4 D5', 0.23, 46)
harp.arp(sa + 2 * b, sa + 4 * b, 'D4 F#4 A4 D5 A4 F#4', 0.3, 42)
harp.arp(sa + 4 * b, me - 0.3, 'A3 E4 A4 C#5 A4 E4', 0.3, 40)
horn.tune(sa + 1.8, b / 4, 'B3:2 D4:2 | B3:1 A3:1 B3:2 | D4:4', 54)
horn.swell((sa + 1, 0.4), (sa + 6, 0.75), (at('g4'), 0.4), (me, 0.2))
piano.tune(at('g4') + 0.1, 0.56, 'D5:1 A5:2', 50)
t.sound(S['four']['to'] + 8.2, glass(1174.7, 3), 0.7, 0, 0.8)

# ==== two kinds meet, and one is left =============================================================================================
t.sound(me - 0.5, fade(wind(wa - me + 0.8, 111, 340, 0.5), 1, 2), 0.95, wet=0.15)
b = (al - me) / 16
cello.tune(me + 0.1, b, 'D3:2 A3:2 | G3:1 F#3:1 E3:2 | G3:2 B3:2 | A3:4', 62)
oboe.tune(me + 0.1 + 2 * b, b, 'D5:2 A5:2 | G5:1 F#5:1 E5:2 | G5:2 F#5:4', 52)
slow.bars(me, 4 * b, ['D3 A3 F#4', 'E3 B3 G4', 'G2 D3 B3', 'A2 E3 C#4'], 52)
slow.swell((me - 0.1, 0.2), (me + 4, 0.65), (al, 0.4), (al + 1, 0.1))
A = S['alone']['out']
last = S['alone']['last']
# the same four voices; one after another falls silent
order = {'oboe': A[0], 'clar': A[1], 'viola': A[2]}
for p, k, x in [(oboe, 'F#4', order['oboe']), (clar, 'A3', order['clar']), (viola, 'E4', order['viola'])]:
    p.note(al + 0.1, x - al + 0.5, k, 56)
    p.swell((al, 0.3), (al + 0.9, 0.65), (x, 0.55), (x + 0.9, 0.0))
    t.sound(x + 0.1, glass({'F#4': 740, 'A3': 440, 'E4': 659.3}[k] * 2, 2.4), 0.5, 0.2, 0.9)
cello.note(al + 0.1, wa - al - 0.4, 'D3', 58)
cello.swell((al, 0.5), (last, 0.55), (wa - 0.8, 0.7), (wa, 0.1))
piano.note(last + 0.2, 4, 'A4', 40)

# ==== the hand once more ==========================================================================================================
hd = SEC - wa
t.sound(wa - 0.5, fade(crackle(hd, 16, 121), 1.5, 4), 0.3, wet=0.15)
for x in [wa + 0.7, wa + 4.6, wa + 9.5, wa + 14.8, wa + 18.9]:
    t.sound(x, drop(r.uniform(700, 1300)), 1.0, r.uniform(-0.8, 0.8), 1.4)
my, yo = m['many'], m['yours']
pad.chord(wa, my - wa + 0.4, 'D3 A3', 46)
pad.swell((wa, 0.2), (wa + 3, 0.6), (my, 0.5), (credits, 0.5))
piano.tune(wa + 0.7, 0.62, 'D4:2 A4:3', 50)
piano.tune(end('h1') + 0.1, 0.56, 'G4:1 F#4:1 E4:1', 42)
# hand by hand the wall fills, voice by voice the choir
b = (yo - my) / 5
CH = [('D3 A3', 'D4 F#4'), ('B2 F#3', 'D4 F#4 B4'), ('G2 D3', 'D4 G4 B4'), ('A2 E3', 'E4 A4 C#5'), ('D3 A3', 'F#4 A4 D5')]
for i, (lo_, hi_) in enumerate(CH):
    slow.chord(my + i * b, b * 1.12, lo_, 54)
    choir.chord(my + i * b, b * 1.12, hi_, 50 + 4 * i)
low.bars(my, b, ['D2', 'B1', 'G1', 'A1', 'D2'], 52)
low.swell((my, 0.4), (yo - 1.5, 0.7), (yo, 0.4), (credits - 1.4, 0.4))
slow.swell((my - 0.1, 0.2), (yo - 2, 0.7), (yo + 0.2, 0.2))
choir.swell((my - 0.1, 0.1), (yo - 2, 0.8), (yo + 0.3, 0.1))
q = np.random.default_rng(131)
for i in range(26):
    x = my + 0.3 + i * (yo - my - 1) / 26
    t.sound(x, glass(q.choice([587.3, 740, 880, 1174.7, 1480, 1760, 2349]), 1.8), 0.3 * q.uniform(0.5, 1), q.uniform(-0.8, 0.8), 0.8)
piano.tune(yo + 0.4, 0.66, 'D4:2 A4:2', 46)
pad.chord(yo, credits - yo - 0.6, 'G2 D3 A3', 44)
piano.tune(end('h3') + 0.3, 0.6, 'G4:1 F#4:1 E4:2', 44)

# the credits: the whole tune once more
c0 = credits - 1.0
b = (SEC - 2.4 - c0) / 32
bar = 4 * b
t.sound(c0 - 2.2, cymbal(6.5, 2.2, 33), 0.4, 0.2)
timp.note(c0, 3, 'D2', 74)
strings.bars(c0, bar, [WIDE[c] for c in HARM], 78)
strings.swell((c0 - 0.2, 0.6), (c0 + 2, 1), (SEC - 3, 0.9), (SEC - 0.3, 0))
low.bars(c0, bar, BASS, 74)
low.swell((c0, 0.9), (SEC - 3, 0.9), (SEC - 0.3, 0))
tune(horn, c0, b, range(8), 80)
tune(high, c0, b, range(8), 72, up=12)
choir.bars(c0, bar, [HIGH[c] for c in HARM], 62)
for p in (horn, high, choir):
    p.swell((c0 - 0.2, 0.7), (c0 + 3, 1), (SEC - 3, 0.9), (SEC - 0.3, 0))
walk(c0, SEC - 3.2, b, HARM, 58)
drum.swell((c0, 0.8), (SEC - 4, 0.8), (SEC - 1, 0))
hands(c0, bar, HARM, 54)

out_ = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'public/films/humans.mp3')
mix('humans', t, m, out_, only='music' if len(sys.argv) > 1 and sys.argv[1] == 'music' else None)
print(out_, SEC, 's')
