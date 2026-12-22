# Virtual science centre: project rules

- British spelling in all on-screen text and comments (colour, centre, behaviour, practise as a verb, programme). Write sulfur, not sulphur.
- 1 unit = 1 metre. +x is east, +z is south, y is up.
- Use g = 10 N/kg in every calculation, and seawater density 1025 kg/m³.
- Never change station science without asking the owner. Station wording, numbers and check answers live in `src/stations/data` and must match the build brief.
- Double-check every piece of science yourself before it goes in: the working, the units, the direction of every force and arrow, and the syllabus wording. The owner checks once, at the very end, so nothing unverified is left for them to catch. Every number a station shows must also be worked in a unit test.
- Interactive means handling the exhibit, as in a science museum: the student grabs, pushes, turns, cranks, pulls or pours the real object in the world, and the scene answers. A slider or panel control is used only where there is truly nothing to handle, and the station's file says why. Buttons and keys that do the same as the hand action stay as the accessible alternative.
- The museum is one connected place. No portals, loading doors or scene swaps: the student walks from the campus into every hall.
- Keep station content in `src/stations/data`, quest and XP values in `src/game/data.ts`. No science in character dialogue beyond what the stations say.
- Never store or send names, email addresses or other personal data.
- Log every third-party asset in `ASSETS.md`. No brand logos or airline liveries.
- Halls that are out of sight are hidden, not drawn. Dispose geometry, materials and textures of anything that is rebuilt or removed.
- Budgets (section 11 of the brief): under 150 draw calls and 500 000 triangles at high, 200 000 at low.
- Run `npm test` before each commit. `npm run build` and `npm run lint` must pass.
- Commit at the end of each step and add a line to `CHANGELOG.md`.
