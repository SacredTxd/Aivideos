#!/usr/bin/env python3
"""Cuts the star catalogue down to what the night sky shows: every star to magnitude 4.75, the lines of the 88
constellations, and the names of the bright stars. Input: the `data` folder of the npm package d3-celestial 0.7.35
(BSD-3-Clause, Olaf Frohn; positions, magnitudes and colours from the XHIP Extended Hipparcos Compilation).

    python3 -I tools/stars.py <path to d3-celestial/data> > src/world/stars.data.ts
"""
import json, sys

src = sys.argv[1]
load = lambda n: json.load(open(f'{src}/{n}', encoding='utf-8'))
LIMIT = 4.75
names = load('starnames.json')
flat, named = [], []
for f in sorted(load('stars.6.json')['features'], key=lambda f: f['properties']['mag']):
    ra, dec = f['geometry']['coordinates']
    mag, bv = f['properties']['mag'], float(f['properties']['bv'] or 0.6)
    if mag > LIMIT:
        continue
    ra %= 360
    n = names.get(str(f['id']), {})
    if n.get('name') and mag <= 3.0:
        named.append((n['name'], n.get('c', ''), round(ra, 2), round(dec, 2), round(mag, 2)))
    flat += [round(ra * 100), round(dec * 100), round(mag * 100), round(bv * 100)]
lines, titles = {}, {}
for f in load('constellations.lines.json')['features']:
    lines[f['id']] = [[round(v * 10) for p in part for v in (p[0] % 360, p[1])] for part in f['geometry']['coordinates']]
for f in load('constellations.json')['features']:
    p = f['properties']
    titles[f['id']] = [p['name'], p['en']]
out = sys.stdout
out.write('// Made by tools/stars.py from d3-celestial 0.7.35 (BSD-3-Clause, see ASSETS.md). Do not edit by hand.\n')
out.write('// Right ascension and declination are for the epoch J2000.\n\n')
out.write('/** every star to magnitude 4.75, brightest first: right ascension and declination in hundredths of a degree, magnitude and B-V colour in hundredths */\n')
out.write('export const STARS: number[] = [' + ','.join(map(str, flat)) + '];\n\n')
out.write('/** bright stars with a name: name, constellation, right ascension and declination in degrees, magnitude */\n')
out.write('export const STAR_NAMES: [name: string, constellation: string, ra: number, dec: number, mag: number][] = ' + json.dumps(named, ensure_ascii=False, separators=(',', ':')) + ';\n\n')
out.write('/** the lines of each constellation as runs of right ascension and declination, in tenths of a degree */\n')
out.write('export const LINES: Record<string, number[][]> = ' + json.dumps(lines, separators=(',', ':')) + ';\n\n')
out.write('/** each constellation\'s Latin name and what it means */\n')
out.write('export const CONSTELLATIONS: Record<string, [latin: string, english: string]> = ' + json.dumps(titles, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(flat) // 4, 'stars', len(named), 'named', len(lines), 'constellations', file=sys.stderr)
