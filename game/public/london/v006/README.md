# London free asset staging — v006

> Public copy. Only the runtime landmark LOD chains in this folder are published
> here. They derive from 3DMR 117/122 (CC0 1.0, ysimonx) and ambientCG textures
> (CC0 1.0). No Vinish.dev model or other staged source file is in the public
> tree. Paths below are relative to the private working tree.

> Status in this public tree: `game/src/london-landmarks.js` loads the runtime
> LOD chains in this folder (`landmarks.json`, the six `.bin` meshes and
> `atlas/`) from `game/src/main.js` when the London map is active. The staging
> notes below describe the private source folder at the time of import. Paths
> such as `assets/london/v006/` and `tools/` are not in this repository.

Research date: 2026-12-21 (round 1), updated 2026-12-22 (rounds 2–6). Budget: £0. Staged sources, ready copies, runtime textures and landmark LOD chains only; nothing here is placed in the map, shader or game pack.

**Licence status (checked on the source pages 2026-12-22):** Poly Haven items are CC0 1.0. The 14 Vinish.dev GLBs are **CC BY 4.0, credit required**. The two `3dmr` GLBs (`elizabeth_tower_3dmr117_r4.glb`, `tower_bridge_3dmr122_r4.glb`) are **CC0 1.0 Universal**, author **ysimonx**; the earlier ON HOLD note is resolved. Licence rows with source page, author and exact credit line: `docs/knowledge/assets/licences.md`, section "London v006 external assets: owners, credit lines and ready copies (checked 2026-12-22)". Paste-ready in-game credits: `docs/pipeline/OVERDRIVE_LONDON_V006_CREDITS.md` and `ready/v1/CREDITS_v006.txt`.

This folder is at `assets/london/v006/`, outside the game Git root (`game`), and is kept out of Git (196 files, 158,507,486 B / 151.2 MiB). A copy of this README is tracked in the game repo at `public/london/v006/README.md`. Full shortlist, rejected list, test numbers and canon notes: `docs/pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md`. Handoff table for Chat 7: `docs/pipeline/OVERDRIVE_LONDON_V006_HANDOFF.md`.

## Contents

| Path | What | Bytes | Licence |
|---|---|---:|---|
| `models/elizabeth_tower_3dmr117_r4.glb` | 3DMR 117 rev 4 Elizabeth Tower (Big Ben). 6,194 tris, 15 meshes, 5 materials, 10× 1024² JPG maps | 1,454,640 | CC0 1.0 (author ysimonx) |
| `models/tower_bridge_3dmr122_r4.glb` | 3DMR 122 rev 4 Tower Bridge. 9,184 tris, 9 meshes, 4 materials, 10× 1024² JPG maps. Original (unscaled) | 2,786,640 | CC0 1.0 (author ysimonx) |
| `models/rollershutter_window_01/` | Poly Haven GLTF, `.bin`, 4× 1K JPG maps. 1,104 tris, 2 mesh objects (clean + graffiti variant) | 2,236,225 | CC0 1.0 |
| `models/vinish_london/` | 14 source GLBs from two Vinish.dev packs (12 pieces + 2 full scenes); see table below | 17,175,008 | CC BY 4.0, credit per piece |
| `materials/asphalt_03/` | 3× 2K JPG (diffuse, OpenGL normal, roughness) | 10,978,491 | CC0 1.0 |
| `materials/brick_pavement_04/` | 3× 2K JPG (diffuse, OpenGL normal, roughness) | 9,800,589 | CC0 1.0 |
| `hdri/cobblestone_street_night_2k.hdr` | 2K / 2048×1024 night street HDRI. Reference only, not a runtime sky | 7,064,424 | CC0 1.0 |
| `runtime/` | v1 mixed atlases: 3 × 2048² PNG + JSON manifest. **Kept, do not import as-is** (failed mixed-page test) | 11,887,414 | CC0 1.0 sources |
| `runtime_v007/` | **Runtime set v007**: 9 single-purpose 1024² textures + `london_v006_runtime_manifest_v007.json` (section below) | 11,341,271 | CC0 1.0 sources |
| `ready/v1/` | 16 cleaned ready GLBs + `ready_manifest.json` + `CREDITS_v006.txt` + `logs/` | 19,484,671 | CC0 1.0 / CC BY 4.0 (Vinish) |
| `ready/landmarks/` | **Landmark LOD chains v1 + v2 (use v2)**: Elizabeth Tower + Tower Bridge LOD0/1/2 GLBs (12), 13 atlas PNGs (v2 adds the Elizabeth Tower emissive dial mask), 13 previews, `landmarks_manifest.json` + `landmarks_manifest_v2.json`, logs | 50,543,035 | CC0 1.0 sources (3DMR, ambientCG) |
| `previews/` | 15 source previews, 16 ready previews + GLB contact sheet, atlas previews, v006 and v007 atlas Three.js samples | 13,336,624 | own renders |
| `tools/` | `glb_info.py`, `glb_tree.py`, `glb_prims.py`, `glb_strip_base.py`, `verify_one.py`, `verify_batch.py`, `verify_models.py`, `pack_runtime.py`, `split_runtime_v007.py`, `atlas_three_test.mjs`, `atlas_three_page.js`, `atlas_v007_three_test.mjs`, `atlas_v007_three_page.js`, `glb_three_check.mjs`, `glb_three_page.js`, `landmark_inspect.py`, `landmark_build.py`, `landmark_finish.py`, `landmarks_three_preview.mjs`, `landmarks_three_page.js`, `build_landmarks_manifest.py`, `landmark_build_v2.py`, `landmark_finish_v2.py`, `landmarks_three_preview_v2.mjs`, `landmarks_three_page_v2.js`, `build_landmarks_manifest_v2.py`, `build_ready_manifest.py`, `sf_hunt.py`, `sf_detail.py`, UID lists | 387,708 | own work |

### Vinish.dev London pieces (CC BY 4.0)

Pack pages: https://vinish.dev/free-3d-models/europe-cities/london-westminster-riverside and https://vinish.dev/free-3d-models/europe-cities/london-tower-bridge . Direct GLB pattern: `https://locations.vinish.dev/<pack>/<piece>.glb` (no login). Every file carries its credit line in `asset.copyright` and `extras.license`.

| File | Title / credit line | Tris (Blender) | Materials | Max map | Size (m) | Bytes |
|---|---|---:|---:|---:|---|---:|
| `gothic-clock-tower.glb` | "Gothic Clock Tower" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 2,380 | 9 | 1024 | 20 × 20 × 101.6 | 502,948 |
| `gothic-riverside-palace.glb` | "Gothic Riverside Palace" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 19,582 | 9 | 1024 | 280 × 72 × 118.9 | 1,899,296 |
| `green-iron-bridge.glb` | "Green Iron Bridge" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 9,662 | 6 | 512 | 128 × 40 × 11.0 | 857,204 |
| `twin-tower-bascule-bridge.glb` | "Twin Tower Bascule Bridge" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 10,912 | 9 | 512 | 80 × 220 × 73.4 | 900,820 |
| `brick-warehouse-row.glb` | "Brick Warehouse Row" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 537 | 7 | 512 | 32 × 23 × 28.7 | 350,560 |
| `portland-stone-row.glb` | "Portland Stone Row" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 411 | 9 | 512 | 26 × 21 × 23.3 | 495,692 |
| `medieval-castle.glb` | "Medieval Castle" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 22,097 | 6 | 512 | 160 × 142 × 43.3 | 1,922,620 |
| `castle-keep.glb` | "Castle Keep" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 2,372 | 6 | 512 | 48 × 44 × 43.3 | 275,868 |
| `double-decker-bus.glb` | "Double Decker Bus" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 844 | 8 | 512 | 3.2 × 12.0 × 5.2 | 242,420 |
| `city-black-cab.glb` | "City Black Cab" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 596 | 9 | 512 | 2.4 × 5.6 × 2.8 | 231,012 |
| `red-phone-box.glb` | "Red Phone Box" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 1,504 | 4 | 512 | 1.8 × 1.8 × 3.7 | 205,516 |
| `river-tour-boat.glb` | "River Tour Boat" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 175 | 6 | 256 | 40 × 12 × 5.2 | 35,312 |
| `london-westminster-riverside.glb` | "London Westminster Riverside" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 (full scene, 44,985 unique tris) | — | 47 | 1024 | 401 × 340 × 128 | 4,314,336 |
| `london-tower-bridge.glb` | "London Tower Bridge and Castle" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 (full scene, 51,281 unique tris) | — | 56 | 512 | 461 × 470 × 76 | 4,941,404 |

Notes: the Vinish pieces are own-design "in the style of London" at real metre scale with no names, numerals, signs or logos. Each piece includes `Sidewalk` / `Base_Earth` ground slabs; the ready copies have them removed (section below). The low triangle counts (387–513 on the two rows, 820 on the bus, 572 on the cab) make them backdrop / LOD1 grade, not close-up hero frontage.

## Ready copies (`ready/v1/`)

Made by the sourcing lane on 2026-12-22 with `tools/glb_strip_base.py` + `tools/build_ready_manifest.py`. **Originals in `models/` are untouched.** Nothing here is imported or placed; placement stays with Chat 7.

| Ready file (under `ready/v1/`) | Cleaned | Tris | LOD grade | Size X × Y × Z (m) | Bytes |
|---|---|---:|---|---|---:|
| `elizabeth_tower_3dmr117_r4.glb` | none needed (byte-identical copy); LOD chain now in `ready/landmarks/` | 6,194 | hero | 16.58 × 96.5 × 16.58 | 1,454,640 |
| `tower_bridge_3dmr122_r4_scaled_v1.glb` | transforms baked, scaled to 141 × 303 × 69 m; LOD chain now in `ready/landmarks/` | 9,184 | hero | 141.0 × 69.0 × 303.0 | 2,786,592 |
| `vinish_london/gothic-riverside-palace_clean_v1.glb` | slab removed, y = 0 | 19,558 | hero | 271.3 × 118.0 × 63.61 | 1,742,164 |
| `vinish_london/gothic-clock-tower_clean_v1.glb` | slab removed, y = 0 | 2,356 | mid | 14.4 × 101.6 × 14.4 | 345,828 |
| `vinish_london/green-iron-bridge_clean_v1.glb` | water slab removed, deck kept, y = 0 | 9,650 | mid | 122.0 × 10.58 × 32.39 | 833,132 |
| `vinish_london/twin-tower-bascule-bridge_clean_v1.glb` | water slab removed, deck kept, y = 0 | 10,900 | mid | 31.4 × 73.0 × 216.8 | 876,736 |
| `vinish_london/medieval-castle_clean_v1.glb` | slab removed, y = 0 | 22,073 | mid | 148.96 × 42.35 × 130.96 | 1,853,544 |
| `vinish_london/castle-keep_clean_v1.glb` | slab removed, y = 0 | 2,348 | mid | 43.49 × 42.35 × 39.49 | 206,800 |
| `vinish_london/portland-stone-row_clean_v1.glb` | slab removed, y = 0 | 387 | backdrop | 24.0 × 22.36 × 16.77 | 361,544 |
| `vinish_london/brick-warehouse-row_clean_v1.glb` | slab removed, y = 0 | 513 | backdrop | 28.8 × 27.75 × 18.42 | 216,440 |
| `vinish_london/double-decker-bus_clean_v1.glb` | slab removed, y = 0 | 820 | backdrop | 2.61 × 4.26 × 11.36 | 39,004 |
| `vinish_london/city-black-cab_clean_v1.glb` | slab removed, y = 0 | 572 | backdrop | 1.93 × 1.86 × 4.77 | 27,560 |
| `vinish_london/red-phone-box_clean_v1.glb` | slab removed, y = 0 | 1,480 | hero (prop) | 0.98 × 2.73 × 0.98 | 71,332 |
| `vinish_london/river-tour-boat_clean_v1.glb` | water slab removed, y = 0 | 163 | backdrop | 34.0 × 4.4 × 6.6 | 11,188 |
| `vinish_london/london-westminster-riverside_clean_v1.glb` | ground mesh removed, y = 0 | 41,002 unique / 134,994 drawn | reference | 400.97 × 124.11 × 334.7 | 3,879,960 |
| `vinish_london/london-tower-bridge_clean_v1.glb` | ground mesh removed, y = 0 | 48,347 unique / 148,646 drawn | reference | 460.4 × 73.2 × 464.7 | 4,494,560 |

- `ready/v1/ready_manifest.json` lists the same 16 items with source, bounds, materials, licence, credit line and changes. `ready/v1/CREDITS_v006.txt` is the paste-ready credits text (full wording: `docs/pipeline/OVERDRIVE_LONDON_V006_CREDITS.md`). `ready/v1/logs/` holds the per-file strip JSON, Blender verify log, atlas tests and the GLB check.
- **Slab strip:** the root base mesh (12–24 tris) is removed from all 12 Vinish pieces; bridge deck footpaths stay. In the two scenes the whole ground node is removed (`River_Banks_And_Roads` / `River_Embankments_And_Square`, incl. roads, embankment, water), unused materials/textures dropped (56 → 50 and 47 → 42 materials), BIN repacked, re-based to y = 0 (root shift −3.0 / −4.2 m). Cleaned Vinish files keep the credit line in `asset.copyright` and add `asset.extras.modifications`.
- **Tower Bridge:** scaled from 141.00 × 69.00 × 303.33 m to exactly 141.00 (X) × 303.00 (Z, length) × 69.00 (Y, height) m; root rotation and 0.001 scale baked into world metres +Y up; bounds [−70.616, −4.0, −151.223] to [70.384, 65.0, 151.777]. Note: real Tower Bridge is 244 m between abutments, so the 303 m deck reads ~24 % long; flagged for placement.
- **Re-check in Blender 5.3.1 EEVEE:** all 16 ready files load and render (`logs/blender_verify_ready_v1.txt`, previews in `previews/ready_v1/`); previews of 8 files were viewed — clean, no slab, sitting at y = 0.
- **Load check in three r180 WebGL2:** `tools/glb_three_check.mjs` + `glb_three_page.js`, log `logs/glb_three_check.json`, sheet `previews/ready_v1/glb_three_sheet.png` (viewed). 16 / 16 load with 0 errors and 0 warnings. Bounds and upright match the manifest within 0.0004 m; min y = 0 (Elizabeth Tower −0.5 m and Tower Bridge −4.0 m pier bases kept on purpose); triangle counts exact (scenes 134,994 and 148,646 drawn); 130 / 130 embedded images decoded; base-colour maps sRGB, normal maps linear, no textured mesh without UVs; Vinish pieces carry base colour + normal maps only (no ORM maps); 4 flat-colour items have 0 images. Credit line in place on all 14 Vinish GLBs (`asset.copyright` + `extras.credit` = `"<Title>" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0`, plus title, author, licence, source, modifications); 3DMR pair has no credit fields (CC0). No breakage found. (The separate worktree used for that run was removed afterwards; the main game copy was never written.)

## Landmark LOD chains v2 (`ready/landmarks/`) — use these

Built 2026-12-22 by `tools/landmark_build_v2.py` (Blender 5.3.1) + `tools/landmark_finish_v2.py`; checked and rendered in three r180 by `tools/landmarks_three_preview_v2.mjs` + `landmarks_three_page_v2.js`; manifest built by `build_landmarks_manifest_v2.py`. Manifest: `ready/landmarks/landmarks_manifest_v2.json`. Logs: `ready/landmarks/logs/landmark_build_v2.json`, `landmarks_three_check_v2.json` (+ `_stdout.txt`). **v1 files stay untouched.** CC0 (3DMR / ambientCG), no credit line needed; courtesy note: footprint data © OpenStreetMap contributors (ODbL).

| Landmark | LOD | File (`ready/landmarks/`) | Tris v1 → v2 | Budget | Share of LOD0 | Bytes v2 | Bounds X × Y × Z (m) |
|---|---:|---|---:|---:|---:|---:|---|
| Elizabeth Tower | 0 | `elizabeth_tower_lod0_v2.glb` | 6,194 → 6,194 | 15,000 | 100 % | 3,097,792 | 16.578 × 96.5 × 16.578 |
| | 1 | `elizabeth_tower_lod1_v2.glb` | 1,452 → 1,452 | 1,500 | 23.4 % | 2,843,280 | 16.578 × 96.5007 × 16.578 |
| | 2 | `elizabeth_tower_lod2_v2.glb` | 556 → 598 | < 600 | 9.7 % | 2,721,392 | 16.578 × 96.5028 × 16.578 |
| Tower Bridge | 0 | `tower_bridge_lod0_v2.glb` | 9,184 → 9,184 | 15,000 | 100 % | 3,543,748 | 141.0 × 69.0 × 303.0 |
| | 1 | `tower_bridge_lod1_v2.glb` | 1,406 → 1,492 | 1,500 | 16.2 % | 2,924,648 | 141.0 × 69.0182 × 303.0 |
| | 2 | `tower_bridge_lod2_v2.glb` | 519 → 567 | < 600 | 6.2 % | 2,794,672 | 141.0 × 69.0182 × 303.0 |

- **What changed in v2:** Elizabeth Tower adds `atlas/elizabeth_tower_emissive_1024_v2.png` (1024² sRGB mask, lit only on the 8 dial-glass discs, same atlas UV space, 8,075 B) on the same single material: `emissiveFactor` [1,1,1], `KHR_materials_emissive_strength` 1.8, so the dials glow at night without floodlights (`emissiveIntensity` 0 by day, 1.8 at night; three r180 GLTFLoader sets 1.8 on load). LOD2 keeps the corner chamfer, cornice and balustrade (bounds match LOD0), dial glass 4 × 24, hands 4 × 8, gold frames 4 × 12; a UV/AO repair pass removes the black slashes seen in v1. Tower Bridge LOD1/LOD2 walkways are truss member boxes (60 / 36 tris each) instead of convex hulls. Albedo, normal and ORM pages are byte-identical to v1. Material names: `landmark_elizabeth_tower_v2`, `landmark_tower_bridge_v2`. GPU estimate: 22.37 MB (Elizabeth Tower, 4 pages) + 16.78 MB (Tower Bridge) = 39.15 MB both.
- **Three r180 check v2:** 6 / 6 load, 0 console errors/warnings, tris exact, 1 material each, ET emissive map 1024 sRGB with `emissiveIntensity` 1.8 at load (TB none), bounds ok, pivot and min y = 0 on all six.
- **Previews v2 (viewed):** `ready/landmarks/previews/elizabeth_tower_night_noflood_v2.png` (night rig, floodlights off: only the dials glow), `elizabeth_tower_night_v2.png` (next to `elizabeth_tower_night_v1.png`), `elizabeth_tower_dusk_v2.png` (lamps off), `tower_bridge_dusk_v2.png`, `tower_bridge_night_v2.png`, `elizabeth_tower_lods_v2.png`, `tower_bridge_lods_v2.png`.
- **Placement recommendation (metres from the loop; `landmarks_manifest_v2.json` → `placementNotes`; read-only probe of `game/src/maps/london.js`, no map edit):**
  - Elizabeth Tower: d = 1,140 m, right side, footprint centre l = +19.8 m (16.58 × 16.58 m; d 1,131.7–1,148.3, l 11.51–28.09); world centre (487.71, 22.59, 866.02); heading 84.56°, yaw −84.56°; base y = road altitude 22.59 m; map gap [1115, 1170] right; placeholder (d 1,140, l 16, front 11.5 m) matches the 11.51 m model front.
  - Tower Bridge: compress to 244 m along the deck axis (rotate −22.52° about Y, scale Z × 0.7607), centre d = 1,594 m, l = 0 (ends 1,472–1,716), yaw −15.90°, base y = road altitude − 12.0 = 9.81 m; road deviation −3.45..+3.42 m from the chord (fits the 19.26 m deck); river 90 m wide d 1,549–1,639, both piers in the water. As-is 320.74 m does not fit (centre 1,590: −8.42..+9.16 m); track-doc zone d 1,650–1,770 does not fit either (road bends 29°) → Chat 13 / headmaster decision.
- **Open:** no import yet; the import/look stage sets `emissiveIntensity` from the night factor; the 244 m compression is an import step (the GLBs keep the 141 × 303 × 69 m lock); no perf-probe run.

## Landmark LOD chains v1 (`ready/landmarks/`) — superseded by v2, kept for reference

Built 2026-12-22 by `tools/landmark_build.py` (Blender 5.3.1) + `tools/landmark_finish.py` from the ready/v1 landmarks (read-only); checked and rendered in three r180 by `tools/landmarks_three_preview.mjs` + `landmarks_three_page.js`. Manifest: `ready/landmarks/landmarks_manifest.json`. Logs: `ready/landmarks/logs/landmark_build.json`, `landmarks_three_check.json` (+ `_stdout.txt`). **CC0 (3DMR / ambientCG), no credit line needed; courtesy note: footprint data © OpenStreetMap contributors (ODbL).**

| Landmark | LOD | File (`ready/landmarks/`) | Tris | Budget | Share of LOD0 | Bytes | Bounds X × Y × Z (m) |
|---|---:|---|---:|---:|---:|---:|---|
| Elizabeth Tower | 0 | `elizabeth_tower_lod0_v1.glb` | 6,194 | 15,000 | 100 % | 3,088,808 | 16.578 × 96.5 × 16.578 |
| | 1 | `elizabeth_tower_lod1_v1.glb` | 1,452 | 1,500 | 23.4 % | 2,832,120 | 16.578 × 96.5007 × 16.578 |
| | 2 | `elizabeth_tower_lod2_v1.glb` | 556 | < 600 | 9.0 % | 2,709,572 | 15.694 × 96.5028 × 15.7375 |
| Tower Bridge | 0 | `tower_bridge_lod0_v1.glb` | 9,184 | 15,000 | 100 % | 3,543,568 | 141.0 × 69.0 × 303.0 |
| | 1 | `tower_bridge_lod1_v1.glb` | 1,406 | 1,500 | 15.3 % | 2,913,324 | 141.0 × 69.0182 × 303.0 |
| | 2 | `tower_bridge_lod2_v1.glb` | 519 | < 600 | 5.7 % | 2,789,440 | 141.0 × 69.0182 × 303.0 |

- **Budgets:** all six pass (LOD0 ≤ 15,000; LOD1 ≤ 1,500 = 10 % of the 15k cap; LOD2 < 600).
- **Pivot and base:** origin at the footprint centre (x = 0, z = 0), lowest vertex at y = 0, identical on all three LODs (measured in three r180: bounds centre x/z 0.0000, min y 0.0000). Shift from ready/v1: Elizabeth Tower glTF (0, +0.50, 0) m; Tower Bridge (+0.116, +4.000, −0.277) m, so the pier bases now start at y = 0. Tower Bridge scale locked: X 141.0, Z 303.0, Y 69.0 (LOD1/LOD2 69.02). LOD0 geometry is unchanged (hero); LOD1/LOD2 are per-part collapse decimations of the LOD0 atlas mesh (welded at 0.5 mm first, iterative collapse).
- **One material each:** `landmark_elizabeth_tower_v1`, `landmark_tower_bridge_v1` — `MeshStandardMaterial` with albedo (sRGB) + normal (linear) + ORM (linear: R AO, G roughness, B metal, also bound as occlusion), tangents exported, clamp sampler, plain mipmaps, flat shading. Each landmark's 4–5 tiling material slots were welded, smart-UV unwrapped and Cycles-baked 1024 from the original mesh (albedo EMIT, normal TANGENT, roughness / metallic EMIT, AO 24 samples).
- **Atlas pages** (`ready/landmarks/atlas/`, 1024 × 1024 PNG, also embedded in each GLB): Elizabeth Tower — albedo 496,976 B, normal 1,065,329 B, ORM 1,060,591 B (2.62 MB); Tower Bridge — albedo 785,349 B, normal 960,695 B, ORM 963,492 B (2.71 MB). GPU estimate with mips: 3 × 5.59 = 16.78 MB per landmark (33.55 MB both) vs 10 × 5.59 = 55.9 MB per landmark for the source maps and 5 / 4 materials before. Close-up stone detail is softer than the original tiling textures (raw non-black texels 73.2 % / 57.5 %).
- **LOD notes:** Elizabeth Tower LOD1 is near-identical to LOD0; LOD2 is a 350 m+ silhouette (stone corners chamfer to 15.69 × 15.74 m, dial faces and gold frames rough). Tower Bridge LOD1/LOD2 high walkways are convex-hull boxes (12 tris each) instead of lattice; LOD2 is the bridge outline. Tower Bridge LOD1/LOD2 height 69.02 m (+2 cm).
- **Three r180 check:** 6 / 6 load, 0 console errors/warnings, tris exact, 1 material each, albedo sRGB / normal linear / ORM linear + aoMap all 1024², bounds ok, pivot and min y = 0 on all six.
- **Previews (viewed):** `ready/landmarks/previews/elizabeth_tower_dusk_v1.png`, `elizabeth_tower_night_v1.png`, `tower_bridge_dusk_v1.png`, `tower_bridge_night_v1.png` (1280 × 800 dusk / night rigs in three r180, with floodlights and sodium points at night) and `elizabeth_tower_lods_v1.png`, `tower_bridge_lods_v1.png` (LOD0 / LOD1 / LOD2 side by side, labelled tris).
- **Placement note (one line each, for Chat 7 / Chat 13):**
  - Elizabeth Tower: London loop sector 2 (Westminster), d ≈ 1,000–1,140 m at Parliament Square on the north bank; footprint off the racing line, clock dials turned to the road approach; base y = 0, pivot at the footprint centre.
  - Tower Bridge: London loop sector 4 (Tower Bridge and the City), d ≈ 1,650–1,770 m; crosses the river on the loop heading with its 303 m length (Z) along the road axis; base y = 0, pivot at the deck footprint centre.
- **Open:** clock dial is not emissive (night preview uses floodlights; a lit dial needs an emissive mask or a light at import/look); no LDN1 import yet; no perf-probe run; Tower Bridge keeps the 303 m length (real 244 m).

## Licences and credits

- **Poly Haven (CC0 1.0, no credit required):** https://polyhaven.com/license — assets: https://polyhaven.com/a/rollershutter_window_01 (author MP), https://polyhaven.com/a/asphalt_03 (Dario Barresi, Charlotte Baglioni), https://polyhaven.com/a/brick_pavement_04 (Charlotte Baglioni), https://polyhaven.com/a/cobblestone_street_night (Greg Zaal, Jenelle van Heerden).
- **3DMR (CC0 1.0 Universal, no credit required; author ysimonx):** `https://3dmr.eu/model/117` (Elizabeth Tower) and `https://3dmr.eu/model/122` (Tower Bridge), rev 4 uploaded 2026-12-06. Source pages: "This 3d model is made available under the Creative Commons CC0 1.0 Universal Public Domain Dedication". Description note: footprint data © OpenStreetMap contributors (ODbL); scripts CC0. The earlier ON HOLD note is resolved. The landmark LOD chains in `ready/landmarks/` are derived from these and stay CC0.
- **ambientCG (CC0 1.0, no credit required):** Plaster001, Metal032, Metal027, RoofingTiles003 — baked into the landmark atlases.
- **Vinish.dev (CC BY 4.0, credit required):** 14 GLBs in `models/vinish_london/` (12 pieces + 2 full scenes). Each file carries its credit line in `asset.copyright` / `extras.license`: `"<Title>" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0`. For the ready copies the line to show is: `"<Title>" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.` (scenes: "ground base removed"). Licence text: https://creativecommons.org/licenses/by/4.0/ . One line per title that ships; full paste block in `ready/v1/CREDITS_v006.txt` and `docs/pipeline/OVERDRIVE_LONDON_V006_CREDITS.md`.
- **Excluded file:** `models/rollershutter_window_01/textures/rollershutter_window_01_graffiti_diff_1k.jpg` contains readable tags and foreign-language words on the shutter. It is not packed into any runtime texture and must not ship.
- Licence rows were added to `docs/knowledge/assets/licences.md` on 2026-12-22 in the section "London v006 external assets: owners, credit lines and ready copies": 2 3DMR CC0 rows, 4 Poly Haven CC0 rows, 14 Vinish CC BY 4.0 rows, the v006 atlas pages, the v007 split texture set and the landmark LOD chains.

## Runtime set v007 (`runtime_v007/`) — use this set

Built 2026-12-22 by `python tools/split_runtime_v007.py` from the v1 atlas quadrants (read-only on `runtime/`). **Headmaster ruling: do not use the mixed page; split it.** Output: 9 textures of 1024 × 1024 RGB PNG + `london_v006_runtime_manifest_v007.json` (38,218 B, schema `overdrive.london.runtime_texture_manifest.v2`). No new art; no reserved grey area; one purpose per texture.

- Content 1008 × 1008 at px (8, 8) — LANCZOS resample of the old 1024 quadrant (normal re-normalised) — with an 8 px wrap-around gutter (periodic copy of the opposite content edge). Content rect px `[8, 8, 1008, 1008]`; content rect UV `[0.0078125, 0.0078125, 0.9921875, 0.9921875]`; full rect `[0, 0, 1, 1]`.
- Same world tile as v006: 1024 px world tile (road 2.0 m, pavement 2.0 m, facade_shutter 2.0 m nominal shutter panel).
- Sampler: `RepeatWrapping`, `LinearMipmapLinearFilter`, `generateMipmaps = true`, anisotropy 4, flipY true; albedo loaded as `SRGBColorSpace`, normal and ORM as `NoColorSpace`. Plain mips, no LOD cap.
- Tiling: map UV into the content rect and repeat inside it with `fract` + `textureGrad` using the gradient of the un-fractured UV scaled by 0.984375. Do not repeat the full 0…1 texture (that shows the 16 px gutter strip; measured seam error 4–255 levels).

| Texture | Surface | Map | Colour space | Bytes |
|---|---|---|---|---:|
| `tex_road_albedo_1024_v007.png` | Asphalt 03 | albedo | sRGB | 1,772,188 |
| `tex_road_normal_1024_v007.png` | Asphalt 03 | normal | linear | 1,832,568 |
| `tex_road_orm_1024_v007.png` | Asphalt 03 | ORM | linear | 723,519 |
| `tex_pavement_albedo_1024_v007.png` | Brick Pavement 04 | albedo | sRGB | 1,900,075 |
| `tex_pavement_normal_1024_v007.png` | Brick Pavement 04 | normal | linear | 1,764,521 |
| `tex_pavement_orm_1024_v007.png` | Brick Pavement 04 | ORM | linear | 439,244 |
| `tex_facade_shutter_albedo_1024_v007.png` | Rollershutter Window 01 | albedo | sRGB | 1,200,651 |
| `tex_facade_shutter_normal_1024_v007.png` | Rollershutter Window 01 | normal | linear | 554,264 |
| `tex_facade_shutter_orm_1024_v007.png` | Rollershutter Window 01 | ORM | linear | 1,116,023 |
| **Total (9 files)** | | | | **11,303,053** |

**Size and budget:** 11,303,053 B on disk vs old 11,870,779 B (−567,726 B, −4.78 %); per family road 4,643,797 → 4,328,275, pavement 4,397,422 → 4,103,840, facade_shutter 2,829,560 → 2,870,938. GPU estimate with mips: 9 × 5.59 MB = 50.33 MB vs old 3 × 22.37 = 67.11 MB (−16.78 MB, −25.0 %). Against `OVERDRIVE_PERF_STRATEGY.md`: every page 1024² (rule: ≤ 2048, prefer 1024 → pass); London High probe 267.8–276.4 MB + 50.33 MB = 318.1–326.7 MB vs 520 MB gate → pass on the estimate (193–202 MB headroom); inside the ~64 MB London atlas design budget alone (50.33 MB, 78.6 %), but together with the v001 pack (61.1 MB) the total is 111.43 MB → over the design budget, so load only the families used (one family = 16.78 MB). No probe run yet.

**Three.js r180 WebGL2 test** (`tools/atlas_v007_three_test.mjs` + `atlas_v007_three_page.js`; log `ready/v1/logs/atlas_v007_three_test.json` + `_stdout.txt`; sample `previews/atlas_v007_three_test.png`, viewed): content rect decode exact (max diff 0) for all 9; every gutter pixel equals the wrap copy (diff 0); albedo as `SRGBColorSpace` within 0.53–0.85 / 255 of the sRGB→linear formula, normal/ORM linear raw exact; LOD 10 (1 × 1) centre = own tile mean within 2.2 levels (old page: 66–147 levels off); seam 2 × 2 at 512 px: recipe max 1–34 levels vs the stand-alone tile (resample noise), wrong full-texture repeat 4–255; tiled render at 32 / 16 / 8 / 4 / 2 px per tile: bad pixels (> 8 levels) 0 % for road and pavement, shutter albedo 0.2 / 0 / 0 / 0 / 0 %, shutter normal 1.95 / 0 / 0 / 0 / 0 %, shutter ORM 9.18 / 6.64 / 4.69 / 0 / 0 % (the 1024 → 1008 resample on crisp shutter edges, not bleed; mean RGB within ~1.5 levels at every size). Naive `fract` without `textureGrad` is worse at 16–4 px; use the recipe.

### Old v1 mixed pages (`runtime/`) — do not import

Built by `python tools/pack_runtime.py`: 3 × 2048² PNG, 4 quadrants of 1024² (albedo sRGB, normal linear, ORM linear, reserved grey), 11,870,779 B + manifest 16,635 B. Kept unchanged for reference. Sizes: before 22,295,285 B (9 packed source JPGs; 29,359,709 B including the HDRI) → after 11,870,779 B. Three.js r180 test (`logs/atlas_three_test.json`): rect decode exact, but whole-page sRGB load breaks normal/ORM tiles; flush 2 × 2 quadrants bleed from LOD 2; the `tileUV` fract style leaks at the seams (25 / 37 / 74 levels); guarded sampler failed below 8 px per tile. Verdict: do not import the mixed page. The manifest lists every texture with source file, licence, colour space, rects, channels and modifications, plus the excluded graffiti map and the reference-only HDRI (not a runtime sky).

## Verification

- Headless Blender 5.3.1 (EEVEE): all 15 source GLB/GLTF files imported with no error, triangle counts and sizes measured, previews rendered to `previews/`. All 16 ready files in `ready/v1/` imported and rendered with no error; 8 ready previews viewed (clean, no slab, y = 0). Both landmark builds ran headless (Cycles bake ×5, decimation, GLB export) with the per-LOD tri budgets met.
- `tools/glb_info.py` parsed every source GLB directly; `tools/glb_tree.py` / `glb_prims.py` / `verify_batch.py` checked structure before and after stripping; `tools/landmark_inspect.py` / `landmark_finish.py` / `build_landmarks_manifest.py` check the v1 landmark LOD GLBs (tris, bound centre and min y, 1 material, 3 atlas pages); `landmark_build_v2.py` / `landmark_finish_v2.py` / `build_landmarks_manifest_v2.py` build and check the v2 files (4 pages on Elizabeth Tower incl. the emissive mask).
- Three.js r180 WebGL2: v1 atlas test (§5.1), v007 texture test (§5.2), ready GLB load check (§6.2), landmark LOD check with dusk/night previews (`ready/landmarks/logs/landmarks_three_check.json`, v2: `landmarks_three_check_v2.json`).
- Atlas PNGs, the v006 / v007 test samples, the GLB contact sheet, the six v1 landmark previews and the seven v2 previews (viewed, including 2× zoom on Elizabeth Tower LOD2) viewed.
- Sketchfab hunt: public API only; 34 queries, 428 downloadable CC0/CC BY results kept in the research JSON, 57 candidate details fetched; every Sketchfab download endpoint returned 401 without auth, so no Sketchfab file was downloaded. They wait on Aryan's login.
- Grab3D is blocked by ruling (no AI-generated content) and stays rejected.
- Not tested: no ready GLB, runtime texture or landmark LOD chain has been imported into the game pack (no LDN1 importer), no perf-probe run, no placement, and no visual review in the game.

## Use boundary

Staged source material, cleaned ready copies, runtime textures and landmark LOD chains only. Do not replace the STRADA wet-road shader, add the HDRI as a runtime sky, place the assets in the map, or carry any model graffiti/text into a shipped facade. Keep the Art Bible muted wet London palette and one warm/red accent rule. Assets go only at Story Bible / London track locations when placement work is authorised (Chat 7 / Chat 13).

## Runtime import (v014, game lane, 2026-12-22)

- `tools/strada/import-london-v006-landmarks.mjs` reads `ready/landmarks/landmarks_manifest_v2.json` and the six `*_v2.glb` files (read-only), then writes only into `public/london/v006/`: `landmarks.json`, six `*_lod{0,1,2}.bin` files and the seven `atlas/*.png` pages (copied unchanged, except the v015 Tower Bridge albedo tone pass below). The v2 GLBs and the track doc are not edited.
- Tower Bridge is an import step only: rotate to put the deck axis on Z (+22.52 deg in three.js convention; the manifest wording is -22.52 deg), compress Z to 244 m (scale 0.7607451 from the measured 320.74 m LOD0 length), keep X 57.72 m and Y 69 m. Placement d 1594, l 0, yaw = -heading(1594). `baseYOffset` is -14.25, not the manifest -12.0: the measured deck top is 13.6 m above the pivot, so -12.0 would put it 1.4-1.7 m above the fixed road; at -14.25 the deck top stays 0.1-0.9 m below the road over the span. `placement.note` keeps the manifest summary; `placement.baseYNote` records the override.
- Elizabeth Tower: d 1140, l 19.8, base y = `altitude(1140)` = 22.59 m, yaw = -heading(1140); replaces the v001 chunk 14 placeholder `elizabeth_tower`.
- Runtime: `src/london-landmarks.js` (one ShaderMaterial per landmark shared by its three LODs; albedo sRGB, normal/ORM linear, emissive sRGB; `flipY=false`; ClampToEdge; mipmaps; anisotropy 4). Three LODs per landmark: 6,194 / 1,452 / 598 tris (Elizabeth Tower) and 9,184 / 1,492 / 567 tris (Tower Bridge). Emissive is `1.8 * smoothstep(0.5, 0.9, dusk)` (0 by day, 1.8 at full night); Tower Bridge has no emissive page.
- Review record and numbers: `docs/pipeline/OVERDRIVE_LOOK_AUDIT.md` section 14; shots and report in `reviews/london_rendering/shots/night/v014_*`, `reviews/london_rendering/shots/day/v014_*` and `reviews/london_rendering/shots/v014_landmarks_report.json` (review folder outside the game repo).

## Bridge fit and dial pass (v015, game lane, 2026-12-22)

- Data: `src/maps/london.js` adds `riverPatches` (`tower-bridge`: gap d 1552-1635; water d 1558-1636, y 18.8, bed 16.4, half-width 60 m; quay edge 9.0, width 0.5, parapet 0.35, bank 0.3). Districts, landmarks, track doc and `public/london/v007/placements.json` are unchanged.
- Gap: `clearPlanGaps()` in `src/london-buildings.js` drops the 8 v007 blocks centred in the gap at load (c19L2, c19L3, c19R2, c19R3, c20L0, c20L1, c20R0, c20R1); active kit blocks 163 -> 155, both rows end 1556.652 and resume 1636.902.
- Water/quay: `src/london-river.js` builds one flat water plane (160 tris, `city.groundMat`, tone 0.20/0.29/0.40) and one merged stone quay mesh (576 tris, `city.mats.masonry` v001 cell 3); `src/road.js` cuts the yard ground for the water rows outside |l| <= 9 m. Road, pavements and the bridge portal are unchanged. Adds 2 draws and 736 tris when visible.
- Chains: the Tower Bridge albedo copy `atlas/tower_bridge_albedo_1024_v2.png` is desaturated 28 % on blue-dominant pixels (190,632 px) by the importer; chain geometry, source atlas and v2 GLBs are untouched. `landmarks.json` records `import.tower_bridge.atlasTone`.
- Dial: strength stays 1.8 with a soft shoulder `glow/(1+.85*glow)` (0.71 at full mask, hue kept); `landmarkNightLift` adds a cool albedo fill on Elizabeth Tower at night (0 by day; 0 on Tower Bridge).
- Review record: section 15 in `docs/pipeline/OVERDRIVE_LOOK_AUDIT.md`.
