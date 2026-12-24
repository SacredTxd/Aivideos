"""A small orchestra for the films: notes go in, one mixed sound track comes out.

A film's own script (aurora_score.py, dinosaurs_score.py) writes the notes with the helpers here. The instruments are played by
FluidSynth from the FluidR3 GM sound font (MIT licence, Frank Wen); wind, booms and shimmers are made from noise and sine waves.
The commentary clips come from dev/films/voice/<film>. Times are in seconds into the film, so the music can be cut to the pictures.
"""
import json
import math
import os
import re
import struct
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt

SR = 44100
FONT = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
STEPS = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
rng = np.random.default_rng(66)
# how far the loud and the quiet parts of the music are brought together (0 not at all, 1 all the same)
EVEN = 0.48


def marks(film):
    out = subprocess.run(['node', f'{HERE}/marks.mjs', film], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def key(name):
    """'F#4' as a MIDI number"""
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', name)
    return 12 * (int(m[3]) + 1) + STEPS[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]


def keys(names):
    return [key(n) for n in names.split()] if isinstance(names, str) else list(names)


class Part:
    """One instrument, on a stave of its own."""

    def __init__(self, program, gain=1.0, pan=0.0, hall=0.3, low=None, high=None, loose=0.012):
        self.program, self.gain, self.pan, self.hall, self.low, self.high, self.loose = program, gain, pan, hall, low, high, loose
        self.notes, self.swells = [], []

    def note(self, t, dur, k, v=70):
        t += rng.uniform(-self.loose, self.loose)
        self.notes.append((max(0.0, t), max(0.05, dur), key(k) if isinstance(k, str) else k, int(np.clip(v + rng.uniform(-4, 4), 1, 127))))

    def chord(self, t, dur, names, v=70, spread=0.0):
        for i, k in enumerate(keys(names)):
            self.note(t + i * spread, dur - i * spread, k, v)

    def bars(self, t, bar, chords, v=70, tie=0.12):
        """one chord after another, each `bar` long, held a little into the next"""
        for i, c in enumerate(chords):
            if c:
                self.chord(t + i * bar, bar * (1 + tie), c, v[i] if isinstance(v, (list, tuple)) else v)

    def tune(self, t, beat, line, v=80, tie=0.06, up=0):
        """'A4:1 D5:2 -:1' : note and length in beats; - is a rest"""
        for w in line.split():
            if w == '|':
                continue
            n, d = w.split(':')
            d = float(d) * beat
            if n != '-':
                self.note(t, d + tie, key(n) + up, v)
            t += d
        return t

    def arp(self, t, until, names, step, v=60, hold=3.0, shape=None):
        ks = keys(names)
        i = 0
        while t < until - 1e-6:
            accent = 1.12 if i % len(ks) == 0 else 1.0
            self.note(t, step * hold, ks[i % len(ks)], (v(t) if callable(v) else v) * accent)
            t += step * (shape(t) if shape else 1)
            i += 1

    def swell(self, *points):
        """(time, 0 to 1) : how hard they play, as one breath"""
        self.swells.extend(points)

    def midi(self, path, seconds):
        ev = []
        ev.append((0, 0, bytes([0xC0, self.program])))
        ev.append((0, 0, bytes([0xB0, 7, 110])))
        ev.append((0, 0, bytes([0xB0, 91, 0])))
        ev.append((0, 0, bytes([0xB0, 93, 0])))
        if self.swells:
            pts = sorted(self.swells)
            ts, vs = [p[0] for p in pts], [p[1] for p in pts]
            last = None
            for i in range(int(seconds * 20)):
                x = int(round(20 + 107 * float(np.interp(i / 20, ts, vs))))
                if x != last:
                    ev.append((i / 20, 1, bytes([0xB0, 11, x])))
                    last = x
        for t, d, k, v in self.notes:
            ev.append((t, 3, bytes([0x90, k, v])))
            ev.append((t + d, 2, bytes([0x80, k, 0])))
        ev.sort(key=lambda e: (e[0], e[1]))
        body = bytearray(b'\x00\xff\x51\x03' + (500000).to_bytes(3, 'big'))
        now = 0
        for t, _, m in ev:
            tick = int(round(t * 1000))
            body += _varlen(tick - now) + m
            now = tick
        body += b'\x00\xff\x2f\x00'
        with open(path, 'wb') as f:
            f.write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 500) + b'MTrk' + struct.pack('>I', len(body)) + bytes(body))


def _varlen(n):
    out = [n & 0x7F]
    n >>= 7
    while n:
        out.append((n & 0x7F) | 0x80)
        n >>= 7
    return bytes(reversed(out))


def band(x, low=None, high=None, order=2):
    if low:
        x = sosfilt(butter(order, low, 'highpass', fs=SR, output='sos'), x, axis=0)
    if high:
        x = sosfilt(butter(order, high, 'lowpass', fs=SR, output='sos'), x, axis=0)
    return x


def hall(seconds=2.9, seed=5):
    """the echo of a large hall: noise that dies away, the high notes first"""
    r = np.random.default_rng(seed)
    n = int(SR * seconds * 1.25)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for lo, hi, rt in [(None, 350, 1.15), (350, 1400, 1.0), (1400, 4200, 0.72), (4200, None, 0.42)]:
        noise = band(r.standard_normal((n, 2)), lo, hi)
        out += noise * np.exp(-6.9 * t / (seconds * rt))[:, None]
    out *= np.minimum(1, t / 0.03)[:, None] ** 0.7
    return out / np.sqrt((out ** 2).sum(axis=0)).mean()


class Track:
    def __init__(self, seconds):
        self.seconds = seconds
        self.n = int((seconds + 0.5) * SR)
        self.parts = {}
        self.dry = np.zeros((self.n, 2))
        self.wet = np.zeros((self.n, 2))
        self.fx = np.zeros((self.n, 2))

    def part(self, name, program, **o):
        self.parts[name] = Part(program, **o)
        return self.parts[name]

    def sound(self, t, x, gain=1.0, pan=0.0, wet=0.25):
        """lay a made sound in at a time"""
        x = np.asarray(x)
        if x.ndim == 1:
            a = (pan + 1) * math.pi / 4
            x = np.stack([x * math.cos(a), x * math.sin(a)], axis=1) * math.sqrt(2)
        i = int(t * SR)
        if i < 0:
            x, i = x[-i:], 0
        x = x[: max(0, self.n - i)] * gain
        self.fx[i:i + len(x)] += x
        self.wet[i:i + len(x)] += x * wet

    def play(self):
        with tempfile.TemporaryDirectory() as d:
            def one(item):
                name, p = item
                if not p.notes:
                    return name, None
                p.midi(f'{d}/{name}.mid', self.seconds)
                subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.6', '-r', str(SR), '-O', 'float', '-T', 'wav', '-F', f'{d}/{name}.wav', FONT, f'{d}/{name}.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{d}/{name}.wav', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
                return name, np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)
            with ThreadPoolExecutor(3) as ex:
                for name, x in ex.map(one, self.parts.items()):
                    if x is None:
                        continue
                    p = self.parts[name]
                    x = band(x[: self.n], p.low, p.high)
                    # a little narrower than the font has it, then placed
                    mid = x.mean(axis=1, keepdims=True)
                    x = mid + (x - mid) * 0.7
                    x = x * np.array([math.cos((p.pan + 1) * math.pi / 4), math.sin((p.pan + 1) * math.pi / 4)]) * math.sqrt(2) * p.gain
                    self.dry[: len(x)] += x * (1 - p.hall * 0.5)
                    self.wet[: len(x)] += x * p.hall
        room = hall()
        echo = np.stack([fftconvolve(self.wet[:, c], room[:, c])[: self.n] for c in range(2)], axis=1)
        return self.dry + self.fx + echo


# ---- made sounds ---------------------------------------------------------------------------------------------------------------

def curve(seconds, *points):
    t = np.arange(int(seconds * SR)) / SR
    return np.interp(t, [p[0] for p in points], [p[1] for p in points])


def noise(seconds, low=None, high=None, seed=1, stereo=True):
    r = np.random.default_rng(seed)
    x = r.standard_normal((int(seconds * SR), 2 if stereo else 1))
    x = band(x, low, high)
    x = x / (np.sqrt((x ** 2).mean()) + 1e-9)
    return x if stereo else x[:, 0]


def wander(seconds, rate, seed=1, low=0.0, high=1.0):
    """a slow, uneven rise and fall"""
    r = np.random.default_rng(seed)
    n = max(4, int(seconds * rate) + 4)
    k = r.uniform(low, high, n)
    x = np.linspace(0, n - 3.001, int(seconds * SR))
    i = x.astype(int)
    u = x - i
    u = u * u * (3 - 2 * u)
    return k[i] * (1 - u) + k[i + 1] * u


def wind(seconds, seed=1, pitch=420.0, whistle=0.3):
    base = noise(seconds, 90, 700, seed) * wander(seconds, 0.32, seed + 1, 0.25, 1)[:, None]
    air = noise(seconds, pitch, pitch * 2.2, seed + 2) * (wander(seconds, 0.45, seed + 3) ** 2)[:, None] * whistle
    return (base * 0.7 + air) * 0.12


def boom(seconds=5.0, f0=62.0, f1=26.0, seed=3, crack=0.5):
    """a great soft blow, far below the voice"""
    t = np.arange(int(seconds * SR)) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 3.2)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (3.6 / seconds)) * np.minimum(1, t / 0.006)
    x = np.tanh(x * 1.6)
    n = noise(seconds, 60, 900, seed, False) * np.exp(-t * 5.5) * crack
    return (x + n * 0.35) * 0.6


def riser(seconds, low=200.0, high=5000.0, seed=4):
    """air that rushes nearer: the band of the noise climbs and the sound grows"""
    n = int(seconds * SR)
    out = np.zeros((n, 2))
    src = noise(seconds, 60, 12000, seed)
    parts = 7
    for i in range(parts):
        c = low * (high / low) ** (i / (parts - 1))
        x = band(src, c * 0.75, c * 1.35)
        u = np.linspace(0, 1, n)
        out += x * np.exp(-((u * (parts - 1) - i) ** 2) / 1.3)[:, None]
    u = np.linspace(0, 1, n)
    return out * (u ** 2.4)[:, None] * 0.16


def swish(seconds, centre=0.45, low=200, high=2500, seed=6):
    n = int(seconds * SR)
    u = np.linspace(0, 1, n)
    e = np.where(u < centre, (u / centre) ** 2, np.exp(-(u - centre) * 6))
    return noise(seconds, low, high, seed) * e[:, None] * 0.16


def cymbal(seconds, up, seed=8):
    """a hanging cymbal rolled louder until `up`, then left to ring"""
    t = np.arange(int(seconds * SR)) / SR
    e = np.where(t < up, (t / up) ** 2.6, np.exp(-(t - up) * 1.5))
    x = noise(seconds, 2600, 13000, seed)
    r = np.random.default_rng(seed)
    ring = sum(np.sin(2 * np.pi * f * t + r.uniform(0, 6)) for f in r.uniform(2200, 9000, 22)) / 22
    return (x * 0.11 + ring[:, None] * 0.09) * e[:, None]


def glass(f, seconds=2.6, bright=0.5):
    """a drop of light: a struck glass"""
    t = np.arange(int(seconds * SR)) / SR
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for m, a, d in [(1, 1, 2.2), (2.76, bright * 0.5, 4.5), (5.4, bright * 0.25, 9), (8.9, bright * 0.1, 16)])
    return x * np.minimum(1, t / 0.002) * 0.14


def rumble(seconds, seed=9, high=95):
    return noise(seconds, 18, high, seed) * wander(seconds, 0.9, seed + 1, 0.45, 1)[:, None] * 0.16


def fade(x, a=0.5, b=0.5):
    n = len(x)
    e = np.minimum(1, np.arange(n) / max(1, a * SR)) * np.minimum(1, np.arange(n)[::-1] / max(1, b * SR))
    return x * (e[:, None] if x.ndim == 2 else e)


# ---- the mix -------------------------------------------------------------------------------------------------------------------

def voice(film, m, seconds):
    """the commentary, every line in its place"""
    n = int((seconds + 0.5) * SR)
    out = np.zeros(n)
    for id_, (a, _) in m['line'].items():
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{HERE}/voice/{film}/{id_}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
        i = int(a * SR)
        x = x[: n - i]
        out[i:i + len(x)] += x
    out = band(out, 75)
    # an even voice: loud words a little softer, soft ones a little louder
    e = np.sqrt(sosfiltfilt(butter(1, 6, 'lowpass', fs=SR, output='sos'), out ** 2).clip(1e-9))
    speech = e > 0.012
    level = np.exp(np.log(e[speech]).mean())
    gain = np.where(speech, (level / e) ** 0.35, 1.0)
    gain = sosfiltfilt(butter(1, 5, 'lowpass', fs=SR, output='sos'), gain).clip(0.5, 1.8)
    out = out * gain
    return out / np.sqrt((out[speech] ** 2).mean())


def mix(film, track, m, out, voice_db=-19.0, music_db=-19.5, duck_db=-9.0, only=None):
    music = track.play()
    # the quiet scenes a little louder, the great ones a little softer: a film is not watched in a concert hall
    e = np.sqrt(sosfiltfilt(butter(1, 0.22, 'lowpass', fs=SR, output='sos'), (music ** 2).mean(axis=1)).clip(1e-12))
    mid = np.exp(np.log(e.clip(e.max() * 1e-3)).mean())
    music *= ((mid / e.clip(mid * 0.12)) ** EVEN).clip(0.3, 3.2)[:, None]
    loud = np.sqrt((music ** 2).mean())
    music *= 10 ** (music_db / 20) / loud
    say = voice(film, m, track.seconds) * 10 ** (voice_db / 20)
    # the music bows before the voice and comes back between the lines
    talk = np.zeros(track.n)
    for a, b in m['line'].values():
        talk[max(0, int((a - 0.45) * SR)):int((b + 0.35) * SR)] = 1
    talk = sosfiltfilt(butter(1, 0.55, 'lowpass', fs=SR, output='sos'), talk).clip(0, 1)
    duck = 10 ** (duck_db * talk / 20)
    # where the voice lives (1 to 4 kHz) the music gives way a little more
    presence = band(band(music, 900), None, 4200)
    music = (music - presence * (talk * 0.35)[:, None]) * duck[:, None]
    room = hall(0.7, 11)
    near = np.stack([fftconvolve(say, room[: int(SR * 0.5), c])[: track.n] for c in range(2)], axis=1)
    full = music + say[:, None] + near * 0.045
    if only == 'music':
        full = music
    # no peak above -1.5 dB: a soft knee
    top = 10 ** (-1.5 / 20)
    knee = top * 0.72
    a = np.abs(full)
    full = np.where(a > knee, np.sign(full) * (knee + (top - knee) * np.tanh((a - knee) / (top - knee))), full)
    e = np.minimum(1, (track.n - np.arange(track.n)) / (SR * 0.6))
    full = full * e[:, None]
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-t', str(track.seconds), '-c:a', 'libmp3lame', '-b:a', '112k', out], input=full.astype(np.float32).tobytes(), check=True)
    report(full, m, music, say)


def report(full, m, music, say):
    db = lambda x: 20 * math.log10(max(1e-6, float(np.sqrt((x ** 2).mean()))))
    print('whole', round(db(full), 1), 'dB, peak', round(20 * math.log10(np.abs(full).max()), 1))
    row = []
    for id_, (a, b) in m['line'].items():
        s = slice(int(a * SR), int(b * SR))
        row.append(f'{id_} {db(say[s]) - db(music[s].mean(axis=1)):.0f}')
    print('voice above the music, dB:', ', '.join(row))
    step = 5
    print('music every 5 s:', ' '.join(f'{db(music[int(t * SR):int((t + step) * SR)]):.0f}' for t in range(0, int(len(music) / SR) - step, step)))
