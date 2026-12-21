# Project Overdrive credits

Partial third-party asset inventory, checked on 2026-12-21. Items marked **to check** still need a source and licence review before release.

## Required music credit lines

"Hypnothis" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/
"Water Prelude" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/

## Shipped assets

| Asset | Shipped files or use | Source | Licence and required credit |
|---|---|---|---|
| STRADA racing game assets | STRADA-derived web game code (`src/`), vehicle models (`public/models/*.car`), world models and data (`public/models/*.bin`), surface textures and tables (`public/surface/`) | https://github.com/Leonxlnx/Strada (commit `49c6e86`) | MIT, (c) 2026 Leonxlnx and Strada contributors. Credit line: "Vehicle models, cockpits, props and world assets from Strada by Leonxlnx and Strada contributors (github.com/Leonxlnx/Strada, commit 49c6e86), MIT licence." MIT notice is in `LICENSE`. The two former STRADA music tracks (`Afterglow.mp3`, `Highline.mp3`) were replaced by the Kevin MacLeod tracks below and are not shipped. |
| Three.js 0.180.0 | Runtime dependency | https://threejs.org/ | MIT. Copyright 2010-2025 three.js authors. Notice is in `THREE-LICENSE.txt`. |
| qrcode-generator 2.0.4 | Runtime dependency | https://github.com/kazuhikoarase/qrcode-generator | MIT. Copyright 2009 Kazuhiko Arase. Notice is in `QR-LICENSE.txt`. |
| Inter font (Regular, SemiBold) | `public/fonts/Inter-Regular.woff2`, `public/fonts/Inter-SemiBold.woff2` | https://github.com/rsms/inter | SIL Open Font License 1.1. Copyright (c) 2016 The Inter Project Authors. Licence text is in `public/fonts/INTER-LICENSE.txt`. |
| Project Overdrive London pack | `public/london/v001/` (`london-chunks.bin`, `london-kit.bin`, `london-skyline.bin`, `manifest.json`, and its textures) | PROJECT OVERDRIVE London map pack v001 (`manifest.json`, commit `74e91e24d28bdeda1822a0367b59c380a2c85590`) | Original PROJECT OVERDRIVE work. `manifest.json` states: "All slice v001-v003 assets are original PROJECT OVERDRIVE work. No external files, no duty." Each asset row is marked `PROJECT-OVERDRIVE-ORIGINAL`. |
| "Hypnothis" — Kevin MacLeod | `public/sound/Afterglow.mp3` (trimmed to 172 s; 44.1 kHz stereo MP3, 128 kb/s; 4 s fade in, 5 s fade out) | https://incompetech.com/music/royalty-free/mp3-royaltyfree/Hypnothis.mp3 | CC BY 4.0. Credit line: "Hypnothis" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/ |
| "Water Prelude" — Kevin MacLeod | `public/sound/Highline.mp3` (trimmed to 172 s; 44.1 kHz stereo MP3, 128 kb/s; 4 s fade in, 5 s fade out) | https://incompetech.com/music/royalty-free/mp3-royaltyfree/Water%20Prelude.mp3 | CC BY 4.0. Credit line: "Water Prelude" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/ |
| Project Overdrive loading plates | `public/plates/1.webp` through `public/plates/9.webp` | Original renders of Project Overdrive's Passo Sera game scenery | Original PROJECT OVERDRIVE work; no third-party licence required. |
| STRADA brand marks and reference image | `brand/index.html`, `brand/mark.svg`, `brand/wordmark.svg`, `brand/favicon.svg`, `media/Strada.png` | Derived from or showing the source STRADA game | **to check** — not shipped in `public/`, but the source game's brand and names must be renamed or cleared before release (see `STRADA_WEB_VEHICLES.md`, section 6.4). |
| Other shipped content | Any other model, texture, font, image or file not listed above | **to check** | **to check** — this pass did not verify every remaining file against its source and licence. |
