# Public repository licence record

Checked on 2026-12-22 (second sync) for the `public` branch. Updated 2027-01-01
for the licence boundary, London kit provenance, the AccuCities district blocks and
the public history record.
This file lists the third-party items in the public tree, and the items left
out on purpose. No paid asset is in the project.

Rule used: publish a file only when its licence allows redistribution in a
public repository, and only when its credit line and licence notice stay with
it. When in doubt, leave the file out and write it here.

The public tree combines:

- the design documents and the 47 Markdown pipeline docs in `docs/pipeline/`,
  plus the gameplay audit in `docs/pipeline/audit/` and the open-source audit in
  `docs/audits/`;
- the browser game tree in `game/`: `game/src/`, `game/tests/`, `game/public/`
  (shareable assets), `game/server/`, and the root project files needed to run
  it. The game snapshot entered the public tree at tag `v0.2.0` (commit
  `6e2899e`).

## 1. Licence of our own work

| Item | Licence | Notice |
| --- | --- | --- |
| Project Overdrive code, menu, docs and original assets | MIT | [LICENCE](LICENCE) at the repository root. Covers the London kits v001, v004, v005, v007, v008, v009, v009b and v011, and the original glass tile reused in v012_facades. |
| STRADA-derived code and assets in `game/` | MIT, © 2026 Leonxlnx and Strada contributors | [game/LICENSE](game/LICENSE) (STRADA MIT notice, kept unchanged). This file covers STRADA-derived files only. See [game/README.md](game/README.md). |

## 2. Third-party items published (YES)

| Item | Where in the public tree | Licence | Credit line and notice | Published | Why |
| --- | --- | --- | --- | --- | --- |
| STRADA engine, vehicle models, world data and surface maps | `game/src/`, `game/public/models/`, `game/public/surface/` | MIT, © 2026 Leonxlnx and Strada contributors | "Vehicle models, cockpits, props and world assets from Strada by Leonxlnx and Strada contributors (github.com/Leonxlnx/Strada, commit 49c6e86), MIT licence." Notice: `game/LICENSE`. | YES | MIT allows redistribution with the copyright notice and licence text. Project Overdrive changes are also MIT. |
| Three.js 0.180.0 | `game/package.json`, `game/package-lock.json`, `game/THREE-LICENSE.txt` | MIT, © 2010-2025 three.js authors | Notice in `game/THREE-LICENSE.txt`. | YES | Installed from npm by `npm install`; no library code is vendored in this tree. Notice is kept. |
| qrcode-generator 2.0.4 | `game/package.json`, `game/package-lock.json`, `game/QR-LICENSE.txt` | MIT, © 2009 Kazuhiko Arase | Notice in `game/QR-LICENSE.txt`. | YES | Installed from npm by `npm install`; no library code is vendored in this tree. Notice is kept. |
| Inter font (Regular 400, SemiBold 600) | `game/public/fonts/Inter-Regular.woff2`, `game/public/fonts/Inter-SemiBold.woff2`, `game/public/fonts/INTER-LICENSE.txt` | SIL Open Font License 1.1, © 2016 The Inter Project Authors | Licence text in `game/public/fonts/INTER-LICENSE.txt`. Source: https://github.com/rsms/inter | YES | OFL 1.1 allows redistribution and embedding. Licence text is kept next to the fonts. |
| "Hypnothis" — Kevin MacLeod | `game/public/sound/Afterglow.mp3` (file name kept from STRADA) | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ | Required credit line in section 4 below. Also in `game/CREDITS.md` and `README.md`. | YES | CC BY 4.0 allows redistribution with attribution. The credit line is kept. |
| "Water Prelude" — Kevin MacLeod | `game/public/sound/Highline.mp3` (file name kept from STRADA) | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ | Required credit line in section 4 below. Also in `game/CREDITS.md` and `README.md`. | YES | CC BY 4.0 allows redistribution with attribution. The credit line is kept. |
| Project Overdrive London pack v001 | `game/public/london/v001/` (`london-chunks.bin`, `london-kit.bin`, `london-skyline.bin`, `manifest.json`, `textures/`) | Original PROJECT OVERDRIVE work made for this project by our own scripts; MIT under the root [LICENCE](LICENCE) | No third-party credit needed. `manifest.json` states: "All slice v001-v003 assets are original PROJECT OVERDRIVE work. No external files, no duty." | YES | Original MIT work. |
| Project Overdrive London prop kit v004 | `game/public/london/v004/` (`props-kit.json`, `exports/` 24 GLBs, `README.md`) | Original PROJECT OVERDRIVE work made for this project by our own scripts; MIT under the root [LICENCE](LICENCE) | No third-party credit needed. `props-kit.json` states: "Original PROJECT OVERDRIVE work". | YES | Original work. |
| Project Overdrive London shop glow kit v005 | `game/public/london/v005/` (`shop-kit.json`, `exports/` 26 GLBs, `textures/` 3 atlases, `README.md`) | Original PROJECT OVERDRIVE work made for this project by our own scripts; MIT under the root [LICENCE](LICENCE) | No third-party credit needed. `shop-kit.json` states: "Original PROJECT OVERDRIVE work". | YES | Original work. |
| Project Overdrive London landmark LOD chains v006 | `game/public/london/v006/` (`landmarks.json`, 6 `.bin` LOD meshes, `atlas/` 7 PNG pages, `README.md`) | Made for this project by our own scripts from 3DMR models 117 (Elizabeth Tower) and 122 (Tower Bridge) by ysimonx, CC0 1.0 Universal, and ambientCG textures, CC0 1.0. The output is CC0 1.0. | No credit required. Courtesy note: footprint data © OpenStreetMap contributors (ODbL). Sources: https://3dmr.eu/model/117, https://3dmr.eu/model/122, https://ambientcg.com. | YES | CC0 1.0 allows redistribution without conditions. |
| Project Overdrive London building kit v007 | `game/public/london/v007/` (`building-kit.json`, `placements.json`, `exports/` 22 GLBs, `README.md`) | Original PROJECT OVERDRIVE work made for this project by our own scripts; MIT under the root [LICENCE](LICENCE) | No third-party credit needed. `building-kit.json` states: "Original PROJECT OVERDRIVE work". | YES | Original work. |
| Project Overdrive London facade runtime pages v008 | `game/public/london/v008/` (3 PNG pages, `manifest.json`, `README.md`, `HANDOFF.md`) | Original PROJECT OVERDRIVE work made for this project by our own scripts; MIT under the root [LICENCE](LICENCE) | No third-party credit needed. `manifest.json` states: "Original PROJECT OVERDRIVE work. No external files". | YES | Original MIT work. |
| Project Overdrive London street-level detail kit v009 | `game/public/london/v009/` (`detail-kit.json`, `manifest.json`, `placements.json`, `exports/` 28 GLBs, `README.md`) | Original PROJECT OVERDRIVE work made for this project by our own scripts; MIT under the root [LICENCE](LICENCE) | No third-party credit needed. `detail-kit.json` states: "Original PROJECT OVERDRIVE asset". | YES | Original work. |
| Project Overdrive London shop interior rooms v009b | `game/public/london/v009b_interiors/` (`interiors-kit.json`, `manifest.json`, `placements.json`, `exports/` 14 GLBs, `README.md`) | Original PROJECT OVERDRIVE work made for this project by our own scripts; MIT under the root [LICENCE](LICENCE) | No third-party credit needed. `interiors-kit.json` states: "Original PROJECT OVERDRIVE asset". | YES | Original work. |
| Project Overdrive London street-life kit v011 | `game/public/london/v011/` (`streetlife-kit.json`) | Original PROJECT OVERDRIVE work made for this project by our own scripts; MIT under the root [LICENCE](LICENCE) | No third-party credit needed. `streetlife-kit.json` states: "Blender 5.3 original London street-life kit". | YES | Original work. |
| Project Overdrive London sky atlas v012 | `game/public/london/v012_sky/` (`sky_atlas_v012.png`, `manifest.json`, `README.md`) | Three Poly Haven HDRIs: `kloofendal_overcast_puresky`, `kloppenheim_01_puresky`, `kloppenheim_07_puresky`, https://polyhaven.com, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) | CC0 1.0 requires no credit. Courtesy credit: Poly Haven. Each source URL, page, byte size and SHA-256 is in `manifest.json` and `README.md`. | YES | CC0 1.0 allows commercial use, change and redistribution. No AI images, no brands, no paid files. |
| Project Overdrive London facade pages v012 | `game/public/london/v012_facades/` (3 PNG pages, `manifest.json`, `README.md`) | Five Poly Haven texture sets: `brick_wall_10`, `yellow_bricks`, `seaworn_sandstone_brick`, `painted_plaster_wall`, `painted_worn_brick`, https://polyhaven.com, CC0 1.0; plus the original v008 glass grid tile, MIT under the root [LICENCE](LICENCE) | CC0 1.0 requires no credit. Courtesy credit: Poly Haven. Each source URL, page, byte size and SHA-256 is in `manifest.json` and `README.md`. | YES | CC0 1.0 allows commercial use, change and redistribution; the glass tile is original MIT work. No AI images, no brands, no paid files. |
| Project Overdrive loading plates | `game/public/plates/1.webp` to `9.webp` | Original PROJECT OVERDRIVE work | No third-party credit needed. Recorded in `game/CREDITS.md`. | YES | Original renders; in the public tree at tag `v0.2.0` (commit `6e2899e`). |
| AccuCities London TQ3280 NE district blocks | `game/public/london/accucities/` (`AccuCities_TQ3280NE_mid.glb`, `AccuCities_TQ3280NE_far.glb`, `README.txt`) | CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/. Source: free AccuCities Textured Sample (TQ3280), https://accucities.com/product/tq3280-free-textured-3d-london-sample (Fab listing: https://www.fab.com/listings/201c29d9-7bcb-4339-b921-200178d19601) | Credit line: "3D London sample model by 3D London | AccuCities (TQ3280, NE tile), modified: decimated, diffuse atlas downscaled, recentred and exported to GLB in Blender." Changes are stated in `game/CREDITS.md` and `README.txt`; adaptations are shared under CC BY-SA 4.0. Credit is also in `game/CREDITS.md` and the credits screen. | YES | CC BY-SA 4.0 allows redistribution with attribution and share-alike. The derived GLBs stay CC BY-SA 4.0, not MIT. Raw uasset/FBX source files are not published. |
| Contributor Covenant 2.1 text (contact section adapted) | `CODE_OF_CONDUCT.md` | CC BY 4.0, © Contributor Covenant authors (https://www.contributor-covenant.org) | Attribution kept at the end of `CODE_OF_CONDUCT.md`. | YES | CC BY 4.0 allows reuse with attribution. |
| Project Overdrive code and docs | Everything else in this tree | MIT | [LICENCE](LICENCE) | YES | Our own work. |

Development dependencies (`vite`, `playwright`, `linkedom` and others) appear
only in `game/package.json` and `game/package-lock.json`. No files from them are
in this tree. Their own licences apply when `npm install` fetches them.

## 3. Items NOT published (NO)

| Item | Licence or terms | Published | Why |
| --- | --- | --- | --- |
| AccuCities Textured Sample raw Unreal uasset/FBX source (free Fab download, used in the private Unreal project; no asset was bought) | Raw source files are kept off the public tree. The converted TQ3280 NE district GLBs are published under CC BY-SA 4.0 in section 2. | NO | Raw source files are not published. Only the decimated, converted GLBs in `game/public/london/accucities/` are public, under CC BY-SA 4.0. The rest of the Unreal project is frozen and excluded. |
| Mixamo-sourced rig and animation: `elias.glb` (3,269,464 B) and `elias_animations.glb` (7,618,436 B) from `game/src/campaign/data/characters/` | Adobe Mixamo terms. The rigs are free to use, but the licence forbids sharing the source rig and animation files. | NO | Licensed, not bought. Removed from the public export. The folder stays with its `README.md` only. The stand-in figures are used when no model file is present. |
| `game/src/campaign/characters.js` bone map (`mixamorig:` names) | Our own retargeting code; no Mixamo file, mesh or clip inside. | YES (code only) | The code file is our own MIT work. It contains no rig or animation data. |
| Unreal project `PROJECT_OVERDRIVE` (Content, Maps/London, AccuCities maps, Strada Unreal content, Source, Binaries) | Mixed; includes third-party and AccuCities material; frozen. | NO | Not part of the browser game. Not licence-cleared for publication. |
| STRADA brand marks and reference image: `game/brand/`, `game/media/Strada.png` | Marked **to check** in `game/CREDITS.md`; the source game's brand and names need renaming or clearance. | NO | In doubt, so left out. |
| `game/art/` (Blender scenes and generators, about 54 MB) | Marked **to check** in `game/CREDITS.md`. | NO | Left out. Not needed to run or build the game from the included assets. |
| `game/tools/` (capture and check scripts, 85 files) | Marked **to check** in `game/CREDITS.md`; one script contains a local-only path. | NO | Excluded by the brief. `npm run dev`, `npm test` and `npm run build` do not use `tools/`. |
| `game/FILMS.md` and the upstream STRADA readme | Docs for the upstream STRADA project and film workflow. | NO | They link excluded folders, film music not in the game, and the upstream hosted site. The public `README.md` replaces them; the new `game/README.md` states the licence boundary. |
| London v006 staged sources in `assets/london/v006/` (14 Vinish.dev GLBs, Poly Haven and ambientCG source textures, HDRI, ready GLBs, Blender files, about 151 MiB) | Vinish.dev CC BY 4.0 (credit required); Poly Haven, 3DMR and ambientCG CC0 1.0 | NO | Only the runtime landmark LOD chains derived from 3DMR 117/122 (CC0, ysimonx) and ambientCG textures (CC0) are in `game/public/london/v006/`. No Vinish.dev file is in the public tree. |
| London source Blender files, build scripts and review renders in `assets/london/` (v004 to v011) | Original PROJECT OVERDRIVE work | NO | Source files. The public tree keeps only the runtime copies in `game/public/london/`. |
| London v012 look sources in `assets/london/v012_look/` (downloaded Poly Haven HDRIs and texture JPGs, build scripts, review sheets) and the private v012 street-level kit | Poly Haven CC0 1.0 (sources); original PROJECT OVERDRIVE work (scripts, review sheets, street-level kit) | NO | Source files and a kit outside the atmosphere lane. The public tree keeps the runtime sky atlas and facade pages in `game/public/london/v012_sky/` and `game/public/london/v012_facades/`; their manifests record the source URLs, byte sizes and SHA-256. |
| Docs repo internal records: `AGENTS.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `MEMORY.md`, `MEMORY_SYSTEM.md`, `TASK_SYSTEM.md`, `SECURITY.md`, `ART_DIRECTION.md`, `UI_DIRECTION.md`, `docs/COMPLETED.md`, `docs/tasks/`, `docs/decisions/`, `docs/knowledge/` (including the licence record), `docs/research/`, `docs/blender/` | Internal studio records. | NO | Not requested for the public tree; they hold working notes, task records and internal process. |
| Docs repo `assets/`, `src/` (Roblox Luau), `tools/`, `scratch/`, `.cloud-attachments/`, `.freebuff/`, temporary logs and images | Mixed third-party assets and internal build files (Renderpeople, Quaternius, Kenney, Fab, Poly Haven, vinish, and others). | NO | Large binaries and third-party library downloads; not licence-cleared as a set and not part of the browser game. The Unreal and Roblox work stays private and frozen. |
| `docs/pipeline/` non-Markdown content: 41 JSON manifests and data files (for example `london_*_placement.json`, `strada_*_manifest.json`, `real_london_assets_manifest.json`), plus the `_backup/` and `char_test_shots/` folders | Internal build and placement data. | NO | Not docs. Some refer to local paths or third-party assets. Only the Markdown pipeline docs (48) and the gameplay audit are published. |
| Everything marked **to check** in `game/CREDITS.md` | Unknown or unverified. | NO | In doubt, left out. |

## 4. Required credit lines

Copy these lines as they are where the music is used:

```text
"Hypnothis" Kevin MacLeod (incompetech.com)
Licensed under Creative Commons: By Attribution 4.0 License
http://creativecommons.org/licenses/by/4.0/
```

```text
"Water Prelude" Kevin MacLeod (incompetech.com)
Licensed under Creative Commons: By Attribution 4.0 License
http://creativecommons.org/licenses/by/4.0/
```

## 5. Checks on the public tree

- Current tree: the `public` branch. The game snapshot entered the public tree
  at tag `v0.2.0` (commit `6e2899e`).
- 7 new pipeline docs, the gameplay audit and 3 London asset READMEs had local
  drive paths replaced by repo-relative paths. The canon docs needed no change.
- Scan of the current tracked text for secrets, private key blocks, access
  tokens and API keys: 0 hits.
- Re-scan on 2026-12-30 (text files) and the docs pass on 2027-01-01: current
  tracked text has no personal e-mail addresses, Windows user-folder paths or
  local drive-letter paths. Three Git Bash absolute paths were found and fixed:
  two in `docs/pipeline/STRADA_WEB_RUN.md` and one in
  `docs/pipeline/OVERDRIVE_PERF_BASELINE.md`. The owner's first name and the
  public GitHub account `Aryan-apple` stay in the docs and links on purpose.
  Relative studio paths such as `scratch/` and `assets/london/` stay in the
  pipeline notes and in section 3 of this file.
- **Public git history:** the public history was not rewritten. It contains a
  personal email address in an earlier commit author field and old local folder
  paths in earlier commits. They are kept rather than rewritten. A rewrite
  needs a force push and changes public commit hashes, tags and releases.
- No `node_modules/`, `dist/`, `tools/`, `art/`, `brand/`, `media/`, character
  GLBs, review screenshots or working-repo `.git` history are in the tree.

## 6. Limits

- This check reads the project licence records (`docs/knowledge/assets/licences.md`,
  `game/CREDITS.md`, the London pack `manifest.json`) and the local tree. It did
  not re-audit the binary contents of the STRADA, OFL and CC BY files.
- The converted AccuCities TQ3280 NE district GLBs are in
  `game/public/london/accucities/` under CC BY-SA 4.0 with the credit line and
  change note in section 2. Raw uasset/FBX source files are not published.
  No paid asset is in the project.
- Third-party names and links in the design and pipeline docs are references
  and credit lines only. Their assets are not in this tree.
