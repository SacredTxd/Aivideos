# Changelog

## 0.1.0: first playable slice (22 December 2026)

One corner of the campus, playable end to end.

- Project set up: Vite, TypeScript, three.js, three-mesh-bvh, zod, Vitest, Playwright, ESLint. Hosted build in `dist/`, offline single file in `dist-single/`.
- Renderer with the HDR, bloom and tone-mapping pipeline from the stylised realism previews, and low, medium and high presets. Auto picks a preset from the graphics chip and steps down if frames stay slow.
- Third-person player with capsule collision against a bounds tree, a follow camera that shortens when something is in the way, keyboard and mouse, touch joystick, and click or tap to walk.
- Campus in stylised realism: entrance building and forecourt with a reflecting pool and map totem, paths, hedges, rain trees and palms, the herb garden (five herb beds, pergola, potting corner), the playground (seesaw, swings, slide, sandpit) and three hall gateways that read "Opening soon". A plain-blocks version of the same layout stays for tests.
- One rigged character shared by the student and the centre's staff: skin tones, hair, headwear (cap, headscarf, turban, sun hat), glasses, outfits and colours, with idle, walk, run, jump, talk and wave. A designer panel changes the look at any time.
- Seesaw station end to end: ring, question, pushing the 300 N crate along the beam in the world (drag, buttons or keys), explanation with a diagram, two checks, passport stamp and XP.
- Quests (Find your balance, Grand tour, Herb hunt), XP, level titles and badges, with progress saved in the browser. No personal data is asked for or stored.
- Interface: start screen, HUD with quest tracker, dialogue, station panels, passport, map, settings (graphics, look sensitivity, text size, reduced motion, volume), help, F3 performance readout, synthesised sounds.
- Tests: 39 unit tests (formulas, station data against the schema, quest, XP and badge rules, progress store) and 8 end-to-end tests that play the slice in Chromium at desktop and touch-tablet sizes.

### Performance record

Worst case over eight viewpoints at 1280 x 720 (`node dev/measure.mjs`). Counts include the shadow pass and post-processing.

| Preset | Draw calls | Triangles | Brief's limit |
| --- | --- | --- | --- |
| High | 81 | 415 000 | 150 calls, 500 000 triangles |
| Medium | 81 | 348 000 | |
| Low | 48 | 164 000 | 200 000 triangles |

The offline single file is about 1 MB (first-load limit in the brief: 8 MB). Frame rates have not been measured on real hardware yet: the build machine renders in software.

### Not done yet

- WebKit (Safari, iPad) has not been run: only Chromium was available.
- No test on a real school laptop, iPad or phone.
- The station's wording and numbers follow the draft in section 17 of the brief and wait for the owner's check.
- Class login, leaderboards, mini-games and the three halls.
