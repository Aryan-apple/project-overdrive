# London free asset staging — v006

Research date: 2026-12-21 (round 1), updated 2026-12-22 (rounds 2–3). Budget: £0. Staged sources and ready copies only; nothing here is placed in the map, shader or game pack.

**Licence status (checked on the source pages 2026-12-22):** Poly Haven items are CC0 1.0. The 14 Vinish.dev GLBs are **CC BY 4.0, credit required**. The two `3dmr` GLBs (`elizabeth_tower_3dmr117_r4.glb`, `tower_bridge_3dmr122_r4.glb`) are **CC0 1.0 Universal**, author **ysimonx**; the earlier ON HOLD note is resolved. Licence rows with source page, author and exact credit line: `docs/knowledge/assets/licences.md`, section "London v006 external assets: owners, credit lines and ready copies (checked 2026-12-22)".

This folder is at `E:/PROJECT_OVERDRIVE_WEB/assets/london/v006/`, outside the game Git root (`E:/PROJECT_OVERDRIVE_WEB/game`), and is kept out of Git (116 files, 94,703,113 B / 90.3 MiB). A copy of this README is tracked in the game repo at `public/london/v006/README.md`. Full shortlist, rejected list, atlas test numbers and canon notes: `E:/PROJECT_OVERDRIVE_REPO/docs/pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md`. Handoff table for Chat 7: `E:/PROJECT_OVERDRIVE_REPO/docs/pipeline/OVERDRIVE_LONDON_V006_HANDOFF.md`.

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
| `runtime/` | 3 atlas PNGs + JSON manifest (section below) | 11,887,414 | CC0 1.0 sources |
| `ready/v1/` | 16 cleaned ready GLBs + `ready_manifest.json` + `logs/` (section below) | 19,354,684 | CC0 1.0 / CC BY 4.0 (Vinish) |
| `previews/` | 15 source previews, 16 ready previews, atlas previews and atlas Three.js sample | 11,851,653 | own renders |
| `tools/` | `glb_info.py`, `glb_tree.py`, `glb_prims.py`, `glb_strip_base.py`, `verify_one.py`, `verify_batch.py`, `verify_models.py`, `pack_runtime.py`, `atlas_three_test.mjs`, `atlas_three_page.js`, `build_ready_manifest.py`, `sf_hunt.py`, `sf_detail.py`, UID lists | 102,574 | own work |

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
| `elizabeth_tower_3dmr117_r4.glb` | none needed (byte-identical copy) | 6,194 | hero | 16.58 × 96.5 × 16.58 | 1,454,640 |
| `tower_bridge_3dmr122_r4_scaled_v1.glb` | transforms baked, scaled to 141 × 303 × 69 m | 9,184 | hero | 141.0 × 69.0 × 303.0 | 2,786,592 |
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

- `ready/v1/ready_manifest.json` lists the same 16 items with source, bounds, materials, licence, credit line and changes (19,201,024 B of GLBs + manifest; `logs/` adds the per-file JSON, the Blender verify log and the atlas test results).
- **Slab strip:** the root base mesh (12–24 tris) is removed from all 12 Vinish pieces; bridge deck footpaths stay. In the two scenes the whole ground node is removed (`River_Banks_And_Roads` / `River_Embankments_And_Square`, incl. roads, embankment, water), unused materials/textures dropped (56 → 50 and 47 → 42 materials), BIN repacked, re-based to y = 0 (root shift −3.0 / −4.2 m). Cleaned Vinish files keep the credit line in `asset.copyright` and add `asset.extras.modifications`.
- **Tower Bridge:** scaled from 141.00 × 69.00 × 303.33 m to exactly 141.00 (X) × 303.00 (Z, length) × 69.00 (Y, height) m; root rotation and 0.001 scale baked into world metres +Y up; bounds [−70.616, −4.0, −151.223] to [70.384, 65.0, 151.777]. Note: real Tower Bridge is 244 m between abutments, so the 303 m deck reads ~24 % long; flagged for placement.
- **Re-check:** all 16 ready files load and render in Blender 5.3.1 EEVEE (`logs/blender_verify_ready_v1.txt`, previews in `previews/ready_v1/`); previews of 8 files were viewed — clean, no slab, sitting at y = 0.

## Licences and credits

- **Poly Haven (CC0 1.0, no credit required):** https://polyhaven.com/license — assets: https://polyhaven.com/a/rollershutter_window_01 (author MP), https://polyhaven.com/a/asphalt_03 (Dario Barresi, Charlotte Baglioni), https://polyhaven.com/a/brick_pavement_04 (Charlotte Baglioni), https://polyhaven.com/a/cobblestone_street_night (Greg Zaal, Jenelle van Heerden).
- **3DMR (CC0 1.0 Universal, no credit required; author ysimonx):** `https://3dmr.eu/model/117` (Elizabeth Tower) and `https://3dmr.eu/model/122` (Tower Bridge), rev 4 uploaded 2026-12-06. Source pages: "This 3d model is made available under the Creative Commons CC0 1.0 Universal Public Domain Dedication". Description note: footprint data © OpenStreetMap contributors (ODbL); scripts CC0. The earlier ON HOLD note is resolved.
- **Vinish.dev (CC BY 4.0, credit required):** 14 GLBs in `models/vinish_london/` (12 pieces + 2 full scenes). Each file carries its credit line in `asset.copyright` / `extras.license`: `"<Title>" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0`. For the ready copies the line to show is: `"<Title>" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.` Licence text: https://creativecommons.org/licenses/by/4.0/ .
- **Excluded file:** `models/rollershutter_window_01/textures/rollershutter_window_01_graffiti_diff_1k.jpg` contains readable tags and foreign-language words on the shutter. It is not packed into the runtime atlases and must not ship.
- Licence rows were added to `docs/knowledge/assets/licences.md` on 2026-12-22 in the new section "London v006 external assets: owners, credit lines and ready copies": 2 3DMR CC0 rows, 4 Poly Haven CC0 rows, 14 Vinish CC BY 4.0 rows, plus the runtime atlas pages.

## Runtime atlases (`runtime/`)

Built by `python tools/pack_runtime.py`. One atlas per material family, 2,048 px max, 1,024 px world tiles, 4 quadrants of 1,024 × 1,024:

- q0 (0, 0) albedo (sRGB) — road / pavement / window shutter
- q1 (1024, 0) OpenGL normal, +Y up, linear (re-normalised after resize) — road / pavement / facade
- q2 (0, 1024) ORM data, linear: R = AO, G = roughness, B = metal — road / pavement / facade
- q3 (1024, 1024) reserved, flat neutral grey, never sampled

| File | Family | Bytes | Decoded RGBA | WebP q92 test (not saved) |
|---|---|---:|---:|---:|
| `runtime/atlas_road_2048.png` | road (Asphalt 03) | 4,643,797 | 16.8 MB | 827,478 |
| `runtime/atlas_pavement_2048.png` | pavement (Brick Pavement 04) | 4,397,422 | 16.8 MB | 710,492 |
| `runtime/atlas_facade_shutter_2048.png` | facade_shutter (Rollershutter clean variant) | 2,829,560 | 16.8 MB | 311,602 |
| `runtime/london_v006_runtime_manifest.json` | manifest | 16,635 | — | — |

Sizes: before 22,295,285 B (9 packed source JPGs; 29,359,709 B including the HDRI) → after 11,870,779 B of PNG atlases. The manifest lists every texture with source file, licence, intended use, colour space, atlas, atlas rect in px (top-left origin) and UV (bottom-left origin), channels and modifications; it also lists the excluded graffiti map, the reference-only HDRI, the size report and the not-verified list.

**Three.js test (three r180, WebGL2, ANGLE D3D11; 2026-12-22):** `tools/atlas_three_test.mjs` + `tools/atlas_three_page.js`; results `ready/v1/logs/atlas_three_test.json` + `_stdout.txt`; sample render `previews/atlas_three_test.png` (viewed).

- Rect decode is exact (all 9 tiles, diff 0) with the manifest UVs, default flipY, ClampToEdge and a linear page; shader sRGB decode on albedo only is within 1/255.
- **Whole-page sRGB load breaks normal/ORM tiles** (the current `london-pack.js` colour pattern): road normal mean [126.5, 126.3, 254.0] → [54.2, 54.2, 253.2]; shutter ORM [211.4, 168.8, 253.8] → [196.7, 102.8, 252.7]. Load the page linear and decode albedo in the shader, or split pages.
- **Flush 2 × 2 tiles bleed under mips** from LOD 2 (pavement normal already at LOD 1), 43–75 levels off at LOD 2; at LOD 11 every tile centre is the 4-quadrant mix.
- **Current `tileUV` style is unsafe on the mixed page:** worst seam pixel diff 25 (road), 37 (pavement), 74 (shutter albedo) levels; 3.4–10.7 % bad pixels at 32 px per tile, 25 % at 4 px.
- Guarded sampler (3.5 % inset + `textureGrad` from the pre-`fract` UV + LOD cap 6) is clean for road/pavement at 32 / 16 / 8 px per tile but fails below 8 px per tile and zooms the shutter slats at 32 px.
- **Rule before import:** do not import the mixed page as-is. Split into single-purpose textures (albedo sRGB, normal, ORM; 1024² with 8 px gutters) at import, or use linear load + shader sRGB decode + guarded sampler with tiles never under 8 px on screen. Keep the STRADA wet-road shader and London LUT sky (the HDRI is reference only). Details: `docs/pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md` §5.1.

## Verification

- Headless Blender 5.3.1 (EEVEE): all 15 source GLB/GLTF files imported with no error, triangle counts and sizes measured, previews rendered to `previews/`. Previews of the landmarks, palace, bridges, warehouse row, stone row, bus and phone box were viewed and read correctly.
- All 16 ready files in `ready/v1/` imported and rendered with no error in Blender 5.3.1; 8 ready previews viewed (clean, no slab, y = 0).
- `tools/glb_info.py` parsed every source GLB directly (triangles, accessors, embedded image sizes, `asset.copyright` / `extras.license`); `tools/glb_tree.py` / `glb_prims.py` / `verify_batch.py` checked structure before and after stripping.
- Atlas PNGs viewed as 640 px previews; Three.js r180 WebGL2 test run (above).
- Sketchfab hunt: public API only; 34 queries, 428 downloadable CC0/CC BY results kept in the research JSON, 57 candidate details fetched; every Sketchfab download endpoint returned 401 without auth, so no Sketchfab file was downloaded. They wait on Aryan's login.
- Grab3D is blocked by ruling (no AI-generated content) and stays rejected.
- Not tested: no ready GLB has been loaded in the Three.js game, no atlas has been baked into LDN1 (importer does not exist yet), no game placement, and no visual review in the game.

## Use boundary

Staged source material and cleaned ready copies only. Do not replace the STRADA wet-road shader, add the HDRI as a runtime sky, place the assets in the map, or carry any model graffiti/text into a shipped facade. Keep the Art Bible muted wet London palette and one warm/red accent rule. Assets go only at Story Bible / London track locations when placement work is authorised (Chat 7).
