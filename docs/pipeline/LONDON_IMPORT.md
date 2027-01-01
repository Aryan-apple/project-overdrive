# London kit importer and LDN1 packet (Chat 7 exporter)

Design: `OVERDRIVE_LONDON_RENDERING.md` section 6.2. Slice assets: `assets/london/slice/` (v001–v003).
Date: 2026-12-21. Private working branch `overdrive` (the grey-box London loop).
The public snapshot is tag `v0.2.0` (commit `6e2899e`). No push.
Lighting, shaders, HUD, driving and the London map pack code are unchanged.

## 1. What was built

| File | Role |
| --- | --- |
| `game/tools/strada/import-london-kit.mjs` | The importer. Node only, no new npm dependencies (`fs`, `path`, `zlib`, `crypto`, `node:url`, `node:child_process`, and the game's own `src/maps/london.js` + `src/london-pack.js`). Reads the slice GLBs, writes the atlases, the three LDN1 packets and the manifest, runs the section 6.2 asserts, prints the pass/fail table and the chunk budget table, then copies the pack to `game/public/london/v001/`. |
| `game/src/london-pack.js` | Runtime side: LDN1 decoder, `loadLondonPack(base)`, `setActivePack`, `packChunk(i)`, `packSkyline()`, `packBlocks(i)`. |
| `game/src/city.js` | The one swap point. `chunkBlocks(i)` returns manifest block records when the pack holds them; `CityWorld.buildChunk` builds the chunk from the LDN1 chunk packet (same four families, same `hard` material clones) when `packChunk(i)` exists, else the grey-box generator; the skyline mesh comes from the skyline packet when the pack is active. |
| `game/src/main.js` | One added line before `new Renderer(...)`: `if (CITY) await loadLondonPack('london/v001/')` in a try/catch (grey-box fallback with a console warning when the pack is missing). |
| `game/tests/london-pack.test.js` | Decoder, manifest asserts, placement facts, and the city.js swap point (real geometry attributes, tower bounds, pass rules). |
| Packet | Written to `assets/london/import/v001/` and copied to `game/public/london/v001/` (same files). No existing asset folder was overwritten. |

Run: `node tools/strada/import-london-kit.mjs` (or `--no-publish` to skip the copy to `public/`; `--slice=<dir>` and `--out=<dir>` override the paths).
The importer is deterministic: same inputs, same bytes.

## 2. Packet layout (`public/london/v001/`)

```
manifest.json            pack id, date, commit, licence, material table, emissive table,
                         textures, atlases, lit-pane data map, assets, skyline, lamp pools,
                         fixtures, placements, 42-chunk table, budgets, asserts, gaps
london-kit.bin           909,620 B  16 kit assets + the 3.2 m Parliament bay (LDN1)
london-chunks.bin        25,851,664 B  chunks 0-14, LOD0/LOD1/LOD2, merged per family (LDN1)
london-skyline.bin       23,720 B  one merged skyline mesh, 436 tris (LDN1)
textures/                12 PNG pages, 6.2 MB on disk (58.3 MB decoded)
```

### 2.1 LDN1 geometry packet

Little endian. Header 48 B: `'LDN1'`, `u16 version = 1`, `u16 headerBytes = 48`, `u32 meshCount`, `u32 chunkCount`, `u32 stringCount`, `u32 dirOffset`, `u32 stringOffset`, `u32 dataOffset`, `u32 totalBytes`, `u32 flags`, 2 reserved.
Directory: `meshCount` x 104 B: `u32 nameOff`, `u16 nameLen`, `u16 owner` (chunk index in the chunk packet, asset index in the kit packet), `u8 family`, `u8 lod`, `u8 flags` (bit 0 emissive / no shadow, bit 1 hero), `u8 toneId`, `u32 indexCount`, `u32 vertexCount`, `u32 indexOff`, `u32 posOff`, `u32 nrmOff`, `u32 uvOff`, `u32 toneOff`, `u32 infoOff`, `f32 min[3]`, `f32 max[3]`, `f32 center[3]`, `f32 radius`, `f32 posScale`.
Strings: `[u16 len][utf8 bytes]`. Data per mesh: index `u32[]`; position `i16[3]` (`min + q * posScale`, 1 mm or better on a chunk); normal `i8[3]` (x127); uv `u16[2]` (/65535); tone `u8[3]` (sRGB); info `u8[4]` (family, toneId, flags, lod).
Family ids: 0 masonry, 1 trim, 2 glass, 3 glow. These are the four families `city.js` already draws; the 16 v001 terrace materials and the 7 v002 prop materials do not reach the game as materials.

- **Kit packet:** every asset, every LOD, split by family, in local glTF space (+Y up, metres, front +Z), with the **source UVs** for the textured facade pass.
- **Chunk packet:** chunks 0–14. Geometry is baked in map world space from the placement plan. Vertices carry **hard-shader UV** (`u = specular weight` from the material table, `v = 0`), so the existing `hard` material clones draw the real assets with no shader change. Normals are world space. LOD2 is always one `masonry` mesh (source LOD2 when it exists, else the LOD1 silhouette with the mesh average tone colour).
- **Skyline packet:** one `masonry` mesh, 436 tris, world-fixed, placed at the map pack's City and Docklands skyline slots (table in manifest `skyline.placements`).

### 2.2 Textures and atlases (max 2,048 px)

| Page | Size | Content |
| --- | --- | --- |
| `masonry_atlas_2048.png` | 2048 x 1024 | The 7 v001 tone tiles, box-downsampled 1024 to 512, 4 x 2 cells. Cell i = tone i. 2.0 m world tile. `regions` in the manifest. Cell 7 is a spare copy of tone 0. |
| `data_atlas_2048.png` | 2048 x 1024 | Linear data map, same grid as masonry: R pane mask, G lit-pane mask (fixed ~30 % of a 4 x 4 pane grid per cell, deterministic), B dirt/roughness, A flat id (0). Manifest `litPaneDataMap`. |
| `trim_atlas_1024.png` | 1024 x 1024 | Trim/props kit atlas, 8 x 8 cells of 128 px, flat colours of every trim/glass/glow/kit material. Alpha = emissive id + 1 (0 = not emissive). Manifest material table has `trimCell` and `trimUV`. |
| `half_light_color_2048.png`, `_normal_1024.png`, `_rough_1024.png` | 2048 / 1024 / 1024 | Hero front maps copied from v001. |
| `clock_face_512.png`, `skyline_atlas_1024.png`, `city_pave_1024.png` | 512 / 1024 / 1024 | From v003. |
| `signs_1024.png`, `bus_flag_512.png`, `phone_strip_512.png` | 1024 / 512 / 512 x 128 | From v002. |

### 2.3 Emissive table (read from `KHR_materials_emissive_strength`, linear to sRGB)

| Id | Materials | Colour (sRGB) | Strength | Shadow |
| --- | --- | --- | ---: | --- |
| `windowWarm` | `M_GlassLit` | 255,215,171 | 2.2 | none |
| `halfLightSign` | `M_glow_FFE6B8_1.6` | 255,244,221 | 1.6 | none |
| `halfLightLamp` | `M_glow_FFC078_3.2` | 255,225,182 | 3.2 | none |
| `lampGlass` | `M_Kit_Lampglass` | 255,197,121 | 3.0 | none |
| `signalRed` | `M_Kit_SigRed` | 255,44,40 | 4.0 | none |

The colours above are what the GLBs store. The design table in section 6.2 lists the intended sRGB values (255,214,170 / 255,230,184 / 255,192,120 / 255,196,120 / 255,48,44); the difference is the linear-to-sRGB round trip in Blender. The clock dial and the skyline windows have no emission in the GLBs (lit in the texture only). Every emissive material is flagged `noShadow`.

### 2.4 Instance records, lamp pools and fixtures

- `chunkTable[0..41]`: `tris {lod0,lod1,lod2}`, `draws`, `families`, `records`, `blocks`, `props`, `lamps`, `paint` count. Chunks 0–14 are `real: true`; chunks 15–41 keep the grey-box.
- Placement list (`placements`): `kind` (`half_light`, `terrace`, `parliament`, `parliament_bay`, `tower`), `asset`, `d0`, `d1`, `side`, `front` (|l| of the front wall), `lateral`, `depth`, `heading`, `scale 1`, `chunk`. Front line at l = ±9.0 m (`front` 9.0, 9.5 or 10.1 m for the terraces; Parliament set back at l = -22 m; tower front at l = +8.5 m).
- Props: lamps (52: 6 Victorian outside the bar, 46 modern), 6 traffic signals at the 3 kerb drops, 23 bollards, 11 litter bins, 6 post boxes, 3 phone kiosks, 4 bus stops, 13 UK signs, 73 road paint strips (15 m, every 15 m to d 1,095 m).
- `lampPools.lamps[]`: `chunk`, `set` (`lamp_victorian` / `lamp_modern`), `kind`, `d`, `side`, `l`, `pos` (ground, world), `lampPoint [0, 4.78, 0]` (from the GLB empty node `LampPoint`), `worldPoint` (pool origin, world), `poolColour` (sodium 255,196,120 radius 14 m; LED 235,240,255 radius 12 m), `radius`.
- `fixtures[]`: the Half Light hero fixtures, world positions: wall lamp L and R (255,192,120, 3.2, radius 6 m, kind `warm wall`), main sign glow and hanging sign glow (255,230,184, 1.6, radius 4 m, kind `shop`). Positions include the road altitude (y about 23–24 m at d 0), as all placement geometry does.

### 2.5 Slice placement plan

- **Half Light front:** left side, d 0.00–6.22 m, front l = -9.0 m, chunk 0 (finish line).
- **Terraces:** 24.4 m parades both sides from d 0 to 1,100 m, skipping the map pack `gaps` (garage mews 244–262 left, side-street mouth 404–416 right, impound gate 470–492 right, park strip 640–770 left, Parliament Square 985–1,100 left), the Half Light span and the Parliament range. Tone per district from `districts` rules. Remaining space under 24.4 m at a gap edge is left open.
- **Parliament riverside:** left side, d 1,000–1,055.4 m, front l = -22 m, depth 19.6 m, plus 4 bay modules (3.2 m each) to d 1,068.2 m. Chunk 12/13.
- **Elizabeth Tower:** right side, d 1140 m, centre l = 16 m (front l = +8.5 m), chunk 14. LOD0 770 / LOD1 158 / LOD2 84 tris.
- **Skyline:** 9 towers at the City slots (d 1720–2000) and Docklands slots (d 2440, 2500) from `src/maps/london.js` `skyline`.

## 3. How the game swaps to the real assets

1. `?map=london` sets `CITY = true` (`src/maps/index.js`). `Strada.prepare()` in `src/main.js` now calls `await loadLondonPack('london/v001/')` before `new Renderer(...)`. The loader fetches `manifest.json`, `london-kit.bin`, `london-chunks.bin`, `london-skyline.bin`, decodes them with `decodeLDN1` and sets the active pack. On any error it logs a warning and the grey-box city is used (no failure).
2. `CityWorld.buildChunk(i)` (`src/city.js`) calls `packChunk(i)`. When a real chunk exists it builds one `THREE.Mesh` per family per LOD from the packet arrays (`position` float32, `normal` int8 normalised, `uv` float32, `tone` uint8 normalised, index uint16/uint32), with the same `this.mats[family]` clones of the `hard` material. Bounds come from the LOD0 geometry, so the existing pass rules (`visible`: main 120/350 m bands, mirror LOD1 267 m, probe LOD2, shadow LOD0 masonry/trim) apply unchanged. Chunk 14 holds only the tower, so bounds come from the tower.
3. `chunkBlocks(i)` returns `packBlocks(i)` (the manifest block records) when the pack has them, else the placeholder generator. Chunks 15–41 have no records and stay grey-box.
4. Skyline: `packSkyline()` replaces the placeholder `skylineMesh` with the 436-tri real skyline mesh on layer 1 (main and probe only; never mirror or shadow), same material.
5. Not loaded at runtime: the kit packet (used offline; the chunk packets already hold the placed geometry) and the atlases. The atlases, material table and data map are packed for the textured facade pass (next renderer task).

Checked in the running game: `?map=london` on the dev server loads the pack, chunk 0 draws the real Half Light street (terraces, lamps, bollards, phone box, paint) and the d 1060 view shows the real Parliament range and the tower. `tests/london-pack.test.js` checks the swap in Node (`npm test`: 487 pass, 0 fail). No shader, HUD, driving or map-pack code was changed; `src/main.js` has the one added loader line and `src/city.js` has the pack branch.

## 4. Assert results (importer output, 2026-12-21)

```
PASS  material table: every GLB material is in the pack material table  all known
PASS  group tri budget: v001 <= 80000 tris  6614 tris
PASS  group tri budget: v002 <= 80000 tris  4797 tris
PASS  group tri budget: v003 <= 80000 tris  4588 tris
PASS  per-chunk LOD0 tri budget <= 80000 tris (real chunks 0-14)  worst chunk 0: 44381 tris
PASS  draws per pass: LOD0 <= 4 families (hard 6), LOD1 <= 4, LOD2 = 1 masonry  worst LOD0 4 families, 0 chunks over
PASS  chunk instance record cap <= 5,000  worst chunk 0: 27 records
PASS  atlas size <= 2,048 px  largest 2048 px; 12 pages
PASS  no LOD missing (every required LOD present per asset)  16 assets checked
PASS  chunk LOD2 present for every real chunk  15/15 chunks
PASS  licence id present on every asset  17 assets = PROJECT-OVERDRIVE-ORIGINAL
PASS  decoded texture total <= 64 MB  58.3 MB
ALL 12 ASSERTS PASS
```

Chunk budget table (tris LOD0 / LOD1 / LOD2, draws per family, records):

| Chunk | d range | LOD0 | LOD1 | LOD2 | Draws L0/L1/L2 | Records |
| ---: | --- | ---: | ---: | ---: | --- | ---: |
| 0 | 0–80 | 44,381 | 3,951 | 4,626 | 4/4/1 | 27 |
| 1 | 80–160 | 38,838 | 3,812 | 2,744 | 4/4/1 | 24 |
| 2 | 160–240 | 27,123 | 2,583 | 1,960 | 4/4/1 | 15 |
| 3 | 240–320 | 38,579 | 3,703 | 2,744 | 4/4/1 | 22 |
| 4 | 320–400 | 29,156 | 2,812 | 1,960 | 4/4/1 | 20 |
| 5 | 400–480 | 26,857 | 2,887 | 1,960 | 4/4/1 | 17 |
| 6 | 480–560 | 36,451 | 3,623 | 2,744 | 4/4/1 | 19 |
| 7 | 560–640 | 31,696 | 3,140 | 2,352 | 4/4/1 | 18 |
| 8 | 640–720 | 19,927 | 2,071 | 1,176 | 4/4/1 | 18 |
| 9 | 720–800 | 26,673 | 2,719 | 1,960 | 4/4/1 | 16 |
| 10 | 800–880 | 31,318 | 3,112 | 2,352 | 4/4/1 | 17 |
| 11 | 880–960 | 37,845 | 3,403 | 2,744 | 4/4/1 | 19 |
| 12 | 960–1040 | 25,517 | 1,971 | 4,696 | 4/4/1 | 16 |
| 13 | 1040–1120 | 9,018 | 1,022 | 1,320 | 4/4/1 | 14 |
| 14 | 1120–1200 | 770 | 158 | 84 | 3/2/1 | 1 |

LOD bands (unchanged): LOD0 < 120 m, LOD1 120–350 m, LOD2 350–900 m, skyline > 900 m.
Chunks 15–41: no real packet yet, grey-box generator.

Bugs found and fixed while building the importer: GLB accessor wrote a constant instead of the read value (all kit vertices at 1,1,1); LDN1 string offsets were 2 bytes early; int16 position scale used 65534 while int16 tops out at 32767; chunk assembly lost LOD0. All four now covered by `tests/london-pack.test.js`.

## 5. Licence rows (add to `docs/knowledge/assets/licences.md`)

| Date | Asset | Source | Licence | Files / IDs | Note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-21 | London slice v001 Half Light front and terrace block | Original work (`assets/london/slice/src/`) | Original PROJECT OVERDRIVE work, no duty | `half_light_front`, `terrace_block` (kit + chunk packet) | — |
| 2026-12-21 | London slice v002 street kit (lamp, furniture, pavement, paint, signs) | Original work (`assets/london/slice/src/`) | Original PROJECT OVERDRIVE work, no duty | 10 kit assets | — |
| 2026-12-21 | London slice v003 landmarks, skyline, city ground | Original work (`assets/london/slice/src/`) | Original PROJECT OVERDRIVE work, no duty | 5 kit assets (+ bay module) | — |
| 2026-12-21 | London pack v001 atlases and LDN1 packets | Built by `tools/strada/import-london-kit.mjs` from the slice above | Original PROJECT OVERDRIVE work, no duty | `public/london/v001/` | masonry/data/trim atlases derived from own tiles; no external source |

The rows are appended to `docs/knowledge/assets/licences.md` in the same change.

## 6. Known gaps

1. **Lamp fixtures without a mesh light.** Lamp glass is an emissive material only; no real light. The pools are data (`lampPools`, `fixtures`, `LampPoint` at 0, 4.78, 0). The 8-pool uniform array, the 4 shadow casters and the emissive bloom are renderer work (rendering doc section 7 risk 3) and are not done.
2. **Facade detail is still flat tone colour.** The chunk packets draw through the existing `hard` shader with `tone`; the masonry, data and trim atlases are packed and mapped in the manifest but no shader samples them yet. Windows are tone quads, not the data-map lit mask. The data atlas lit pattern is a placeholder grid, not the v001 house pattern.
3. **No explicit LOD2 for the terrace and Parliament.** Chunk LOD2 merges the LOD1 silhouette with average tone colours.
4. **Kit packet not loaded at runtime.** Chunk packets hold the placed geometry; the kit packet is the reusable source for later chunk rebuilds and the textured pass.
5. **Pavement kit and city ground tiles are in the kit packet but not placed.** The London road profile already draws kerbs and pavement; tiles wait for the ribbon pass.
6. **No props for parked cars, street trees, railings, benches.** No slice model exists; the prop sets stop at lamps, signals, bollards, bins, post boxes, kiosks, bus flags, signs and paint.
7. **Half Light has no LOD chain and no interior.** 1,882 tris at LOD0 only.
8. **Skyline overlap in the slice is untested visually.** The 9 towers sit at the map's City and Docklands slots (d 1,720–2,500); from the slice (d 0–1,100) they are behind the fog or out of the LOD2 band. In rain the fog hides them (rendering doc section 7 risk 1).
9. **Chunk packet size.** 25.9 MB on disk (int16 positions, uint16 UVs). A packed/compressed form (or per-chunk files loaded like road packets) is a later step if the initial load time matters.
10. **Parliament end tower and bay order.** The bay module repeats without the LOD1 version (LOD0 only, 232 tris); at LOD1 the bays fall back to LOD0.
