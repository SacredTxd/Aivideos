"""The sound of "The last day of the dinosaurs": python3 dev/films/dinosaurs_score.py [music]
The music is written for this film. One tune, "the giants", in F: broad on the horns in the morning, broken in the dark, and
at last light and quick, for the birds. Nobody knows how these animals sounded: the calls are made from low, closed-mouth
rumbles like those of crocodiles and large birds."""
import os
import sys

from score import *

m = marks('dinosaurs')
L, C = m['line'], m['cut']
at = lambda i: L[i][0]
end = lambda i: L[i][1]
SEC = m['seconds']
hit, title, credits = m['hit'], m['title'], m['credits']
t = Track(SEC)

strings = t.part('strings', 48, gain=0.95, hall=0.42)
slow = t.part('slow', 49, gain=0.8, hall=0.45, pan=-0.1)
high = t.part('high', 48, gain=0.6, hall=0.5, pan=-0.25, low=300)
low = t.part('low', 43, gain=1.0, hall=0.25, pan=0.3)
celli = t.part('celli', 48, gain=0.75, hall=0.35, pan=0.3, high=3500)
cello = t.part('cello', 42, gain=0.95, hall=0.45, pan=0.15)
choir = t.part('choir', 52, gain=0.75, hall=0.55)
ooh = t.part('ooh', 53, gain=0.6, hall=0.6)
horn = t.part('horn', 60, gain=0.95, hall=0.5, pan=-0.35)
bones = t.part('bones', 57, gain=0.75, hall=0.4, pan=0.4, high=2600)
harp = t.part('harp', 46, gain=1.1, hall=0.45, pan=-0.4)
cel = t.part('cel', 8, gain=0.7, hall=0.55, pan=0.35)
piano = t.part('piano', 0, gain=0.9, hall=0.45, pan=-0.05, high=6500)
pizz = t.part('pizz', 45, gain=0.9, hall=0.4, pan=0.2)
wood = t.part('wood', 12, gain=0.55, hall=0.4, pan=0.3)
short = t.part('short', 48, gain=0.65, hall=0.3, pan=-0.2, low=110)
timp = t.part('timp', 47, gain=1.2, hall=0.45, pan=0.1)
pad = t.part('pad', 89, gain=0.55, hall=0.35)
flute = t.part('flute', 73, gain=0.6, hall=0.5, pan=-0.2)
clar = t.part('clar', 71, gain=0.6, hall=0.42, pan=0.18)
bassoon = t.part('bassoon', 70, gain=0.7, hall=0.35, pan=0.25)
oboe = t.part('oboe', 68, gain=0.45, hall=0.5, pan=-0.1)

WIDE = {'F': 'F1 C2 F2 A2 C3 F3', 'Dm': 'D2 A2 D3 F3 A3', 'Bb': 'Bb1 F2 Bb2 D3 F3 Bb3', 'C': 'C2 G2 C3 E3 G3', 'Gm': 'G1 D2 G2 Bb2 D3 G3', 'Csus': 'C2 G2 C3 F3 G3', 'Am': 'A1 E2 A2 C3 E3 A3', 'Eb': 'Eb2 Bb2 Eb3 G3 Bb3', 'Db': 'Db2 Ab2 Db3 F3 Ab3', 'A': 'A1 E2 A2 C#3 E3 A3', 'Fm': 'F1 C2 F2 Ab2 C3 F3'}
HIGH = {'F': 'F4 A4 C5', 'Dm': 'F4 A4 D5', 'Bb': 'F4 Bb4 D5', 'C': 'G4 C5 E5', 'Gm': 'G4 Bb4 D5', 'Csus': 'G4 C5 F5'}
TUNE = ['C4:2 F4:2', 'G4:1 A4:3', 'Bb4:2 A4:1 G4:1', 'C5:4', 'D5:2 C5:1 A4:1', 'Bb4:2 G4:2', 'A4:1 G4:1 F4:1 G4:1', 'F4:4']
HARM = ['F', 'Dm', 'Bb', 'C', 'Dm', 'Gm', 'Csus', 'F']


def tune(part, t0, beat, bars, v, up=0):
    for i, b in enumerate(bars):
        part.tune(t0 + i * 4 * beat, beat, TUNE[b], v, up=up)


def hands(t0, bar, chords, v, steps=8, up=12):
    """the harp runs through each chord"""
    for i, c in enumerate(chords):
        ks = keys(WIDE[c])[-4:]
        run = ks + [k + 12 for k in ks[1:]]
        run = (run + run[-2:0:-1])[:steps]
        for j in range(steps):
            harp.note(t0 + i * bar + j * bar / steps, bar / steps * 4, run[j % len(run)] + up - 12, v * (1.1 if j == 0 else 0.92))


# ---- the voices of the animals, and other sounds made from sine waves and noise ---------------------------------------------------
def call(points, seconds, rough=0.25, tone=(1, 0.6, 0.35, 0.22, 0.12, 0.08), wet_noise=0.1, seed=1, flutter=24.0, high=1400):
    """a throat: a pitch that slides through the points (time, Hz), with its overtones and some breath"""
    n = int(seconds * SR)
    u = np.arange(n) / SR
    f = np.interp(u, [p[0] for p in points], [p[1] for p in points])
    f = f * (1 + 0.012 * np.interp(u, np.linspace(0, seconds, 24), np.random.default_rng(seed).standard_normal(24)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(a * np.sin(ph * (i + 1) + i * 1.7) for i, a in enumerate(tone))
    x *= 1 - rough + rough * np.sin(2 * np.pi * flutter * u + 2 * np.sin(2 * np.pi * 3.1 * u))
    x += noise(seconds, 60, high, seed + 5, False) * wet_noise * 2
    return band(np.tanh(x * 1.1), None, high)


def shape(x, *points):
    return x * curve(len(x) / SR + 0.01, *points)[: len(x)]


def rex(seconds=3.0, seed=3):
    """a rumble far down, felt more than heard, with a rough breath on top"""
    deep = call([(0, 38), (0.5, 58), (1.6, 52), (seconds, 34)], seconds, 0.45, (1, 0.8, 0.6, 0.45, 0.3, 0.22, 0.16, 0.1), 0.5, seed, 19, 900)
    over = call([(0, 95), (0.4, 170), (1.4, 140), (seconds, 80)], seconds, 0.6, (0.5, 0.45, 0.4, 0.3, 0.25, 0.18), 0.7, seed + 1, 31, 2200)
    return shape(deep + over * 0.55, (0, 0), (0.25, 0.7), (0.9, 1), (seconds * 0.6, 0.75), (seconds, 0)) * 0.3


def duckbill(f=130.0, seconds=1.8, seed=9):
    """a long hollow call, like a low horn"""
    x = call([(0, f * 0.8), (0.3, f), (seconds * 0.6, f * 1.12), (seconds, f * 0.78)], seconds, 0.12, (1, 0.25, 0.5, 0.1, 0.22, 0.05), 0.06, seed, 9, 1100)
    return shape(x, (0, 0), (0.18, 1), (seconds * 0.7, 0.8), (seconds, 0)) * 0.13


def snort(seed=4, seconds=0.7):
    x = noise(seconds, 120, 1300, seed, False) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * np.arange(int(seconds * SR)) / SR))
    return shape(x, (0, 0), (0.05, 1), (0.25, 0.5), (seconds, 0)) * 0.16


def step(weight=1.0, seed=2):
    """a heavy foot on soft ground"""
    u = np.arange(int(0.9 * SR)) / SR
    x = np.sin(2 * np.pi * np.cumsum(34 + 40 * np.exp(-u * 26)) / SR) * np.exp(-u * 8)
    return (np.tanh(x * 1.8) * 0.55 + noise(0.9, 80, 700, seed, False)[: len(u)] * np.exp(-u * 17) * 0.16) * weight * 0.6


def crow(seed=5):
    """cock-a-doodle-doo: four notes, the last one long and falling"""
    parts = [(0.0, 0.17, 560, 690), (0.23, 0.15, 720, 760), (0.42, 0.42, 860, 940), (0.88, 1.15, 900, 560)]
    out = np.zeros(int(2.3 * SR))
    for i, (a, d, f0, f1) in enumerate(parts):
        u = np.arange(int(d * SR)) / SR
        k = u / d
        f = f0 + (f1 - f0) * k ** (1.6 if i == 3 else 1) + 9 * np.sin(2 * np.pi * 27 * u) * k
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = sum(g * np.sin(ph * (j + 1) + j) for j, g in enumerate([0.55, 1, 0.8, 0.55, 0.3, 0.16, 0.08]))
        x = x * (1 + 0.25 * noise(d + 0.01, 300, 3000, seed + i, False)[: len(u)])
        e = np.minimum(1, u / 0.025) * np.minimum(1, (d - u) / (0.28 if i == 3 else 0.04)) * [0.6, 0.65, 1, 0.95][i]
        j = int(a * SR)
        out[j:j + len(u)] += np.tanh(x * 0.8) * e
    return band(out, 380, 5200) * 0.24


def chirps(seconds, n, seed, low=2100, high=5200, soft=1.0):
    """small birds, each with a song of its own"""
    r = np.random.default_rng(seed)
    out = np.zeros((int(seconds * SR) + SR, 2))
    for _ in range(n):
        a = r.uniform(0, max(0.1, seconds - 1.6))
        f = r.uniform(low, high)
        kind = r.integers(0, 3)
        pan = r.uniform(0.1, 0.9)
        g = r.uniform(0.25, 1) * soft
        for k in range(r.integers(2, 7)):
            d = r.uniform(0.05, 0.13)
            u = np.arange(int(d * SR)) / SR
            w = f * (1 + [0.22 * u / d, -0.25 * u / d, 0.09 * np.sin(2 * np.pi * 34 * u)][kind])
            x = np.sin(2 * np.pi * np.cumsum(w) / SR) * np.sin(np.pi * u / d) ** 1.4 * g
            i = int((a + k * d * 1.45) * SR)
            out[i:i + len(u), 0] += x * math.cos(pan * math.pi / 2)
            out[i:i + len(u), 1] += x * math.sin(pan * math.pi / 2)
    return out[: int(seconds * SR)] * 0.045


def insects(seconds, seed=14):
    u = np.arange(int(seconds * SR)) / SR
    a = noise(seconds, 4300, 5600, seed) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 17 * u)))[:, None] * (wander(seconds, 0.6, seed + 1) ** 2)[:, None]
    return a * 0.02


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


# ==== the morning =================================================================================================================
dawn = C['space']
t.sound(0, fade(wind(dawn, 21, 300, 0.12), 3, 3), 0.42, wet=0.1)
t.sound(0, fade(insects(dawn), 3, 3), 0.9, wet=0.05)
t.sound(0.5, fade(noise(dawn - 0.5, 250, 1600, 23) * wander(dawn - 0.5, 1.4, 24, 0.35, 1)[:, None], 3, 3), 0.012, wet=0.05)
low.note(0.8, 9.2, 'F1', 50)
pad.chord(1.0, 9, 'F3 C4', 46)
pad.swell((0, 0), (4, 0.7), (title, 0.7), (dawn, 0.4))
low.swell((0, 0.2), (4, 0.55), (C['hunter'], 0.6), (title - 1, 0.9), (title + 9, 0.8), (dawn, 0.3))
flute.tune(1.6, 0.62, 'C5:1 F5:2 -:1', 50)
flute.tune(end('a1') + 0.1, 0.55, 'G5:1 A5:2', 44)
harp.arp(2.4, C['leaves'], 'F3 C4 F4 A4 C5 A4 F4 C4', 0.42, 40)
# leaves and low armour: a slow, warm ground
b = (C['herd'] - C['leaves']) / 3
celli.bars(C['leaves'], b, ['D3 A3', 'Bb2 F3', 'C3 G3'], 62)
celli.swell((C['leaves'] - 0.2, 0.3), (C['leaves'] + 3, 0.65), (C['herd'], 0.6), (C['horns'], 0.5))
low.bars(C['leaves'], b, ['D2', 'Bb1', 'C2'], 56)
bassoon.tune(C['leaves'] + 0.4, b / 3, 'D3:2 F3:1 | A3:2 G3:1 | F3:1 E3:2', 50)
harp.arp(C['leaves'], C['herd'], 'D4 A4 F4 A4', 0.44, 36)
for i in range(6):
    t.sound(C['leaves'] + 0.6 + i * 1.02, step(0.32, 40 + i), 1, -0.2, 0.3)
# the herd at the water
b = (C['horns'] - C['herd']) / 4
strings.bars(C['herd'], b, [WIDE['F'], WIDE['Gm'], WIDE['Bb'], WIDE['C']], 66)
strings.swell((C['herd'] - 0.3, 0.2), (C['herd'] + 3, 0.7), (C['horns'] - 1, 0.6), (C['horns'] + 0.8, 0.15), (C['hunter'], 0.1))
low.bars(C['herd'], b, ['F1', 'G1', 'Bb1', 'C2'], 60)
hands(C['herd'], b, ['F', 'Gm', 'Bb', 'C'], 44)
horn.tune(C['herd'] + 0.2, b / 4, 'C4:1 F4:2 G4:1 | Bb4:3 A4:1 | D5:2 C5:1 Bb4:1 | G4:4', 50)
horn.swell((C['herd'], 0.4), (C['horns'] - 2, 0.65), (C['horns'], 0.3))
for x, f, p in [(C['herd'] - 0.6, 118, 0.4), (C['herd'] + 2.1, 141, -0.3), (end('a3') + 0.15, 126, 0.2)]:
    t.sound(x, duckbill(f, 1.7, int(f)), 0.85, p, 0.9)
# Triceratops: a heavy little dance for bassoon and plucked strings
b = 0.36
x0 = C['horns'] + 0.15
line = ['F2 C3 F3 C3', 'D2 A2 D3 A2', 'G2 D3 G3 D3', 'C2 G2 C3 E3']
for i in range(4):
    if x0 + (i + 1) * 4 * b < C['hunter'] + 0.6:
        pizz.arp(x0 + i * 4 * b, x0 + (i + 1) * 4 * b - 0.01, line[i], b, 60, 1.2)
bassoon.tune(x0 + b, b, 'F3:1 A3:1 C4:1 | D4:1 C4:1 A3:2 | Bb3:1 A3:1 G3:1 F3:1 | E3:3', 58)
t.sound(C['horns'] + 0.3, snort(4), 0.9, 0.25, 0.3)
t.sound(C['hunter'] - 1.1, snort(6), 0.8, 0.3, 0.3)

# the hunter: the wood falls silent, and something heavy walks in it
h0 = C['hunter']
n = 5
stop = C['title'] + 0.3
low.chord(h0, title - h0 - 0.5, 'D1 D2', 70)
bones.bars(h0 + 0.8, (title - h0 - 1.6) / 3, ['D2 A2', 'Eb2 Bb2', 'C#2 A2'], 58)
bones.swell((h0, 0.3), (h0 + 3, 0.55), (title - 1.2, 0.95), (title - 0.6, 0.4), (title, 0.95))
short.arp(h0 + 0.6, title - 1.0, 'D3 Eb3 D3 A2', 0.3, lambda x: 40 + 34 * (x - h0) / (title - h0), 0.6)
short.swell((h0, 0.4), (title - 1, 1), (title, 0.7))
for i in range(6):
    x = stop - 0.2 - (5 - i) * 1.35
    t.sound(x, step(0.5 + 0.11 * i, 60 + i), 1.35, -0.45 + 0.05 * i, 0.4)
    timp.note(x, 1, 'D2', 44 + 8 * i)
t.sound(title - 0.45, rex(3.2, 3), 1.25, -0.35, 0.5)

# the title: the tune of the giants
b = (dawn - 0.4 - title) / 32
bar = 4 * b
t.sound(title - 2.6, cymbal(7, 2.6, 3), 0.55, 0.2)
timp.note(title, 3, 'F1', 88)
strings.bars(title, bar, [WIDE[c] for c in HARM], 82)
strings.swell((title - 0.2, 0.6), (title + 2, 1), (title + 5, 0.9), (at('a6') + 0.5, 0.5), (dawn - 2, 0.55), (dawn, 0.2))
low.bars(title, bar, ['F1', 'D2', 'Bb1', 'C2', 'D2', 'G1', 'C2', 'F1'], 78)
tune(horn, title, b, range(8), 86)
tune(high, title, b, range(8), 78, up=12)
horn.swell((title, 0.95), (at('a6'), 0.6), (dawn, 0.4))
high.swell((title, 0.9), (at('a6'), 0.5), (dawn, 0.2))
choir.bars(title, bar, [HIGH[c] for c in HARM], 64)
choir.swell((title, 0.5), (title + 3, 0.9), (at('a6'), 0.4), (dawn, 0.1))
hands(title, bar, HARM, 56)

# ==== the asteroid ================================================================================================================
s0 = C['space']
low.note(s0 + 0.3, C['ahead'] - s0, 'E1', 62)
low.note(C['ahead'], C['strike'] - C['ahead'], 'E1', 70)
low.swell((s0, 0.3), (s0 + 3, 0.65), (C['strike'] - 0.5, 1), (C['strike'] + 1, 0.6))
pad.chord(s0 + 0.5, C['strike'] - s0, 'E2 B2 F3', 58)
pad.swell((s0, 0.2), (s0 + 4, 0.7), (C['strike'], 0.9), (hit, 0.7))
ooh.bars(s0 + 1.5, 4, ['E4 F4', 'E4 G4', 'D#4 F4'], 48)
ooh.swell((s0 + 1, 0.2), (s0 + 5, 0.7), (C['ahead'], 0.4), (C['strike'], 0.75), (C['strike'] + 2, 0.2))
for i, (x, k) in enumerate([(s0 + 0.9, 'E5'), (s0 + 1.7, 'F5'), (end('b1') + 0.1, 'B4'), (end('b1') + 0.6, 'F5')]):
    cel.note(x, 3, k, 46)
q = 0.27
n = int((C['strike'] - C['ahead'] + 0.2) / q)
for i in range(n):
    f = i / n
    short.note(C['ahead'] + i * q, q * 0.6, ['E2', 'B2', 'E3', 'F3', 'E3', 'B2', 'G2', 'B2'][i % 8], 44 + 44 * f + (9 if i % 8 == 0 else 0))
short.swell((C['ahead'], 0.4), (C['strike'], 1), (C['strike'] + 0.5, 0.7))
t.sound(C['strike'] - 5.5, riser(5.7, 80, 3200, 12), 0.75)
t.sound(C['strike'], swish(2.6, 0.12, 60, 900, 13), 0.7, wet=0.5)

# the fall: everything holds its breath
k0 = C['strike']
high.chord(k0 + 0.3, hit - k0 - 0.75, 'E5 F5', 54)
high.swell((k0, 0.1), (hit - 1, 0.75), (hit - 0.4, 1), (hit, 0.8))
timp.swell((k0, 0.6), (hit, 1))
beat = k0 + 0.8
while beat < hit - 0.7:
    timp.note(beat, 0.6, 'E2', 52)
    timp.note(beat + 0.22, 0.6, 'E2', 40)
    beat += 1.0
t.sound(hit - 2.7, riser(2.35, 300, 9000, 14), 1.0)
# the blow
t.sound(hit, boom(9, 92, 22, 5, 1.2), 1.15, wet=0.5)
t.sound(hit, fade(noise(6, 40, 2600, 15) * np.exp(-np.arange(6 * SR) / SR * 0.75)[:, None], 0.004, 2), 0.2, wet=0.6)
t.sound(hit + 0.1, fade(rumble(C['crater'] - hit + 2, 32, 120), 0.1, 3), 1.2, wet=0.1)
timp.note(hit, 4, 'D1', 118)
c0 = C['crater']
for p, c, v in [(bones, 'D2 A2 D3 F3', 100), (horn, 'A3 D4 F4', 94), (strings, 'D2 A2 D3 F3 A3 D4', 94), (low, 'D1 D2', 104), (choir, 'D4 F4 A4 D5', 88)]:
    p.chord(hit, (c0 - hit) * 0.55, c, v)
for p, c, v in [(bones, 'Bb1 F2 Bb2 D3', 90), (horn, 'Bb3 D4 F4', 88), (strings, 'Bb1 F2 Bb2 D3 F3 Bb3', 88), (low, 'Bb1', 94), (choir, 'D4 F4 Bb4', 84)]:
    p.chord(hit + (c0 - hit) * 0.55, (c0 - hit) * 0.5, c, v)
for p in (bones, horn, strings, choir):
    p.swell((hit - 0.05, 1), (hit + 2, 0.72), (hit + 3.4, 0.95), (c0 - 0.6, 0.4), (c0 + 0.4, 0.45))

# the crater: slow, dark steps
n0 = C['north']
b = (n0 - c0) / 6
DARK = [WIDE['Gm'], 'Eb2 Bb2 Eb3 G3', 'C2 G2 C3 Eb3', WIDE['Dm'], WIDE['Bb'], 'A1 E2 A2 C#3']
strings.bars(c0, b, DARK, 64)
low.bars(c0, b, ['G1', 'Eb1', 'C2', 'D2', 'Bb1', 'A1'], 70)
strings.swell((C['plume'], 0.55), (C['plume'] + 5, 0.9), (n0 - 0.4, 0.5), (n0 + 0.5, 0.2))
low.swell((hit, 1), (c0, 0.6), (n0, 0.7), (C['quake'], 0.5))
piano.bars(c0 + 0.1, b, ['G3 Bb3 D4', 'G3 Bb3 Eb4', 'G3 C4 Eb4', 'F3 A3 D4', 'F3 Bb3 D4', 'E3 A3 C#4'], 44)
choir.bars(C['plume'], b, ['F4 A4 D5', 'F4 Bb4 D5', 'E4 A4 C#5'], 66)
choir.swell((C['plume'], 0.2), (C['plume'] + 4.5, 0.85), (n0, 0.3))
harp.arp(C['plume'], n0, 'D4 F4 A4 D5 F5 A5 D6 A5 F5 D5 A4 F4', 0.24, lambda x: 40 + 14 * (x - C['plume']) / (n0 - C['plume']))

# ==== the first hour ==============================================================================================================
q0 = C['quake']
low.note(n0, q0 - n0, 'D2', 58)
high.chord(n0 + 0.3, q0 - n0, 'A4 Bb4', 44)
pizz.arp(n0 + 0.2, q0 - 0.3, 'D3 A3 Bb3 A3', 0.3, 50, 1)
wv = C['wave']
t.sound(q0 - 0.4, fade(rumble(wv - q0 + 1.2, 35, 130), 0.8, 0.9), 2.1, wet=0.1)
t.sound(q0 + 0.4, fade(noise(wv - q0, 200, 1500, 36) * wander(wv - q0, 9, 37, 0.1, 1)[:, None], 0.5, 0.6), 0.035, wet=0.2)
t.sound(q0 + 1.0, duckbill(160, 1.2, 71), 0.9, 0.2, 0.7)
t.sound(q0 + 1.9, duckbill(185, 1.0, 72), 0.8, -0.2, 0.7)
bones.chord(q0, wv - q0, 'D2 Eb2', 74)
bones.swell((q0, 0.4), (wv - 0.3, 0.9))
bd = C['beads']
# the wave: low brass climbs by half steps
t.sound(wv - 0.6, fade(noise(bd - wv + 1.6, 50, 900, 38) * curve(bd - wv + 1.6, (0, 0.15), (bd - wv, 1), (bd - wv + 1.6, 0.6))[:, None], 0.8, 1.2), 0.16, wet=0.2)
b = (bd - wv) / 5
bones.bars(wv, b, ['D2 A2 D3', 'Eb2 Bb2 Eb3', 'E2 B2 E3', 'F2 C3 F3', 'F#2 C#3 F#3'], 78)
bones.swell((wv, 0.5), (bd - 0.2, 1), (bd + 1, 0.6))
low.bars(wv, b, ['D1', 'Eb1', 'E1', 'F1', 'F#1'], 84)
low.swell((wv, 0.6), (bd, 1), (C['pall'], 1), (C['pall'] + 1, 0.5))
short.arp(wv, bd, 'D3 F3 A3 F3', 0.2, lambda x: 54 + 26 * (x - wv) / (bd - wv), 0.7)
# the sky burns: a drive that does not stop
pl = C['pall']
q = 0.185
n = int((pl - bd - 0.6) / q)
RUN = ['G2 D3 G3 Bb3 G3 D3', 'Eb2 Bb2 Eb3 G3 Eb3 Bb2', 'C2 G2 C3 Eb3 C3 G2', 'D2 A2 D3 F#3 D3 A2']
for i in range(n):
    c = keys(RUN[(i // 12) % 4])
    short.note(bd + i * q, q * 0.75, c[i % 6], 70 + 20 * i / n + (12 if i % 6 == 0 else 0))
short.swell((bd, 0.8), (pl - 0.6, 1), (pl, 0.6))
nb = int((pl - bd - 0.4) / (12 * q))
bones.bars(bd, 12 * q, (['G2 D3 G3', 'Eb2 Bb2 Eb3', 'C2 G2 C3', 'D2 A2 D3'] * 3)[: nb + 1], 82)
horn.bars(bd + 12 * q, 12 * q, (['Bb3 Eb4', 'C4 Eb4', 'A3 D4', 'Bb3 D4'] * 3)[: nb], 78)
bones.swell((bd + 1, 0.7), (pl - 1, 1), (pl, 0.4))
horn.swell((bd, 0.6), (pl - 1, 1), (pl, 0.4))
low.bars(bd, 12 * q, (['G1', 'Eb1', 'C2', 'D2'] * 3)[: nb + 1], 86)
choir.bars(C['fires'] - 0.3, 12 * q, ['G4 Bb4 Eb5', 'G4 C5 Eb5', 'F#4 A4 D5'], 80)
choir.swell((C['fires'] - 0.5, 0.4), (pl - 0.8, 1), (pl + 0.4, 0.4))
for i in range(nb + 1):
    timp.note(bd + i * 12 * q, 1.5, ['G1', 'Eb2', 'C2', 'D2'][i % 4], 92)
    timp.note(bd + (i + 0.5) * 12 * q, 1, ['G1', 'Eb2', 'C2', 'D2'][i % 4], 70)
r = np.random.default_rng(19)
for i in range(38):
    x = bd + 0.6 + r.uniform(0, C['fires'] - bd + 2)
    d = r.uniform(0.35, 0.8)
    n_ = int(d * SR)
    u = np.arange(n_) / SR
    f = r.uniform(1500, 3200)
    t.sound(x, np.sin(2 * np.pi * np.cumsum(f * (1 - 0.6 * u / d)) / SR) * np.sin(np.pi * u / d) ** 2 * 0.02 + noise(d + 0.01, 1500, 6000, i, False)[:n_] * (u / d) ** 2 * 0.012, r.uniform(0.3, 1), r.uniform(-0.9, 0.9), 0.6)
t.sound(bd, fade(crackle(pl - bd + 1.2, 45, 20), 3.5, 1.5), 0.6, wet=0.1)
t.sound(C['fires'] - 0.3, fade(crackle(pl - C['fires'] + 1.2, 80, 27), 0.6, 1.4), 0.75, wet=0.1)
t.sound(bd + 2.6, rex(3.4, 8), 1.0, -0.3, 0.6)
for i in range(16):
    t.sound(C['fires'] + i * 0.33, step(0.4, 90 + i), 0.9, r.uniform(-0.6, 0.6), 0.3)
t.sound(pl - 0.7, boom(6, 60, 24, 7, 0.3), 0.7, wet=0.5)

# ==== the dark ====================================================================================================================
dk = C['dark']
b = (dk - pl) / 7
LAMENT = [WIDE['Dm'], 'C2 G2 C3 E3 G3', WIDE['Bb'], 'A1 E2 A2 C3 E3', WIDE['Gm'], WIDE['Dm'], 'A1 E2 A2 C#3 E3']
slow.bars(pl, b, LAMENT, 66)
slow.swell((pl, 0.3), (pl + 2.5, 0.75), (dk - 3, 0.7), (dk, 0.2))
low.bars(pl, b, ['D2', 'C2', 'Bb1', 'A1', 'G1', 'D2', 'A1'], 58)
low.swell((dk - 1, 0.55), (dk, 0.3), (C['chain'], 0.4))
choir.bars(pl + b, b, ['G4 C5 E5', 'F4 Bb4 D5', 'E4 A4 C5', 'G4 Bb4 D5', 'F4 A4 D5', 'E4 A4 C#5'], 60)
choir.swell((pl + b, 0.35), (end('e1') + 0.5, 0.85), (dk - 2, 0.45), (dk, 0.05))
cello.tune(pl + 0.6, b / 4, 'A3:2 D4:2 | E4:1 C4:3 | D4:2 Bb3:1 A3:1 | C4:4 | Bb3:2 A3:1 G3:1 | A3:2 F3:2 | E3:4', 62)
cello.swell((pl, 0.5), (pl + 5, 0.85), (dk, 0.4), (dk + 1, 0.6), (C['chain'], 0.5))
# nothing but wind, and the tune, broken
ch = C['chain']
t.sound(dk - 1.2, fade(wind(ch - dk + 2.4, 51, 330, 0.7), 1.5, 1.5), 1.5, wet=0.25)
cello.tune(end('e3') + 0.05, 0.62, 'C3:1 F3:1', 46)
cello.note(at('e4') + 4.6, 3.2, 'Ab3', 44)
pad.chord(dk, ch - dk, 'F2 C3 Ab3', 44)
pad.swell((dk, 0.3), (dk + 4, 0.55), (ch, 0.4))
piano.note(end('e3') + 1.6, 4, 'Ab3', 40)
# the food chain goes out, link by link
out = [at('e5') + x for x in (1.92, 3.44, 5.05)]
piano.chord(ch + 0.4, 3, 'F3 C4 Ab4', 48)
low.note(ch + 0.2, out[0] - ch, 'F1', 50)
for x, c, l in zip(out, ['Db3 Ab3 F4', 'Bb2 F3 Db4', 'F2 C3 Ab3'], ['Db1', 'Bb1', 'F1']):
    piano.chord(x + 0.1, 3.4, c, 62)
    low.note(x + 0.1, 1.7, l, 66)
    t.sound(x + 0.1, boom(2.4, 60, 34, 9, 0.15), 0.45, wet=0.5)
low.swell((ch, 0.5), (C['wall'], 0.55))
# three out of four kinds: lights go out like glass
w0 = C['wall']
o0 = at('e6') + 0.3
rk = C['rocks']
pad.chord(w0, rk - w0 + 0.6, 'Db3 Ab3 Eb4', 50)
pad.swell((w0, 0.5), (rk - 1, 0.6), (rk + 0.5, 0.1))
r = np.random.default_rng(29)
scale = [1864.7, 1661.2, 1396.9, 1244.5, 1108.7, 932.3, 830.6, 698.5, 622.3, 554.4]
for i in range(30):
    f = (i + 0.5) / 30
    t.sound(o0 + f * 3.8 + r.uniform(-0.05, 0.05), glass(scale[min(9, int(f * 10))], 1.6), 0.42 * r.uniform(0.6, 1), r.uniform(-0.8, 0.8), 0.7)
slow.chord(end('e6') - 1.2, rk - end('e6') + 1.6, 'Db3 Ab3 F4', 56)
slow.swell((end('e6') - 1.3, 0.1), (end('e6') + 0.5, 0.75), (rk, 0.3), (rk + 1, 0.1))
ooh.chord(end('e6') - 0.4, rk - end('e6') + 0.4, 'Ab4 F5', 50)
ooh.swell((end('e6') - 0.4, 0.2), (end('e6') + 0.7, 0.8), (rk, 0.1))

# ==== the clue in the rock ========================================================================================================
gr = C['grains']
q = 0.26
n = int((gr - rk - 0.4) / (8 * q)) + 1
bar = (gr - rk - 0.3) / n
CLUE = [('G2 D3 Bb3 D3 G3 D3 Bb3 D3', 'G1'), ('Eb2 Bb2 G3 Bb2 Eb3 Bb2 G3 Bb2', 'Eb2'), ('C2 G2 Eb3 G2 C3 G2 Eb3 G2', 'C2'), ('D2 A2 F#3 A2 D3 A2 F#3 A2', 'D2')]
for i in range(n):
    c, l = CLUE[i % 4]
    x = rk + 0.3 + i * bar
    pizz.arp(x, x + bar - 0.01, c, bar / 8, 54 + i, 1.1)
    if i > 1:
        wood.arp(x, x + bar - 0.01, [k + 24 for k in keys(c)], bar / 8, 34 + i, 1)
    low.note(x, bar, l, 48)
low.swell((rk, 0.4), (gr, 0.6), (C['lava'], 0.5), (C['lava'] + 1, 0.9))
clar.tune(rk + 0.3 + bar, bar / 8, 'D4:3 Eb4:1 D4:2 Bb3:2 | G4:5 F#4:3', 54)
clar.tune(end('f2') - 0.3, bar / 8, 'A4:2 Bb4:2 C5:4', 50)
b = (gr - at('f3')) / 3
slow.bars(at('f3') - 0.3, b, ['G3 Bb3 D4', 'Eb3 G3 C4', 'F#3 A3 D4'], 56)
slow.swell((at('f3') - 0.4, 0.15), (gr - 1, 0.75), (gr + 0.6, 0.3))
t.sound(at('f3') + 0.8, glass(1568, 3), 0.7, 0.2, 0.8)
t.sound(end('f3') - 1.2, glass(2093, 3), 0.6, -0.2, 0.8)
# glass and shocked quartz
td = C['today']
pad.chord(gr, td - gr + 0.4, 'G3 D4 A4', 52)
pad.swell((gr, 0.6), (td, 0.6), (td + 1, 0.2))
r = np.random.default_rng(31)
x = gr + 0.2
while x < at('f4') + 2.4:
    t.sound(x, glass(r.choice([784, 880, 1174.7, 1318.5, 1568, 1760]), 2.4), 0.5 * r.uniform(0.4, 1), r.uniform(-0.7, 0.7), 0.7)
    x += r.uniform(0.22, 0.6)
t.sound(at('f4') + 2.6, glass(587.3, 4, 1.2), 1.3, 0, 0.8)
t.sound(at('f4') + 2.6, boom(2.5, 90, 40, 9, 0.6), 0.4, wet=0.5)
# the crater, found
lv = C['lava']
b = (lv - td) / 3
strings.bars(td, b, [WIDE['Gm'], WIDE['Eb'], WIDE['Bb']], 70)
strings.swell((td, 0.3), (td + 3, 0.8), (lv - 0.4, 0.6), (lv + 0.6, 0.1))
low.bars(td, b, ['G1', 'Eb2', 'Bb1'], 62)
tune(horn, td + 0.5, b / 4, [2, 3], 62, up=0)
horn.swell((td, 0.5), (lv - 1, 0.8), (lv, 0.3))
# India: lava
bu = C['burrow']
t.sound(lv - 0.5, fade(rumble(bu - lv + 1, 61, 140), 1, 1.5), 1.3, wet=0.1)
t.sound(lv - 0.3, fade(crackle(bu - lv + 0.4, 30, 62), 1, 1.5), 0.45, wet=0.2)
b = (bu - lv) / 4
bones.bars(lv, b, ['D2 A2 D3', 'Db2 Ab2 Db3', 'C2 G2 C3', 'D2 A2 D3'], 66)
bones.swell((lv, 0.35), (lv + 4, 0.75), (bu - 1.5, 0.4), (bu, 0.1))
low.bars(lv, b, ['D1', 'Db1', 'C1', 'D1'], 74)
low.swell((bu - 1.5, 0.6), (bu, 0.3), (C['ferns'], 0.5))
celli.bars(lv, b, ['F3 A3', 'F3 Ab3', 'Eb3 G3', 'F3 A3'], 56)
celli.swell((lv, 0.3), (lv + 4, 0.6), (bu - 0.5, 0.2))

# ==== the survivors ===============================================================================================================
fe = C['ferns']
fo = C['forest']
bd2 = C['bird']
t.sound(bu - 1.2, fade(wind(fe - bu + 3, 71, 360, 0.25), 1.5, 2.5), 0.7, wet=0.1)
pad.chord(bu, 6.6, 'F3 C4', 42)
pad.chord(bu + 6.4, fe - bu - 6.2, 'Bb2 F3 D4', 44)
pad.swell((bu, 0.2), (bu + 3, 0.6), (fe, 0.55), (fo, 0.3))
cel.tune(end('g1') + 0.05, 0.42, 'C5:1 F5:1 A5:2', 50)
clar.tune(at('g2') + 0.2, 0.52, 'A4:2 G4:1 F4:1 | C5:3 A4:1 | Bb4:2 A4:1 G4:1 | F4:3 -:1', 46)
pizz.arp(at('g2'), C['bank'] - 0.2, 'F3 C4 A3 C4 D3 A3 F3 A3', 0.34, 42, 1)
harp.arp(C['bank'], fe, 'Bb3 D4 F4 Bb4 F4 D4', 0.36, 42)
cello.tune(C['bank'] + 0.2, 0.6, 'F3:2 Bb3:2 | C4:1 D4:3', 50)
cello.swell((C['bank'], 0.5), (fe, 0.7), (fo, 0.4))
# green again: the tune comes home, on the flute first
b = (fo - fe) / 8
flute.tune(fe - 0.1, b, 'C5:2 F5:2 | G5:1 A5:3', 66)
oboe.tune(fe - 0.1, b, 'A4:2 C5:2 | D5:1 F5:3', 52)
strings.bars(fe, 4 * b, [WIDE['F'], WIDE['Dm']], 60)
low.bars(fe, 4 * b, ['F1', 'D2'], 60)
hands(fe, 4 * b, ['F', 'Dm'], 48)
b = (bd2 - 0.6 - fo) / 16
strings.bars(fo, 4 * b, [WIDE['Bb'], WIDE['C'], WIDE['Dm'], WIDE['C']], 74)
strings.swell((fe - 0.2, 0.3), (fo, 0.6), (fo + 4, 0.95), (bd2 - 1.5, 0.6), (bd2, 0.15))
low.bars(fo, 4 * b, ['Bb1', 'C2', 'D2', 'C2'], 70)
low.swell((fe, 0.5), (fo + 4, 0.85), (bd2, 0.2))
high.tune(fo, b, 'Bb5:2 A5:1 G5:1 | C6:4 | D6:2 C6:1 A5:1 | G5:4', 70)
horn.tune(fo, b, 'Bb4:2 A4:1 G4:1 | C5:4 | D5:2 C5:1 A4:1 | G4:4', 66)
high.swell((fo - 0.3, 0.4), (fo + 4, 0.9), (bd2 - 1, 0.5), (bd2, 0.1))
horn.swell((fo - 0.3, 0.5), (fo + 4, 0.9), (bd2 - 1, 0.5), (bd2, 0.2))
hands(fo, 4 * b, ['Bb', 'C', 'Dm', 'C'], 54)
t.sound(fe - 0.5, fade(chirps(bd2 - fe + 0.5, 10, 81, 1500, 3000), 2, 1), 0.6, wet=0.5)

# ==== this morning ================================================================================================================
fl = C['flock']
cw = m['crow']
t.sound(bd2 - 0.8, fade(chirps(SEC - bd2 - 1, 74, 83), 1.5, 4), 0.85, wet=0.45)
t.sound(bd2 - 0.8, fade(insects(SEC - bd2 - 1, 84), 1.5, 4), 0.5, wet=0.05)
harp.chord(end('h1') - 3.4, 4, 'F3 C4 A4', 44, 0.05)
piano.tune(bd2 + 0.2, 0.5, 'C5:1 F5:2', 46)
slow.chord(at('h1') + 1.4, fl - at('h1') - 1.0, 'Bb2 F3 D4 G4', 52)
slow.swell((at('h1') + 1.3, 0.1), (fl - 1, 0.7), (fl, 0.6), (cw[0] - 0.4, 0.05))
low.note(at('h1') + 1.4, fl - at('h1') - 1.4, 'Bb1', 50)
# birds: the giants' tune, light and quick
end_ = cw[0] - 0.35
b = (end_ - fl) / 16
strings.bars(fl, 4 * b, [WIDE['F'], WIDE['Dm'], WIDE['Bb'], WIDE['C']], 72)
strings.swell((fl - 0.2, 0.4), (fl + 2.5, 0.9), (end_ - 0.8, 0.75), (end_, 0.1), (credits - 2.5, 0.1))
low.bars(fl, 4 * b, ['F1', 'D2', 'Bb1', 'C2'], 66)
low.swell((fl, 0.6), (end_ - 0.6, 0.6), (end_, 0.2))
tune(flute, fl, b, [0, 1, 2, 3], 74, up=12)
tune(high, fl, b, [0, 1, 2, 3], 66, up=12)
high.swell((fl, 0.6), (end_ - 0.6, 0.7), (end_, 0.05))
hands(fl, 4 * b, ['F', 'Dm', 'Bb', 'C'], 58)
pizz.arp(fl, end_ - 0.2, 'F3 A3 C4 A3', b, 46, 1)
for x in cw:
    t.sound(x, crow(int(x)), 1.3, -0.12, 0.45)
pizz.arp(at('h3'), end('h3') - 0.3, 'F2 C3 A3 C3 D2 A2 F3 A2', 0.33, 48, 1)
clar.tune(at('h3') + 3.2, 0.33, 'C4:1 F4:1 G4:1 A4:3', 44)
cel.chord(cw[1] + 2.2, 3, 'F5 A5 C6', 48, 0.09)

# the credits: the whole tune once more
c0 = credits - 1.0
b = (SEC - 2.4 - c0) / 32
bar = 4 * b
t.sound(c0 - 2.2, cymbal(6.5, 2.2, 33), 0.5, 0.2)
timp.note(c0, 3, 'F1', 84)
strings.bars(c0, bar, [WIDE[c] for c in HARM], 82)
strings.swell((c0 - 0.2, 0.6), (c0 + 2, 1), (SEC - 3, 0.9), (SEC - 0.3, 0))
low.bars(c0, bar, ['F1', 'D2', 'Bb1', 'C2', 'D2', 'G1', 'C2', 'F1'], 78)
low.swell((c0, 0.9), (SEC - 3, 0.9), (SEC - 0.3, 0))
tune(horn, c0, b, range(8), 84)
tune(high, c0, b, range(8), 76, up=12)
tune(flute, c0, b, range(8), 60, up=12)
choir.bars(c0, bar, [HIGH[c] for c in HARM], 66)
for p in (horn, high, choir):
    p.swell((c0 - 0.2, 0.7), (c0 + 3, 1), (SEC - 3, 0.9), (SEC - 0.3, 0))
hands(c0, bar, HARM, 58)
timp.note(c0 + 7 * bar, 3, 'F1', 80)

out_ = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'public/films/dinosaurs.mp3')
mix('dinosaurs', t, m, out_, only='music' if len(sys.argv) > 1 and sys.argv[1] == 'music' else None)
print(out_, SEC, 's')
