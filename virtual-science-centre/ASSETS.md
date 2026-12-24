# Third-party assets

Every model, texture, sound and typeface that was not made in this project is listed here with its source and licence.

| Asset | Used for | Source | Licence |
| --- | --- | --- | --- |
| Bricolage Grotesque (variable, Latin) | headings, and the digits in body text | npm `@fontsource-variable/bricolage-grotesque` | SIL Open Font License 1.1 |
| Atkinson Hyperlegible Next (variable, Latin) | body text (its slashed zero is not used) | npm `@fontsource-variable/atkinson-hyperlegible-next` | SIL Open Font License 1.1 |
| Noto Serif SC Bold, cut down to the characters the game uses (`tools/zh-font.py`) | Chinese names on signs, boards and panels | npm `@fontsource/noto-serif-sc` 5.3.2 | SIL Open Font License 1.1 |
| MediaPipe Tasks Vision 0.10.35 (code and WebAssembly) | finds the student's shoulders, elbows and wrists in the exercise class, on their own device | npm `@mediapipe/tasks-vision` | Apache License 2.0 |
| MediaPipe Pose Landmarker (lite) model, downloaded and checked by `tools/pose-files.mjs` when the game is built | as above | storage.googleapis.com/mediapipe-models | Apache License 2.0 |
| Star positions, brightness, colours, names and constellation lines (`src/world/stars.data.ts`, cut down by `tools/stars.py`) | the night sky | npm `d3-celestial` 0.7.35, by Olaf Frohn | BSD 3-Clause |
| Coastlines, 1:50 million and 1:10 million (`src/films/kit/coast.data.ts`, cut down by `tools/coast.py`, and `src/films/humans/isles.data.ts`) | the Earth and the map in the films | Natural Earth, through npm `world-atlas` | public domain; `world-atlas` ISC |
| FluidR3 GM soundfont by Frank Wen, played by the scripts in `dev/films` | the instruments in the films' music, as recorded in `public/films/*.mp3`; the music itself is written for the films | Debian package `fluid-soundfont-gm` | MIT |
| The narrator's voice in `public/films/*.mp3` | spoken words of the three films, written for them | made with ElevenLabs text to speech | ElevenLabs terms for the owner's account |
| The chermistry logo (`src/world/main/brand/chermistry.webp`, enlarged from the site's own `logo.png`) and the name chermistry.com | the lit sign over the hall of honours | https://chermistry.com/logo.png | the owner's own mark, shown at the owner's request; not for other uses |

The licence texts are in `public/third-party-licences.txt`, which every build puts beside `index.html`.

Everything else (models, textures, sky, characters, films, music, sounds) is generated in code.
