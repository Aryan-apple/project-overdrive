# London free asset staging — v006

Research date: 2026-12-21 (round 1), updated 2026-12-22 (round 2). Budget: £0. Staged sources only; nothing here is placed in the map, shader or placement.

**Licence status (corrected 2026-12-22 by Chat 7, per HEADMASTER ruling 4):** this folder is no longer Poly Haven CC0 only.
Poly Haven items are CC0 1.0. The 14 Vinish.dev GLBs are **CC BY 4.0, credit required** (credit line per piece in the table below).
The two `3dmr` GLBs (`elizabeth_tower_3dmr117_r4.glb`, `tower_bridge_3dmr122_r4.glb`) are **ON HOLD: no licence statement**.
Their embedded metadata names only the texture source (ambientCG, CC0). Do not import or ship them until the source and licence are recorded.

This folder is at `E:/PROJECT_OVERDRIVE_WEB/assets/london/v006/`, outside the game Git root (`E:/PROJECT_OVERDRIVE_WEB/game`), and is kept out of Git (about 68.7 MB / 65.6 MiB). A copy of this README is tracked in the game repo at `public/london/v006/README.md`. Full shortlist, rejected list and canon notes: `E:/PROJECT_OVERDRIVE_REPO/docs/pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md`.

## Contents

| Path | What | Bytes | Licence |
|---|---|---:|---|
| `models/elizabeth_tower_3dmr117_r4.glb` | 3DMR 117 rev 4 Elizabeth Tower (Big Ben). 6,194 tris, 15 meshes, 5 materials, 10× 1024² JPG maps. Metadata: `SolidCraft 0.53.0 + textures ambientCG (CC0)` | 1,454,640 | **ON HOLD - no licence** |
| `models/tower_bridge_3dmr122_r4.glb` | 3DMR 122 rev 4 Tower Bridge. 9,184 tris, 9 meshes, 4 materials, 10× 1024² JPG maps. Metadata: `SolidCraft 0.53.0 + textures ambientCG (CC0)` | 2,786,640 | **ON HOLD - no licence** |
| `models/rollershutter_window_01/` | Poly Haven GLTF, `.bin`, 4× 1K JPG maps. 1,104 tris, 2 mesh objects (clean + graffiti variant) | 2,236,225 | CC0 1.0 |
| `models/vinish_london/` | 14 GLBs from two Vinish.dev packs (12 pieces + 2 full scenes); see table below | 17,175,008 | CC BY 4.0, credit per piece |
| `materials/asphalt_03/` | 3× 2K JPG (diffuse, OpenGL normal, roughness) | 10,978,491 | CC0 1.0 |
| `materials/brick_pavement_04/` | 3× 2K JPG (diffuse, OpenGL normal, roughness) | 9,800,589 | CC0 1.0 |
| `hdri/cobblestone_street_night_2k.hdr` | 2K / 2048×1024 night street HDRI. Reference only, not a runtime sky | 7,064,424 | CC0 1.0 |
| `runtime/` | 3 atlas PNGs + JSON manifest (section below) | 11,887,414 | CC0 1.0 sources |
| `previews/` | 15 Blender EEVEE preview PNGs | 5,322,827 | own renders |
| `tools/` | `glb_info.py`, `sf_hunt.py`, `sf_detail.py`, `verify_models.py`, `verify_one.py`, `pack_runtime.py`, UID lists | 31,646 | own work |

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
| `london-tower-bridge.glb` | "London Tower Bridge and Castle" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 (full scene) | — | — | — | 461 × 470 × 76 | 4,941,404 |

Notes: the Vinish pieces are own-design "in the style of London" at real metre scale with no names, numerals, signs or logos. Each piece includes `Sidewalk` / `Base_Earth` ground slabs; strip them before placement. The low triangle counts (411–537 on the two rows, 844 on the bus, 596 on the cab) make them backdrop / LOD1 grade, not close-up hero frontage.

## Licences and credits

- **Poly Haven (CC0 1.0, no credit required):** https://polyhaven.com/license — assets: https://polyhaven.com/a/rollershutter_window_01, https://polyhaven.com/a/asphalt_03, https://polyhaven.com/a/brick_pavement_04, https://polyhaven.com/a/cobblestone_street_night .
- **3DMR files (ON HOLD, licence not established):** `models/elizabeth_tower_3dmr117_r4.glb` and `models/tower_bridge_3dmr122_r4.glb`. An earlier draft of this README listed them as CC0 1.0. That claim is withdrawn. The files embed only `SolidCraft 0.53.0 + textures ambientCG (CC0)`, which covers the textures, not the model. No licence statement was found in the files or in this folder. Do not import, place or ship them. Measured for reference only: Elizabeth Tower 16.58 × 16.58 × 96.5 m; Tower Bridge 141 × 303.3 × 69 m.
- **Vinish.dev (CC BY 4.0, credit required):** 14 GLBs in `models/vinish_london/` (12 pieces + 2 full scenes). Each file carries its credit line in `asset.copyright` / `extras.license`: `"<Title>" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0`. Use the exact title from the table above. Licence text: https://creativecommons.org/licenses/by/4.0/ . If a model is changed (resized, recoloured, recut), add `modified` after the credit line. Source pages were given by the staging lane; re-check each piece page before runtime use.
- **Excluded file:** `models/rollershutter_window_01/textures/rollershutter_window_01_graffiti_diff_1k.jpg` contains readable tags and foreign-language words on the shutter. It is not packed into the runtime atlases and must not ship.
- Licence rows were added to `docs/knowledge/assets/licences.md` on 2026-12-22 (section "London kits v004 and v005, and v006 staging"): 4 Poly Haven CC0 items, 14 Vinish CC BY 4.0 models, and the 2 `3dmr` files recorded as ON HOLD. Confirm the Vinish source pages again before any file enters the game pack.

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

Rules and caveats: keep the STRADA wet-road shader and London LUT sky (the HDRI is reference only, not in runtime). One PNG holds sRGB albedo and linear normal/ORM tiles, so load with linear decoding and decode only the albedo rect in-shader, or split on import. Tiles are flush (no gutter); clamp or limit mips inside a tile rect. PNG is the shipped form.

## Verification

- Headless Blender 5.3.1 (EEVEE): all 15 GLB/GLTF files imported with no error, triangle counts and sizes measured, previews rendered to `previews/`. Previews of the landmarks, palace, bridges, warehouse row, stone row, bus and phone box were viewed and read correctly.
- `tools/glb_info.py` parsed every GLB directly (triangles, accessors, embedded image sizes, `asset.copyright` / `extras.license`).
- Atlas PNGs viewed as 640 px previews: tiles and compressed channels are in the expected quadrants.
- Sketchfab hunt: public API only; 34 queries, 428 downloadable CC0/CC BY results kept in the research JSON, 57 candidate details fetched; every Sketchfab download endpoint returned 401 without auth, so no Sketchfab file was downloaded. See the shortlist doc for the login-needed list.
- Not tested: Three.js load, shader sampling, game placement, atlas bake into LDN1 (importer does not exist yet), and visual review in the game.

## Use boundary

Staged source material only. Do not replace the STRADA wet-road shader, add the HDRI as a runtime sky, place the assets in the map, or carry any model graffiti/text into a shipped facade. Keep the Art Bible muted wet London palette and one warm/red accent rule. Assets go only at Story Bible / London track locations when placement work is authorised.
