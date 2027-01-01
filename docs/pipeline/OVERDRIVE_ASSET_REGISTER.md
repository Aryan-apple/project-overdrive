# Project Overdrive — asset sourcing and licence register (deliverable 6)

Status: audit deliverable. Date 2026-12-22. Lane: CHAT 10 (asset integration,
Blender pipeline, QA). Docs only: no game code and no asset was changed.

Standing directive: Aryan, 2026-12-21, "Advanced Environmental Reconstruction,
Visual Fidelity and Technical Execution Directive", step 7 and deliverable 6.

Read with: [OVERDRIVE_ART_BIBLE.md](OVERDRIVE_ART_BIBLE.md) section 10,
[OVERDRIVE_LONDON_FREE_ASSETS.md](OVERDRIVE_LONDON_FREE_ASSETS.md),
[OVERDRIVE_CHARACTER_PIPELINE.md](OVERDRIVE_CHARACTER_PIPELINE.md),
`docs/knowledge/assets/licences.md`, `game/CREDITS.md`,
`PUBLIC_REPO_LICENCES.md`.

## 1. Rules this register checks

- Budget is £0. No paid asset, subscription or service.
- Allowed licences: MIT, Apache-2.0, CC0, CC BY 4.0 with credit, SIL OFL (fonts).
  No CC BY-NC, no CC BY-ND, no asset without a licence record. No AI-generated
  images or textures in shipped assets.
- A row goes in `docs/knowledge/assets/licences.md` before a file is used.
- Credit lines for MIT, CC BY 4.0 and OFL stay in the game (`game/CREDITS.md`,
  `game/FILMS.md`, licence notice files in `game/public/fonts/`).
- No real brand, real shop name or real logo on any asset.
- A number in this table is measured from the file on disk or copied from a
  named project report. "Not measured" and "to check" are not guesses.

Status words used in the last column:

- **Shipped**: in the committed game tree (`game`, branch `overdrive`, HEAD `2f4421c`).
- **In progress**: in the game working tree but uncommitted (chat 13 London edits, 2026-12-22).
- **Staged**: on disk in `assets/london/` only. Not in the game and not in git.
- **Planned**: agreed route, no file built.
- **to check**: no verified source or licence record yet. Do not use or ship.

Snapshot: game HEAD `2f4421c` plus uncommitted London edits; docs repo `master`
`42dfbc7` plus untracked working files. `licences.md` still lists the character
assets as "character test" and has no row for London kits v004 or v005.

## 2. Register

One table for everything shipped or planned in the browser game.

| Name | Source | Licence | Attribution needed | Format | Polycount | Texture size | Changes made | Integration status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| STRADA engine code, shaders and runtime (`game/src/*.js`; about 7.5k lines GLSL kept) | `https://github.com/Leonxlnx/Strada` commit `49c6e86` | MIT, © 2026 Leonxlnx and Strada contributors | Yes: MIT notice in `game/LICENSE`, credit line in `game/CREDITS.md` | ES modules, GLSL ES 3.00 in JS strings | n/a | n/a | Extended: campaign framework (`src/campaign/`), London map code (`city.js`, `london-surface.js`, `london-pack.js`, `london-shops.js` uncommitted), Passo Sera parity gate `2f4421c`. STRADA shaders, grade and post order kept. | Shipped (HEAD `2f4421c`) |
| Three.js 0.180.0 | `https://threejs.org/` (npm dependency) | MIT, © 2010-2025 three.js authors | Yes: `game/THREE-LICENSE.txt` | npm package | n/a | n/a | None | Shipped |
| qrcode-generator 2.0.4 | `https://github.com/kazuhikoarase/qrcode-generator` | MIT, © 2009 Kazuhiko Arase | Yes: `game/QR-LICENSE.txt` | npm package | n/a | n/a | None | Shipped |
| Inter font, Regular 400 and SemiBold 600 | `https://github.com/rsms/inter` | SIL OFL 1.1, © 2016 The Inter Project Authors | Yes: keep `public/fonts/INTER-LICENSE.txt` | WOFF2, 2 files, 111,268 B + 114,812 B | n/a | n/a | None | Shipped |
| STRADA vehicle models (`public/models/0.car`, `1.car`, `2.car`, `0-lite.car` to `5-lite.car`) | STRADA commit `49c6e86`, generators in `game/art/` | MIT | Yes: MIT notice and CREDITS credit line | Custom `.car` binary, 9 files (3 full, 6 lite) | Hero 3: 153,462 / 162,560 / 160,268 tris. Traffic 3: 14,832 / 15,248 / 14,748 tris (FBX conversion counts, `MEMORY.md` 2026-12-19; `.car` counts not re-measured) | Paint, glass and beads come from `public/surface/` and shaders | None | Shipped; used on Passo Sera |
| STRADA world kits (`public/models/*.bin`, 26 files; `public/models/` is 35 files, 31.63 MiB with cars) | STRADA commit `49c6e86` and `game/art/` | MIT | Yes | Binary kits | Not measured in this audit | n/a | None | Shipped; Passo Sera only (London turns valley sites off) |
| STRADA surface maps (`public/surface/`, 21 files, 47.90 MiB) | STRADA, built by `game/art/*.py` | MIT | Yes | PNG, WebP, raw `.bin` tables | n/a | `luce` 6144×1536, `tramonto` 6144×1536, `aretes` 8192×768, `villages` 3072², `botany` 2048², `treeline` 2048×2560, `slate` 1536², `relief` 640×7808; 21 files total | None | Shipped |
| STRADA Blender scenes and generators (`game/art/`: 26 `.blend`, 42 `.py`, 54 MB) | STRADA commit `49c6e86` | MIT | Yes | `.blend` and Python | n/a | n/a | None | Shipped as source; not loaded at runtime |
| STRADA brand marks and reference image (`game/brand/`, `media/Strada.png`) | Derived from or showing the source STRADA game | to check | to check | SVG, HTML, PNG | n/a | n/a | None | Not shipped in `public/`; rename or clear before release (`CREDITS.md`) |
| London map pack v001 (`public/london/v001/`: `london-chunks.bin`, `london-kit.bin`, `london-skyline.bin`, `manifest.json`, 12 atlas PNGs; 16 files, 33,255,785 B) | Original PROJECT OVERDRIVE work. Built from slice v001-v003 by `game/tools/strada/import-london-kit.mjs` | Original work, no duty (`PROJECT-OVERDRIVE-ORIGINAL` on every asset) | No | LDN1 binary plus PNG atlases | Worst chunk LOD0 44,381 tris; group totals v001 6,614, v002 4,797, v003 4,588 | 2048×1024 masonry, 2048×1024 data, 1024² trim, 2048² Half Light colour, 1024² Half Light normal and rough, 1024² skyline, paving, signs, 512² clock and bus flag, 512×128 phone strip. Decoded bytes in manifest: 61,079,552 | Atlases baked from own sheets; no third-party file | Shipped (HEAD `2999f51`); real chunks 0-14 plus skyline; chunks 15-41 are grey-box |
| London slice source v001-v003 (`assets/london/slice/`: GLB, `.blend`, PNG, 47.0 MB) | Original work, Blender 5.3.1 scripts in `slice/` | Original work, no duty | No | GLB, `.blend`, PNG | v001 Half Light 1,882, terrace 4,732 LOD0 and 392 LOD1; v002 pavement kit 1,700 etc.; v003 Elizabeth Tower LOD0/1/2, Parliament riverside, skyline towers, ground tiles | 1K-2K own textures | Own designs; no real signs or brands | Source for pack; not runtime |
| London street kit v004 (`assets/london/v004/`, 12 variants × LOD0/LOD1 = 24 GLB) | Original work, `v004/src/build_v004.py` (Blender 5.3.1) | Original work, no duty | No | GLB, `.blend`, flat Principled materials | 3,148 tris LOD0 total and 1,520 LOD1 total; per asset 48-448 LOD0, 12-264 LOD1 | No image textures | None | Planned; not integrated (no v004 importer or placement in the game tree). No row in `licences.md` yet |
| London shop glow kit v005 (`assets/london/v005/`, 13 pieces × LOD0/LOD1 = 26 GLB: 4 interiors, 3 awnings, 2 doors, 3 signs, 1 pavement spill) | Original work, `assets/london/v005/src/build_v005.py` (Blender 5.3.1) | Original work, no duty | No | GLB, `.blend`, PNG atlases, JSON | 1,382 tris LOD0 total and 496 LOD1 total; 62-110 tris per piece LOD0, 14 LOD1 | 1024² interiors atlas, 2048×256 signs atlas, 512×256 spill | None; runtime copy `public/london/v005/` is 4 files, 240,908 B | In progress in game working tree (untracked, chat 13); not in HEAD `2f4421c`. No row in `licences.md` yet |
| Poly Haven v006 picks: Rollershutter Window 01, Asphalt 03, Brick Pavement 04, Cobblestone Street Night HDRI (`assets/london/v006/`, 30,081,661 B when checked 2026-12-21) | `polyhaven.com/a/rollershutter_window_01`, `a/asphalt_03`, `a/brick_pavement_04`, `a/cobblestone_street_night`; terms `polyhaven.com/license` | CC0, no credit | No | glTF + `.bin` + 1K maps; 2K JPG maps; 2K HDR | Rollershutter 1,110 tris, 3 meshes | Asphalt and Brick 2048²; rollershutter 1K; HDRI 2048×1024 | None (staged source). Graffiti/text must be reviewed before any facade use | Staged only; not in game or git. HDRI is look-dev reference only, not a runtime sky. Atlas and runtime untested |
| v006 landmark pair: `elizabeth_tower_3dmr117_r4.glb`, `tower_bridge_3dmr122_r4.glb` | Staged in v006 on 2026-12-22 by another lane. No source page recorded. GLB generator text: "SolidCraft 0.53.0 + textures ambientCG (CC0)" | to check (ambientCG textures are CC0; model licence is not recorded) | to check | GLB with embedded images | 6,194 + 9,184 tris (15,378 total); 15 + 9 meshes; 5 + 4 materials; 10 + 10 images | to check | None | Staged only; do not import until source and licence are recorded |
| v006 vinish.dev London set (14 GLB at scan: brick-warehouse-row, castle-keep, city-black-cab, double-decker-bus, gothic-clock-tower, gothic-riverside-palace, green-iron-bridge, london-tower-bridge, london-westminster-riverside, medieval-castle, portland-stone-row, red-phone-box, river-tour-boat, twin-tower-bascule-bridge) | `https://vinish.dev/free-3d-models/` (per GLB `asset.extras.source`); folder was being filled on 2026-12-22 | CC BY 4.0 (GLB metadata; site terms read 2026-12-16 for other vinish assets) | Yes: for example "Red Phone Box" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. One credit line per model used | GLB with embedded images | 167,338 tris across 14 GLBs; range 175 to 51,281 (largest: london-tower-bridge 51,281; london-westminster-riverside 44,985) | 2-44 embedded images per file; pixel sizes not checked | None; no LODs, no decimation | Staged only; not in game. Over kit budgets as-is. Add licence rows and credits before any import |
| Elias model `elias.glb` (`game/src/campaign/data/characters/elias.glb`, 3,269,464 B) | MPFB2 2.0.18 authoring tool (GPL, not shipped) plus MakeHuman CC0 assets: `male_elegantsuit01`, `culturalibre_male_boots`, `short04`, `wdg_scruffy_beard`, `eyebrow001`, `young_caucasian_male` skin, `mixamo` rig, Faceunits 01 | CC0 1.0 output (tool GPL does not ship) | No (courtesy line: "MPFB2 / MakeHuman CC0 assets") | GLB, Blender 5.3.1 export | 65,194 tris; 6 meshes; 9 materials; 52 bones; 52 morph targets | 6 embedded WebP images: 5 × 1024² and 1 × 512². My decoded estimate with mips: about 28.0 MB (character target is 24 MB) | Body skin cut to head, neck and hands; scar and eyes painted into skin map; built headless | Shipped (HEAD `e15f7f0`, included in `2f4421c`). `licences.md` still says "character test" |
| Elias animation source `elias_animations.glb` (`game/src/campaign/data/characters/`, 7,618,436 B) | Quaternius Universal Animation Library 1 Standard (`UAL1_Standard.glb`); licence file says CC0 1.0 | CC0 1.0; recorded credit line "Animations: Quaternius Universal Animation Library 1, CC0." | No | GLB | 43 clips, 65 joints, 13,744 tris, 2 materials | No images | Unchanged copy. 5 clips retargeted at load to the Elias rig: `Idle_Loop`, `Walk_Loop`, `Idle_Talking_Loop`, `Interact`, `PickUp_Table`. Clip names kept. | Shipped (HEAD `e15f7f0`) |
| Mixamo-compatible rig in Elias | Made by MPFB2 `mixamo` option. No Adobe or Mixamo file was downloaded | Part of the CC0 output | No | 52 bones, `mixamorig:*` names | n/a | n/a | Exporter writes `mixamorig:` names; loader matches names without punctuation | Shipped inside `elias.glb` |
| Bella (Isabella Hart) and Nathan models (planned) | Planned route: MPFB2 plus MakeHuman CC0 plus UAL1, same as Elias | CC0 expected (confirm on build) | No | GLB | Target 60k-80k tris for the build; LOD0 gate limit 60k | Target 24 MB or less (one or two 1024 atlases) | Not built | Planned; no file |
| Music "Hypnothis" Kevin MacLeod, shipped as `public/sound/Afterglow.mp3` | `https://incompetech.com/music/royalty-free/mp3-royaltyfree/Hypnothis.mp3` | CC BY 4.0 | Yes: credit line in `game/CREDITS.md` and `PUBLIC_REPO_LICENCES.md` | MP3, 44.1 kHz stereo, 128 kb/s, 172 s, 2,753,141 B, SHA-256 starts `bb369572` | n/a | n/a | Trimmed to 172 s, 4 s fade in, 5 s fade out. Replaced the former STRADA track in the private working tree; public snapshot `v0.2.0` (commit `6e2899e`). | Shipped |
| Music "Water Prelude" Kevin MacLeod, shipped as `public/sound/Highline.mp3` | `https://incompetech.com/music/royalty-free/mp3-royaltyfree/Water%20Prelude.mp3` | CC BY 4.0 | Yes: same credit block | MP3, 44.1 kHz stereo, 128 kb/s, 172 s, 2,753,141 B, SHA-256 starts `ca27c2fe` | n/a | n/a | Trimmed to 172 s, 4 s fade in, 5 s fade out. Replaced the former STRADA track in the private working tree; public snapshot `v0.2.0` (commit `6e2899e`). | Shipped |
| Film tracks (not in the game): "A Dangerous Gravity" Nihilore; "Race The Sun" Scott Buckley | `https://www.nihilore.com/synthwave`; `https://www.scottbuckley.com.au/library/race-the-sun/` | CC BY 4.0 | Yes: four-line credit blocks in `game/FILMS.md` | MP3, original files separate from the game | n/a | n/a | Edited, filtered, faded and mixed with driving and impact sounds for film posts | Film use only; not shipped in `public/` |
| Loading plates `public/plates/1.webp` to `9.webp` (9 files, 2,542,128 B) | Original in-game renders of Passo Sera scenery | Original work, no duty | No | WebP, 9 files, 146,864 to 463,332 B each | n/a | 2429×1518 per `STRADA_WEB_RENDERING.md` | Replaced the owner's loading photos and unlicensed plates (private working tree, 2026-12-21; public snapshot `v0.2.0`, commit `6e2899e`) | Shipped |
| All other repository and shipped content (tools, unlisted files, docs repo Roblox and Unreal assets) | Mixed | to check | to check | Mixed | Not measured | Not measured | Not verified in this pass | Not checked; Roblox and Unreal assets are not used in the web build |

## 3. Open "to check" items and records to fix

1. **STRADA brand marks.** `game/brand/` and `media/Strada.png` are marked "to
   check" in `game/CREDITS.md`. They are not in `public/`. Rename or clear before
   release.
2. **v006 landmark pair.** `elizabeth_tower_3dmr117_r4.glb` and
   `tower_bridge_3dmr122_r4.glb` have no source page or licence record. The GLB
   generator text names ambientCG (CC0) textures only. Do not import until the
   source URL and licence are written down.
3. **v006 vinish.dev set.** The GLB metadata gives author vinish.dev, source
   `https://vinish.dev/free-3d-models/`, licence CC BY 4.0 and a credit string
   per model. Check each model page, record a licence row, and plan the credit
   lines before import. The set is 167,338 tris as staged.
4. **No licence row for v004 or v005.** `docs/knowledge/assets/licences.md` has
   rows for slice v001-v003 and pack v001 only. Art Bible section 10 rule 2
   needs a row before use. v005 is already in the game working tree.
5. **Character rows still say "character test".** `licences.md` says the MPFB2
   and UAL1 assets are scratch-only and asks for shipped rows before they enter
   the game. They entered the game in `e15f7f0`. Add the shipped rows.
6. **UAL1 licence wording.** The UAL1 zip licence file says CC0 1.0 (recorded in
   `licences.md`). The Quaternius site licence page read on 2026-12-16 says
   QAL v1.0. Keep the zip licence file with the record; the two texts agree on
   free commercial use and no credit.
7. **Elias texture cost.** 6 embedded WebP images (5 × 1024², 1 × 512²) decode
   to about 28.0 MB by my estimate with mips. That is above the 24 MB character
   texture budget. Pack to one or two 1024² atlases before Bella, Nate or crowds.
8. **Missing licence checks.** I did not re-open any vendor licence page on
   2026-12-22. This register uses the recorded checks dated 2026-12-21 from
   `CREDITS.md`, `licences.md` and `OVERDRIVE_LONDON_FREE_ASSETS.md`.
9. **AccuCities.** Not in this workspace. `PUBLIC_REPO_LICENCES.md` says treat
   it as not publishable until a licence text proves redistribution. It is not
   used by any file in this register.

## 4. What I read and measured

Read: `game/CREDITS.md`, `game/LICENSE`, `game/FILMS.md`, `game/package.json`,
`public/london/v001/manifest.json`, `assets/london/v004/README.md` and
`stats.json`, `assets/london/v005/README.md`, `stats.json`,
`verify_summary.json` and `atlas_manifest.json`, `assets/london/v006/README.md`,
`docs/knowledge/assets/licences.md`, `OVERDRIVE_ART_BIBLE.md` section 10,
`OVERDRIVE_LONDON_FREE_ASSETS.md`, `OVERDRIVE_CHARACTER_PIPELINE.md`,
`PUBLIC_REPO_LICENCES.md`.

Measured with scripts on 2026-12-22: file counts and byte sizes in
`game/public/`; GLB header JSON for triangle counts, meshes, materials, joints
and morph targets of `elias.glb`, `elias_animations.glb` and the v006 GLBs;
embedded WebP dimensions in `elias.glb`; SHA-256 prefixes of the two MP3 files.

Not checked: the binary mesh content of the STRADA `.car` and `.bin` kits;
pixel sizes of the embedded images in the v006 GLBs; runtime behaviour of any
v006 file; every file in `game/tools/` and `game/art/`.
