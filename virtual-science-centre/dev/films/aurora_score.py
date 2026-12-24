"""The sound of "Aurora borealis": python3 dev/films/aurora_score.py [music]
The music is written for this film. One tune, "the lights", in D: alone on a cello, then in a storm of strings."""
import os
import sys

from score import *

m = marks('aurora')
L, C = m['line'], m['cut']
at = lambda i: L[i][0]
end = lambda i: L[i][1]
SEC = m['seconds']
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
bones = t.part('bones', 57, gain=0.7, hall=0.4, pan=0.4, high=2600)
harp = t.part('harp', 46, gain=1.15, hall=0.45, pan=-0.4)
cel = t.part('cel', 8, gain=0.75, hall=0.55, pan=0.35)
piano = t.part('piano', 0, gain=0.85, hall=0.4, pan=-0.05, high=6500)
pizz = t.part('pizz', 45, gain=0.85, hall=0.4, pan=0.2)
short = t.part('short', 48, gain=0.6, hall=0.3, pan=-0.2, low=120)
timp = t.part('timp', 47, gain=1.2, hall=0.45, pan=0.1)
pad = t.part('pad', 89, gain=0.55, hall=0.35)
bells = t.part('bells', 14, gain=0.45, hall=0.6, pan=0.3)
flute = t.part('flute', 73, gain=0.55, hall=0.5, pan=-0.2)

# the harmony of the tune, one chord a bar, in close and in wide positions
WIDE = {'D': 'D2 A2 D3 F#3 A3 D4', 'Bm': 'B1 F#2 B2 D3 F#3 B3', 'G': 'G1 D2 G2 B2 D3 G3', 'A': 'A1 E2 A2 C#3 E3 A3', 'D/F#': 'F#1 D2 A2 D3 F#3 A3', 'Gadd': 'G1 D2 G2 A2 B2 D3', 'Asus': 'A1 E2 A2 D3 E3 A3', 'Em': 'E2 B2 E3 G3 B3', 'F#m': 'F#2 C#3 F#3 A3 C#4', 'Gm': 'G1 D2 G2 Bb2 D3 G3'}
TUNE = ['A4:1 D5:2 E5:1', 'F#5:3 E5:1', 'D5:1 G5:2 F#5:1', 'E5:4', 'A4:1 D5:2 E5:1', 'F#5:2 A5:2', 'B5:2 A5:1 G5:1', 'E5:3 C#5:1']
HARM = ['D', 'Bm', 'G', 'A', 'D/F#', 'Bm', 'Gadd', 'Asus']


def tune(part, t0, beat, bars, v, up=0):
    for i, b in enumerate(bars):
        part.tune(t0 + i * 4 * beat, beat, TUNE[b], v, up=up)


def hands(t0, bar, chords, v, steps=8, up=12):
    """the harp runs through each chord"""
    for i, c in enumerate(chords):
        ks = keys(WIDE[c])[-4:]
        run = ks + [k + 12 for k in ks[1:]]
        run = (run + run[-2:0:-1])[:steps] if steps > 4 else run[:steps]
        for j in range(steps):
            harp.note(t0 + i * bar + j * bar / steps, bar / steps * 4, run[j % len(run)] + up - 12, v * (1.1 if j == 0 else 0.92))


# ---- the fjord: cold air, one low note, a cello ---------------------------------------------------------------------------------
sun = C['sun']
title = m['title']
t.sound(0, fade(wind(sun + 1.5, 21, 380, 0.35), 2.5, 2.5), 0.75, wet=0.1)
low.note(0.6, title - 1.5, 'D2', 52)
pad.chord(1.0, title - 2, 'D3 A3', 46)
low.swell((0, 0.2), (4, 0.6), (title - 2, 0.55), (title, 0.95), (title + 6, 0.8), (sun, 0.3), (sun + 1, 0.8))
pad.swell((0, 0), (5, 0.7), (title, 0.8), (sun, 0.5))
for i, (x, k) in enumerate([(3.0, 'A5'), (8.0, 'E6'), (8.6, 'D6'), (13.2, 'A5'), (13.8, 'E6'), (14.4, 'F#6')]):
    cel.note(x, 3, k, 42)
cello.tune(8.7, 0.95, 'D3:2 A3:3 -:1 G3:1 A3:2', 58)
cello.swell((0, 0.6), (8.7, 0.35), (11, 0.7), (13.5, 0.55), (17, 0.4), (title, 0.7), (title + 2, 1))
ooh.chord(10.5, title - 10.5, 'D4 A4', 40)
ooh.swell((10, 0), (13, 0.55), (title - 1, 0.95), (title + 1, 0.4))
# the lights begin to dance: the tune, for the first time
b = 0.6
t0 = title - 0.35
strings.swell((title - 3.2, 0.05), (title - 0.4, 0.85), (title + 3, 1), (title + 6.8, 0.75), (at('a4') + 1, 0.4), (sun - 0.5, 0.12), (sun + 0.5, 0.5))
strings.chord(title - 3.2, 3.0, 'A2 E3 A3 C#4', 70)
strings.bars(t0, 4 * b, [WIDE['D'], WIDE['Bm'], WIDE['G'], WIDE['A']], 84)
strings.chord(t0 + 16 * b, sun - t0 - 16 * b, 'D2 A2 D3 F#3 A3', 66)
high.swell((title - 1, 0.4), (title + 2, 0.95), (title + 7, 0.8), (at('a4') + 1.5, 0.3), (sun, 0.1))
tune(high, t0, b, [0, 1, 2, 3], 92)
tune(horn, t0, b, [0, 1, 2, 3], 62, up=-12)
horn.swell((title - 1, 0.5), (title + 3, 0.95), (title + 8, 0.6), (sun, 0.3), (sun + 1, 0.6))
high.note(t0 + 16 * b, 5.0, 'D5', 60)
choir.bars(t0, 4 * b, ['D4 F#4 A4', 'D4 F#4 B4', 'D4 G4 B4', 'E4 A4 C#5'], 72)
choir.chord(t0 + 16 * b, 5.5, 'D4 F#4 A4', 60)
choir.swell((title - 1, 0.3), (title + 2, 0.9), (title + 6, 0.8), (title + 10, 0.2), (sun, 0.2))
hands(t0, 4 * b, ['D', 'Bm', 'G', 'A', 'D'], 60)
t.sound(title - 3.4, cymbal(8, 3.2, 3), 0.55, 0.2)
timp.note(t0, 3, 'D2', 74)
low.bars(t0, 4 * b, ['D2', 'B1', 'G1', 'A1'], 78)
low.note(t0 + 16 * b, sun - t0 - 16 * b, 'D2', 58)

# ---- the Sun: slow, heavy gold --------------------------------------------------------------------------------------------------
burst = C['burst']
hit = burst + 1.1
n = 8
bar = (hit - sun - 0.4) / n
s0 = sun + 0.4
SUN = ['D2 A2 D3 F3', 'Bb1 F2 Bb2 D3', 'F2 C3 F3 A3', 'C2 G2 C3 E3', 'D2 A2 D3 F3', 'G1 D2 G2 Bb2', 'Bb1 F2 Bb2 D3', 'A1 E2 A2 C#3']
t.sound(sun - 0.4, fade(rumble(burst - sun + 2, 31), 2.5, 1.2), 0.45, wet=0.05)
bones.bars(s0, bar, SUN, 62)
horn.bars(s0, bar, ['A3 D4', 'Bb3 D4', 'A3 C4', 'G3 C4', 'A3 D4', 'Bb3 D4', 'Bb3 F4', 'A3 E4'], 60)
celli.bars(s0, bar, SUN, 72)
for i in range(n):
    x = s0 + i * bar
    for p in (bones, celli):
        p.swell((x, 0.5 + 0.03 * i), (x + bar * 0.45, 0.78 + 0.025 * i), (x + bar * 0.95, 0.52 + 0.04 * i))
    horn.swell((x + 0.1, 0.4 + 0.03 * i), (x + bar * 0.5, 0.75 + 0.03 * i), (x + bar * 0.95, 0.45 + 0.04 * i))
low.bars(s0, bar, ['D2', 'Bb1', 'F1', 'C2', 'D2', 'G1', 'Bb1', 'A1'], 74)
SHIMMER = ['D5 F5 A5 F5', 'D5 F5 Bb5 F5', 'C5 F5 A5 F5', 'C5 E5 G5 E5', 'D5 F5 A5 F5', 'D5 G5 Bb5 G5', 'D5 F5 Bb5 F5', 'C#5 E5 A5 E5']
for i, c in enumerate(SHIMMER):
    harp.arp(s0 + i * bar, s0 + (i + 1) * bar, c, bar / 8, 44 + i * 2)
high.bars(s0 + 2 * bar, bar, ['A4 C5', 'G4 C5', 'A4 D5', 'Bb4 D5', 'Bb4 F5', 'A4 E5'], 54)
high.swell((s0 + 2 * bar, 0.05), (s0 + 5 * bar, 0.5), (hit, 0.95), (hit + 1.5, 0.5), (C['wind'], 0.2))
timp.swell((hit - 3, 0.12), (hit - 0.1, 1), (hit + 4, 1))
for i in range(26):
    timp.note(hit - 2.8 + i * 0.108, 0.3, 'A1', 50 + i * 2)
t.sound(hit - 2.4, riser(2.4, 90, 2400, 12), 0.7)
t.sound(hit, boom(6, 70, 28, 4, 0.8), 0.7, wet=0.35)
t.sound(hit, swish(4.5, 0.12, 150, 1800, 13), 1.0, wet=0.5)
timp.note(hit, 4, 'D2', 100)
for p, c, v in [(bones, 'D2 A2 D3 F3', 88), (horn, 'A3 D4 F4', 84), (strings, 'D2 A2 D3 F3 A3 D4', 84), (low, 'D1 D2', 92), (choir, 'D4 F4 A4', 72)]:
    p.chord(hit, C['wind'] - hit + 0.4, c, v)
    p.swell((hit, 1), (hit + 1.6, 0.6), (C['wind'] - 1, 0.35), (C['wind'] + 0.5, 0.15))

# ---- the wind between the planets: four days in fourteen seconds ----------------------------------------------------------------
w0 = C['wind']
sh = C['shield']
t.sound(w0 - 1.0, fade(noise(sh - w0 + 3, 1800, 7000, 41) * wander(sh - w0 + 3, 1.5, 42, 0.3, 1)[:, None], 2, 2.5), 0.02, wet=0.2)
pad.bars(w0, (sh - w0) / 2, ['D3 A3 E4', 'G2 D3 A3'], 62)
pad.swell((w0, 0.6), (sh, 0.7), (sh + 10, 0.55))
low.note(w0, (sh - w0) / 2 + 0.3, 'D2', 56)
low.note(w0 + (sh - w0) / 2, (sh - w0) / 2, 'G1', 56)
low.swell((w0 + 0.6, 0.5), (sh, 0.5))
step = 0.24
cel.arp(w0 + 0.3, w0 + (sh - w0) / 2, 'D5 A5 E6 A5 D6 A5 E6 F6', step, 38, 5)
cel.arp(w0 + (sh - w0) / 2, sh - 0.4, 'D5 G5 A5 D6 E6 D6 A5 G5', step, 38, 5)
pizz.arp(w0 + 0.3, w0 + (sh - w0) / 2, 'D3 A3 D4 A3', step * 2, 50, 1)
pizz.arp(w0 + (sh - w0) / 2, sh - 0.4, 'G2 D3 G3 D3', step * 2, 50, 1)
flute.tune(end('c1') + 0.1, 0.5, 'A5:1 D6:2 E6:3', 46)

# ---- the shield: wonder, then the strain of a drawn bow --------------------------------------------------------------------------
snap = at('d5') + 0.75
press = at('d3')
b = (press - sh) / 6
FIELD = ['G2 D3 G3 B3', 'A2 E3 A3 C#4', 'B2 F#3 B3 D4', 'G2 D3 G3 B3', 'E2 B2 E3 G3', 'A2 E3 A3 D4']
strings.bars(sh, b, FIELD, 66)
strings.swell((sh, 0.2), (at('d1') + 2, 0.55), (end('d1') + 0.5, 0.78), (at('d2') + 2, 0.55), (press, 0.5))
ooh.bars(sh + b, b, ['E4 A4', 'F#4 B4', 'G4 B4', 'G4 B4', 'E4 A4'], 58)
ooh.swell((sh + b, 0.3), (end('d1'), 0.85), (press - 1, 0.6), (press + 1, 0.2))
low.bars(sh, b, ['G1', 'A1', 'B1', 'G1', 'E1', 'A1'], 64)
for i, c in enumerate(['G3 B3 D4 G4 A4 B4 D5 G5', 'A3 C#4 E4 A4 B4 C#5 E5 A5', 'B3 D4 F#4 B4 C#5 D5 F#5 B5', 'G3 B3 D4 G4 A4 B4 D5 G5', 'E3 G3 B3 E4 G4 B4 E5 G5', 'A3 D4 E4 A4 D5 E5 A5 D6']):
    harp.arp(sh + i * b, sh + (i + 1) * b - 0.01, c, b / 8, 52)
# a figure that will not let go, higher and louder until the lines break
k = int(round((snap - press) / 0.5))
q = (snap - press) / k
STRAIN = ['D3 A3 D4 A3', 'D3 A3 D4 A3', 'C3 G3 C4 G3', 'Bb2 F3 Bb3 F3', 'G2 D3 G3 D3', 'Bb2 F3 Bb3 D4', 'A2 E3 A3 C#4', 'A2 E3 A3 C#4']
for i in range(k):
    f = i / k
    c = keys(STRAIN[min(7, int(f * 8))])
    for j in range(2):
        short.note(press + (i + j / 2) * q, q * 0.42, c[(i * 2 + j) % 4], 58 + 34 * f + (8 if j == 0 and i % 2 == 0 else 0))
    if i % 4 == 0:
        timp.note(press + i * q, 1, 'D2' if f < 0.8 else 'A1', 46 + 40 * f)
        low.note(press + i * q, 4 * q, c[0] - 12, 66 + 16 * f)
short.swell((press, 0.5), (snap - 2, 0.85), (snap, 1), (snap + 0.4, 0.6))
low.swell((press, 0.55), (snap, 0.95), (snap + 0.2, 1), (snap + 5, 0.4))
timp.swell((press, 1), (snap + 5, 1))
high.bars(press + (snap - press) * 0.5, (snap - press) / 4, ['A4 D5', 'A4 E5'], 70)
high.swell((press + (snap - press) * 0.5, 0.1), (snap - 0.2, 0.95), (snap + 0.8, 0.3))
horn.bars(press + (snap - press) * 0.5, (snap - press) / 4, ['D4 F4', 'E4 A4'], 64)
horn.swell((press, 0.15), (press + (snap - press) * 0.5, 0.25), (snap - 0.1, 0.95), (snap, 1), (snap + 3, 0.4))
t.sound(snap - 3.6, riser(3.6, 160, 6500, 14), 0.95)
t.sound(snap, boom(5.5, 88, 32, 5, 1.0), 0.7, wet=0.4)
t.sound(snap - 3.2, cymbal(8, 3.2, 15), 0.7, -0.2)
r = np.random.default_rng(12)
for i in range(26):
    t.sound(snap + 0.1 + r.exponential(1.4), glass(r.choice([1174.7, 1318.5, 1480, 1760, 2349, 2637]), 1.4), 0.22 * r.uniform(0.4, 1), r.uniform(-0.8, 0.8), 0.6)
timp.note(snap, 4, 'G1', 104)
dive = C['dive']
for p, c, v in [(bones, 'G1 D2 G2 B2', 90), (horn, 'G3 B3 D4', 86), (strings, 'G2 D3 G3 B3 D4 G4', 86), (low, 'G1', 94), (choir, 'D4 G4 B4', 78)]:
    p.chord(snap, dive - snap + 0.6, c, v)
strings.swell((snap - 0.1, 0.3), (snap, 1), (snap + 2, 0.7), (dive, 0.4))
bones.swell((snap - 0.1, 0.5), (snap, 1), (snap + 2, 0.55), (dive, 0.25))
choir.swell((snap - 0.1, 0.4), (snap, 1), (snap + 2, 0.65), (dive, 0.45), (C['air'] - 0.5, 0.95), (C['air'] + 0.6, 0.15))

# ---- down the lines, faster and faster --------------------------------------------------------------------------------------------
air = C['air']
b = (air - dive) / 5
DOWN = ['E4 B3 G3 E3', 'D4 A3 F#3 D3', 'C4 G3 E3 C3', 'B3 G3 D3 B2', 'A3 E3 C#3 A2']
for i, c in enumerate(DOWN):
    short.arp(dive + i * b, dive + (i + 1) * b - 0.01, c, b / (8 + 2 * i), 66 + 5 * i, 1.0)
    harp.arp(dive + i * b, dive + (i + 1) * b - 0.01, [k + 24 for k in keys(c)], b / (8 + 2 * i), 46 + 4 * i, 3)
short.swell((dive, 0.6), (air - 0.4, 1), (air, 0.3))
strings.bars(dive, b, ['E2 B2 E3 G3', 'D2 A2 D3 F#3', 'C2 G2 C3 E3', 'G1 D2 G2 B2', 'A1 E2 A2 C#3'], 74)
strings.swell((dive + 0.3, 0.45), (air - 0.3, 0.95), (air + 0.8, 0.1))
choir.bars(dive, b, ['E4 G4 B4', 'F#4 A4 D5', 'G4 C5 E5', 'G4 B4 D5', 'A4 C#5 E5'], 66)
low.bars(dive, b, ['E2', 'D2', 'C2', 'G1', 'A1'], 74)
low.swell((dive + 0.4, 0.6), (air, 0.9), (air + 0.6, 0.5))
t.sound(air - 6.5, riser(6.5, 120, 5200, 16), 0.8)
t.sound(air - 0.1, swish(3, 0.05, 90, 900, 17), 0.9, wet=0.5)

# ---- among the atoms: hardly a sound, drops of light ----------------------------------------------------------------------------
climb = C['climb']
struck = at('e3') + 1.5
flash = end('e4') - 1.3
crowd = at('e5') + 1.6
pad.bars(air, (flash - air) / 3, ['B2 F#3 C#4', 'G2 D3 A3', 'E2 B2 F#3'], 58)
pad.swell((air, 0.4), (air + 2, 0.75), (flash, 0.6))
low.note(air + 0.2, (flash - air) / 3, 'B1', 48)
low.note(air + (flash - air) / 3, (flash - air) / 3, 'G1', 48)
low.note(air + 2 * (flash - air) / 3, (flash - air) / 3 - 0.3, 'E1', 48)
low.swell((air + 1, 0.5), (flash - 0.4, 0.5), (flash, 0.9), (climb, 0.9))
pizz.arp(air + 0.4, struck - 0.4, 'B3 F#4 C#4 F#4 B3 E4 C#4 F#4', 0.42, 44, 1)
r = np.random.default_rng(7)
SCALE = [987.8, 1108.7, 1318.5, 1480, 1760, 1975.5, 2217.5, 2637]
x = air + 0.6
while x < struck - 0.6:
    t.sound(x, glass(r.choice(SCALE), 2.2), 0.42 * r.uniform(0.4, 1), r.uniform(-0.8, 0.8), 0.7)
    x += r.uniform(0.25, 0.75)
# the atom is struck, holds its breath, and lets go
t.sound(struck, glass(740, 3.0, 0.9), 0.95, 0, 0.7)
t.sound(struck, boom(1.6, 120, 60, 8, 0.2), 0.35)
n_ = int((flash - struck - 0.2) * SR)
u = np.arange(n_) / SR
hum = np.sin(2 * np.pi * (370 + 6 * u) * u) * (0.6 + 0.4 * np.sin(2 * np.pi * (3 + 0.9 * u) * u)) * np.minimum(1, u / 0.8)
t.sound(struck + 0.2, fade(hum, 0.4, 0.12), 0.028, 0, 0.6)
slow.chord(struck + 1.5, flash - struck - 1.6, 'C#5 E5', 46)
slow.swell((struck, 0.1), (flash - 0.2, 0.8), (flash, 0.6), (crowd, 0.5), (climb, 1))
t.sound(flash, glass(1480, 4, 1), 1.5, 0, 0.9)
t.sound(flash, glass(2217.5, 4, 0.7), 0.8, 0.2, 0.9)
bells.note(flash, 5, 'F#5', 70)
bells.note(flash, 5, 'D5', 60)
choir.chord(flash, crowd - flash + 0.3, 'D4 F#4 A4 D5', 62)
choir.swell((air + 0.7, 0.1), (flash - 0.1, 0.1), (flash + 0.15, 0.8), (crowd, 0.4), (climb - 0.6, 1), (climb + 2, 0.4))
low.note(flash, crowd - flash, 'D2', 60)
b = (climb - crowd) / 4
CROWD = ['D3 A3 D4 F#4', 'G2 D3 B3 G4', 'E3 B3 E4 G4', 'A2 E3 C#4 A4']
slow.bars(crowd, b, CROWD, 74)
choir.bars(crowd, b, ['D4 F#4 A4', 'D4 G4 B4', 'E4 G4 B4', 'E4 A4 C#5'], 66)
low.bars(crowd, b, ['D2', 'G1', 'E1', 'A1'], 66)
for i, c in enumerate(CROWD):
    ks = [k + 24 for k in keys(c)]
    for part, st, v in [(cel, b / 8, 40), (harp, b / 12, 42), (pizz, b / 4, 50)]:
        part.arp(crowd + i * b, crowd + (i + 1) * b - 0.01, ks if part is not pizz else [k - 12 for k in ks], st, v + 6 * i, 3)
x = crowd
while x < climb - 0.5:
    g = (x - crowd) / (climb - crowd)
    t.sound(x, glass(r.choice(SCALE), 1.8), 0.32 * r.uniform(0.3, 0.8) * (0.5 + g), r.uniform(-0.9, 0.9), 0.7)
    x += r.exponential(0.42 - 0.3 * g)
t.sound(climb - 3.4, cymbal(8, 3.4, 18), 0.6, 0.2)

# ---- the colours: the tune, one bar for each breath --------------------------------------------------------------------------------
oval = C['oval']
bars = 11
bar = (oval - climb) / bars
beat = bar / 4
COL = ['D', 'Bm', 'G', 'A', 'Bm', 'F#m', 'Gadd', 'Em', 'Gm', 'D', 'Asus']
strings.bars(climb, bar, [WIDE[c] for c in COL], 70)
strings.swell((climb - 0.1, 0.4), (climb + 1, 0.75), (at('f2'), 0.55), (at('f3'), 0.6), (at('f3') + 5, 0.8), (end('f3'), 0.5), (at('f4'), 0.6), (oval, 0.35))
low.bars(climb, bar, ['D2', 'B1', 'G1', 'A1', 'B1', 'F#1', 'G1', 'E1', 'G1', 'D2', 'A1'], 66)
low.swell((climb + 0.2, 0.6), (oval, 0.5))
tune(cello, climb, beat, [0, 1, 2, 3], 74, up=-12)
horn.tune(climb + 4 * bar, beat, 'F#4:3 E4:1 | C#4:4 | D4:2 E4:1 F#4:1 | G4:3 E4:1', 60)
horn.swell((climb, 0.3), (climb + 4 * bar, 0.45), (climb + 6.5 * bar, 0.8), (climb + 8 * bar, 0.4), (oval, 0.3))
flute.tune(climb + 8 * bar, beat, 'Bb5:2 A5:1 G5:1 | F#5:3 E5:1 | D5:4', 50)
cello.swell((climb, 0.6), (climb + 2 * bar, 0.85), (climb + 4 * bar, 0.5), (oval, 0.6))
hands(climb, bar, COL, 50)
cel.bars(climb + 8 * bar, bar / 2, ['G5 Bb5', 'D6', 'F#5 A5', 'D6', 'E5 A5', 'D6'], 42)

# ---- the ring from space: a slow turning dance, in threes -----------------------------------------------------------------------------
shore = C['shore']


def turning(t0, t1, chords, up, v=60, sing=True):
    b3 = (t1 - t0) / (len(chords) * 3)
    for i, (bass, mid, top) in enumerate(chords):
        x = t0 + i * 3 * b3
        low.note(x, 3 * b3, key(bass) + up, v)
        for j in (1, 2):
            harp.chord(x + j * b3, b3 * 2.5, [k + up for k in keys(mid)], v - 10)
        cel.note(x, b3 * 3, key(top) + up, v - 14)
        cel.note(x + 1.5 * b3, b3 * 2, key(top) + up + 7, v - 20)
        slow.chord(x, 3 * b3 + 0.25, [k + up for k in keys(mid)], v)
        if sing:
            ooh.chord(x, 3 * b3 + 0.25, [k + up + 12 for k in keys(mid)[-2:]], v - 4)


turning(oval, shore, [('D2', 'F#3 A3 D4', 'A5'), ('E2', 'E3 G#3 B3', 'B5'), ('G1', 'D3 G3 B3', 'D6'), ('D2', 'F#3 A3 D4', 'A5'), ('B1', 'F#3 B3 D4', 'F#5'), ('E2', 'E3 G#3 B3', 'G#5'), ('G1', 'D3 G3 B3', 'B5'), ('A1', 'E3 A3 C#4', 'C#6')], 0)
slow.swell((oval - 0.3, 0.3), (oval + 1.5, 0.75), (shore, 0.4))
ooh.swell((oval - 0.2, 0.3), (oval + 2, 0.85), (shore - 1, 0.6), (shore + 0.8, 0.1))

# ---- on the shore again ------------------------------------------------------------------------------------------------------------------
south = C['south']
t.sound(shore - 1, fade(wind(south - shore + 2, 23, 400, 0.3), 1.2, 1.2), 0.6, wet=0.1)
b = (south - shore) / 16
piano.tune(shore + 0.1, b, 'A4:1 D5:2 E5:1 F#5:3 E5:1 D5:1 G5:2 F#5:1 E5:4', 52)
for i, c in enumerate(['D3 A3 F#4', 'B2 F#3 D4', 'G2 D3 B3', 'A2 E3 C#4']):
    piano.chord(shore + 0.1 + i * 4 * b, 4.4 * b, c, 44, 0.05)
cello.bars(shore, 4 * b, ['D2 A2', 'B2', 'G2 D3', 'A2 E3'], 52)
cello.swell((shore, 0.5), (south, 0.45))

# ---- the far south, and the great storms -----------------------------------------------------------------------------------------------------
storm = C['storm']
last = C['last']
turning(south, storm, [('F2', 'A3 C4 F4', 'C6'), ('G2', 'G3 B3 D4', 'D6'), ('Bb1', 'F3 Bb3 D4', 'F6'), ('F2', 'A3 C4 F4', 'C6'), ('C2', 'G3 C4 E4', 'E6')], 0, 58)
slow.swell((south, 0.4), (south + 1.5, 0.75), (storm, 0.6), (storm + 1, 0.4))
ooh.swell((south, 0.3), (south + 2, 0.8), (storm, 0.5))
b = (last - storm) / 4
ST = ['D2 A2 D3 F3', 'Bb1 F2 Bb2 D3', 'C2 G2 C3 E3', 'A1 E2 A2 C#3']
strings.bars(storm, b, ['D3 A3 D4 F4', 'D3 F3 Bb3 F4', 'E3 G3 C4 G4', 'E3 A3 C#4 A4'], 78)
bones.bars(storm, b, ST, 64)
low.bars(storm, b, ['D2', 'Bb1', 'C2', 'A1'], 76)
horn.bars(storm, b, ['F4 A4', 'F4 Bb4', 'G4 C5', 'A4 C#5'], 62)
for p, lo, hi in [(strings, 0.35, 0.95), (bones, 0.3, 0.85), (horn, 0.3, 0.9), (low, 0.5, 0.9)]:
    p.swell((storm, lo), (last - 1.4, hi), (last + 0.5, 0.1))
for i, c in enumerate(['D4 A3 F3 D3', 'D4 Bb3 F3 D3', 'E4 C4 G3 E3', 'E4 C#4 A3 E3']):
    short.arp(storm + i * b, storm + (i + 1) * b - 0.01, c, b / 12, 58 + 7 * i, 1)
short.swell((storm, 0.5), (last - 1, 1), (last, 0.3))
t.sound(last - 4.2, cymbal(8, 2.9, 19), 0.5, -0.2)
timp.note(last - 1.25, 3, 'A1', 74)

# ---- what you are watching -----------------------------------------------------------------------------------------------------------------
show = m['storm']
t.sound(last - 1, fade(wind(SEC - last + 1, 25, 390, 0.3), 1.5, 3), 0.6, wet=0.1)
b = (show - last) / 20
piano.tune(last + 0.2, b, 'A4:1 D5:2 E5:1 F#5:3 E5:1 D5:1 G5:2 F#5:1 E5:4', 54)
for i, c in enumerate(['D3 A3 F#4', 'B2 F#3 D4', 'G2 D3 B3', 'A2 E3 C#4']):
    piano.chord(last + 0.2 + i * 4 * b, 4.4 * b, c, 46, 0.05)
slow.bars(last + 8 * b, 4 * b, ['D3 G3 B3', 'E3 A3 C#4', 'E3 A3 C#4 E4'], 66)
slow.swell((last + 8 * b, 0.05), (last + 14 * b, 0.45), (show, 1), (show + 0.8, 0.3))
low.note(last + 12 * b, 8 * b, 'A1', 66)
low.swell((last + 8 * b, 0.3), (show, 0.95))
t.sound(show - 4, cymbal(9, 4, 20), 0.9, 0.1)
for i in range(26):
    timp.note(show - 2.6 + i * 0.1, 0.3, 'A1', 40 + i * 2.2)

# ---- the storm of light: everybody -------------------------------------------------------------------------------------------------------
fin = SEC - 4.6
bars = 6
bar = (fin - show) / bars
beat = bar / 4
BIG = ['D', 'Bm', 'G', 'A', 'Gadd', 'Asus']
strings.bars(show, bar, [WIDE[c] for c in BIG] , 96)
bones.bars(show, bar, [' '.join(WIDE[c].split()[:4]) for c in BIG], 80)
low.bars(show, bar, ['D2', 'B1', 'G1', 'A1', 'G1', 'A1'], 92)
for i, b_ in enumerate([0, 1, 2, 3, 6, 7]):
    for part, v, up in [(high, 108, 0), (high, 92, 12), (horn, 90, -12), (choir, 88, 0)]:
        part.tune(show + i * bar, beat, TUNE[b_], v, up=up)
choir.bars(show, bar, ['D4 F#4 A4', 'D4 F#4 B4', 'D4 G4 B4', 'E4 A4 C#5', 'D4 G4 B4', 'E4 A4 D5'], 78)
hands(show, bar, BIG, 70, up=24)
for i in range(bars):
    timp.note(show + i * bar, 2, ['D2', 'B1', 'G1', 'A1', 'G1', 'A1'][i], 96)
    timp.note(show + (i + 0.75) * bar, 1, ['D2', 'B1', 'G1', 'A1', 'G1', 'A1'][i], 70)
for p, c, v in [(strings, 'D2 A2 D3 F#3 A3 D4', 92), (bones, 'D2 A2 D3 F#3', 74), (high, 'D5 F#5 A5', 86), (choir, 'D4 F#4 A4 D5', 82), (low, 'D1 D2', 90), (horn, 'A3 D4 F#4', 76)]:
    p.chord(fin, SEC - fin + 0.5, c, v)
for p in (strings, bones, high, choir, low, horn):
    p.swell((show - 0.05, 0.6), (show + 0.3, 1), (m['credits'], 0.95), (fin, 0.95), (fin + 1.2, 0.8), (SEC - 0.4, 0.05))
timp.note(fin, 4, 'D2', 100)
t.sound(fin - 3, cymbal(8, 3, 22), 0.7, -0.1)
t.sound(show, boom(5, 60, 30, 9, 0.4), 0.6, wet=0.4)
harp.arp(fin, fin + 1.4, 'D3 A3 D4 F#4 A4 D5 F#5 A5 D6 F#6', 0.13, 66, 12)

out = f'{ROOT}/public/films/aurora.mp3'
if 'music' in sys.argv:
    out = f'{os.environ.get("WORK", "/tmp")}/aurora-music.mp3'
mix('aurora', t, m, out, only='music' if 'music' in sys.argv else None)
print(out, os.path.getsize(out) // 1024, 'kB')
