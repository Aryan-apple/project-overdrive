# Project Overdrive credits

Partial third-party asset inventory, checked on 2026-12-21. Items marked **to check** still need a source and licence review before release.

## Required music credit lines

"Hypnothis" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/
"Water Prelude" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/

## Shipped assets

| Asset | Shipped files or use | Source | Licence and required credit |
|---|---|---|---|
| STRADA racing game assets | STRADA-derived code and assets, including vehicle models (`public/models/*.car`), world models and data (`public/models/*.bin`), and surface textures and tables (`public/surface/`) | https://github.com/Leonxlnx/Strada (commit `49c6e86`) | MIT, (c) 2026 Leonxlnx and Strada contributors. Credit line: "Vehicle models, cockpits, props and world assets from Strada by Leonxlnx and Strada contributors (github.com/Leonxlnx/Strada, commit 49c6e86), MIT licence." MIT notice is in `LICENSE`. The two former STRADA music tracks (`Afterglow.mp3`, `Highline.mp3`) were replaced by the Kevin MacLeod tracks below and are not shipped. |
| Three.js 0.180.0 | Runtime dependency | https://threejs.org/ | MIT. Copyright 2010-2025 three.js authors. Notice is in `THREE-LICENSE.txt`. |
| qrcode-generator 2.0.4 | Runtime dependency | https://github.com/kazuhikoarase/qrcode-generator | MIT. Copyright 2009 Kazuhiko Arase. Notice is in `QR-LICENSE.txt`. |
| Inter font (Regular, SemiBold) | `public/fonts/Inter-Regular.woff2`, `public/fonts/Inter-SemiBold.woff2` | https://github.com/rsms/inter | SIL Open Font License 1.1. Copyright (c) 2016 The Inter Project Authors. Licence text is in `public/fonts/INTER-LICENSE.txt`. |
| Project Overdrive London pack | `public/london/v001/` (`london-chunks.bin`, `london-kit.bin`, `london-skyline.bin`, `manifest.json`, and its textures) | PROJECT OVERDRIVE London map pack v001 (`manifest.json`, commit `74e91e24d28bdeda1822a0367b59c380a2c85590`) | Original PROJECT OVERDRIVE work. `manifest.json` states: "All slice v001-v003 assets are original PROJECT OVERDRIVE work. No external files, no duty." Each asset row is marked `PROJECT-OVERDRIVE-ORIGINAL`. |
| Project Overdrive London runtime kits v004 to v009b | `public/london/v004/`, `v005/`, `v006/`, `v007/`, `v008/`, `v009/`, `v009b_interiors/` | PROJECT OVERDRIVE London kits (original work, except the v006 landmark sources below) | Original PROJECT OVERDRIVE work; no third-party credit required. Each kit manifest states the licence. |
| London landmark LOD chains v006 | `public/london/v006/` (`landmarks.json`, six LOD `.bin` meshes, seven atlas PNGs) | 3DMR models 117 (Elizabeth Tower) and 122 (Tower Bridge) by ysimonx, https://3dmr.eu/model/117 and https://3dmr.eu/model/122; ambientCG textures, https://ambientcg.com | CC0 1.0 Universal (3DMR and ambientCG). No credit required. Courtesy note: footprint data © OpenStreetMap contributors (ODbL). Modified by PROJECT OVERDRIVE: LOD chains, atlas bake, Tower Bridge compressed to 244 m, dial emissive mask. |
| "Hypnothis" — Kevin MacLeod | `public/sound/Afterglow.mp3` (trimmed to 172 s; 44.1 kHz stereo MP3, 128 kb/s; 4 s fade in, 5 s fade out) | https://incompetech.com/music/royalty-free/mp3-royaltyfree/Hypnothis.mp3 | CC BY 4.0. Required credit line is in "Required music credit lines" above. |
| "Water Prelude" — Kevin MacLeod | `public/sound/Highline.mp3` (trimmed to 172 s; 44.1 kHz stereo MP3, 128 kb/s; 4 s fade in, 5 s fade out) | https://incompetech.com/music/royalty-free/mp3-royaltyfree/Water%20Prelude.mp3 | CC BY 4.0. Required credit line is in "Required music credit lines" above. |
| Project Overdrive loading plates | `public/plates/1.webp` through `public/plates/9.webp` | Original renders of Project Overdrive's Passo Sera game scenery | Original PROJECT OVERDRIVE work; no third-party licence required. |
| STRADA brand marks and reference image | `brand/index.html`, `brand/mark.svg`, `brand/wordmark.svg`, `brand/favicon.svg`, `media/Strada.png` | Derived from or showing the source STRADA game | **to check** — not shipped in `public/`, but the source game's brand and names must be renamed or cleared before release (see `STRADA_WEB_VEHICLES.md`, section 6.4). |
| Other repository and shipped content | Remaining items not listed above, including `art/` (Blender scenes and generators) and `tools/` (capture and check scripts) in the private working tree | **to check** | **to check** — this pass did not verify every remaining file against its source and licence. These folders are not in the public tree. |
