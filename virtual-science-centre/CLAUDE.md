# Virtual science centre: project rules

- British spelling in all on-screen text and comments (colour, centre, behaviour, practise as a verb, programme). Write sulfur, not sulphur.
- 1 unit = 1 metre. +x is east, +z is south, y is up.
- Use g = 10 N/kg in every calculation, and seawater density 1025 kg/m³.
- Never change station science without asking the owner. Station wording, numbers and check answers live in `src/stations/data` and must match the build brief.
- Keep station content in `src/stations/data`, quest and XP values in `src/game/data.ts`. No science in character dialogue beyond what the stations say.
- Never store or send names, email addresses or other personal data.
- Log every third-party asset in `ASSETS.md`. No brand logos or airline liveries.
- Dispose geometry, materials and textures when leaving a hall.
- Budgets (section 11 of the brief): under 150 draw calls and 500 000 triangles at high, 200 000 at low.
- Run `npm test` before each commit. `npm run build` and `npm run lint` must pass.
- Commit at the end of each step and add a line to `CHANGELOG.md`.
