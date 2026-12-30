# London building kit v007

Date: 2026-12-22. Original PROJECT OVERDRIVE work. Licence: original work; no external duty.
Built and verified in Blender 5.3.1 headless. No game runtime code was edited by this build.
Facade update 2026-12-22: the 11 variants now use the v008 facade texture set
(`assets/london/v008`, albedo + normal + roughness, 1,024 px seamless) on the masonry and
unlit glass faces; trim, roof, iron and lit panes stay flat v001 materials.

This kit fills the five building families that chunks 15-41 were missing:
stucco bay, 4-6 storey brick or stone block, City office, Canary Wharf tower base,
Docklands warehouse / rail shed / yard shed. 11 variants, each exported as LOD0 and
LOD1: 22 GLB 2.0 files. In the game: `game/src/london-buildings.js` loads
`building-kit.json` and `placements.json` from `game/src/main.js` when the
London map is active.

## Conventions

- Units are metres. Blender source is Z-up with front at -Y; the GLB exporter writes
  glTF 2.0 binary with +Y up (front +Z in glTF).
- Anchor: the front wall plane is at y = 0 and the body extends back toward +Y.
  Width is centred on x = 0. Ground is z = 0. Cornices, sills, canopies and steps
  stand proud of the wall plane toward -Y as real ornament (up to 1.8 m for the
  Canary Wharf canopy, 1.35 m for the glass office canopy).
- Facade materials are the v008 set (`assets/london/v008`), 1,024 px seamless pages
  with basecolor, normal (OpenGL +Y) and roughness, applied in Blender with UV scale
  1 / tileMetres (2.0 m world tile; 2.9 m = 2 x 2 curtain wall panels for the glass grid):
  - masonry: `M_V008_Tone_BrickDark` (was `M_Tone_DarkBrick`), `M_V008_Tone_BrickStock`
    (was `M_Tone_StockBrick`), `M_V008_Tone_Portland` (was `M_Tone_Portland`),
    `M_V008_Tone_Stucco` (was `M_Tone_Render`), `M_V008_Tone_WarehousePainted` (rail shed
    and yard shed `M_Tone_Slate` walls only)
  - glass: `M_V008_Tone_GlassGrid` (was `M_GlassUnlit`); runtime albedo/normal/roughness
    come from the v008 pages in `game/public/london/v008/` (see `HANDOFF.md` there)
  - unchanged v001 flat materials: `M_Tone_Stone`, `M_Tone_Concrete`, `M_Tone_Slate`
    (warehouse vents, office and Canary bodies), `M_TrimPortland`, `M_TrimCream`,
    `M_WoodCharcoal`, `M_RoofSlate`, `M_DoorOxblood`, `M_Terracotta`, `M_Iron`,
    `M_Kit_Iron`, `M_Kit_Ironblk`, `M_Kit_Steel`, `M_Kit_Cream`, `M_Kit_Dark`,
    `M_Kit_WhiteBoard`, `M_V3_Glass`, `M_Kit_Glass`
  - glow: `M_GlassLit` (emissive strength 2.2, trim cell 8 = lit window pane)
  All 28 material names are in the LDN1 importer table (`game/tools/strada/import-london-kit.mjs`);
  the 6 v008 rows were appended last so existing trim atlas cell ids do not move.
- Runtime GLBs are geometry-only (2026-12-22 strip pass, `build_v007.py` lite mode):
  no images, textures, samplers or texture references. v008 facade materials keep the
  flat `baseColorFactor` and scalar `roughnessFactor` = `roughnessMean` from the v008
  manifest. The full albedo + normal + roughness node graphs live in
  `london_building_kit_v007.blend` (`FULL=True` in `build_v007.py`). Total exports:
  22 GLB, **3,097,732 B**, 0 embedded images (tri counts unchanged: 37,218 LOD0 /
  4,382 LOD1).
- Runtime facade textures are the three v008 pages in `game/public/london/v008/`
  (4,767,312 B on disk, 33.55 MB decoded with mips, 2048 x 1024 each: albedo sRGB,
  normal linear, roughness linear). The pack v001 atlases `masonry_atlas`,
  `data_atlas` and `trim_atlas` still draw trim, iron, roofs, glow and the fallback
  paths. Sampling change for `london-buildings.js` / `london-surface.js`:
  `game/public/london/v008/HANDOFF.md`.
- UVs are in metres: u = distance along the facade, v = height above ground. The
  facade shader bay (1.45 m) and storey (3.0 m) rhythm then lines up with the
  modelled windows. Each residential window pane is snapped inside one shader bay
  cell so it reads as one warm room. Office and lobby panes use continuous UV so
  the shader cuts a wide pane into 1.45 m window units with mixed lit state.
- Window glass sits on the shader's 3.0 m storey grid: ground windows at 0.95-2.70 m,
  upper windows at 3.95-5.70 m, then every 3.0 m. LOD1 uses one metre-UV glass ribbon
  per storey; the shader turns each ribbon into bays with varied lit rooms.
- No invented landmarks, no real brand, logo, font, operator name or slogan.

## Assets and measured triangles

| File stem | Family | Size (m, W x D x H) | LOD0 tris | LOD1 tris | Materials (families) |
| --- | --- | --- | ---: | ---: | --- |
| `stucco_bay_cream_v007` | Stucco bay | 12.92 x 7.84 x 13.08 | 2,808 | 260 | Render, Portland, Stone, TrimCream, WoodCharcoal, DoorOxblood, RoofSlate, Terracotta, Iron, GlassLit/Unlit |
| `stucco_bay_stone_v007` | Stucco bay | 12.92 x 7.84 x 13.08 | 2,808 | 260 | Portland, Stone, Concrete, TrimCream, WoodCharcoal, DoorOxblood, RoofSlate, Terracotta, Iron, GlassLit/Unlit |
| `mansion_block_brick_5s_v007` | Mansion block | 25.40 x 12.58 x 17.12 | 6,386 | 742 | StockBrick, Portland, TrimPortland, WoodCharcoal, RoofSlate, Terracotta, Iron, GlassLit/Unlit |
| `mansion_block_stone_6s_v007` | Mansion block | 25.72 x 12.58 x 20.12 | 7,192 | 768 | Portland, Stone, TrimCream, WoodCharcoal, RoofSlate, Terracotta, Iron, GlassLit/Unlit |
| `city_office_stone_6s_v007` | City office | 18.27 x 12.99 x 23.00 | 3,896 | 416 | Portland, Stone, TrimPortland, WoodCharcoal, RoofSlate, Steel, Iron |
| `city_office_glass_8s_v007` | City office | 22.88 x 15.35 x 29.40 | 3,396 | 384 | Slate, Ironblk, Steel, Dark, GlassLit/Unlit, Iron |
| `canary_wharf_base_glass_v007` | Canary Wharf base | 23.08 x 15.80 x 13.80 | 3,336 | 392 | Slate, Steel, Ironblk, Dark, Cream, WoodCharcoal, GlassLit/Unlit |
| `canary_wharf_base_lobby_v007` | Canary Wharf base | 23.08 x 15.80 x 13.80 | 3,460 | 416 | Portland, Stone, TrimCream, Slate, Steel, Ironblk, Dark, WoodCharcoal, Iron, GlassLit/Unlit |
| `docklands_warehouse_brick_v007` | Docklands | 25.1 x 11.1 x 12.1 | 1,676 | 218 | DarkBrick, StockBrick, Stone, Concrete, RoofSlate, WoodCharcoal, Steel, Iron, GlassUnlit |
| `docklands_rail_shed_v007` | Docklands | 25.04 x 8.72 x 8.35 | 1,220 | 334 | Slate, StockBrick, Concrete, RoofSlate, Steel, Ironblk, WoodCharcoal, Iron, GlassUnlit |
| `docklands_yard_shed_v007` | Docklands | 14.58 x 8.04 x 6.80 | 1,040 | 192 | Slate, StockBrick, Concrete, RoofSlate, Steel, Iron, WoodCharcoal, Cream, GlassUnlit |
| **Total (11 variants, 22 GLBs)** | | | **37,218** | **4,382** | |

All sizes are bounds from `verify.json` (Blender axes: X width, Y depth, Z height).
Some are wider than the nominal wall width because cornices, fins and stone corner
pilasters project, and depth includes front ornament and rear overhangs.

### Budget check against `OVERDRIVE_LONDON_ART_ASSETS.md` section 3.1

| Family | Art doc target LOD0 / LOD1 (estimate) | Measured LOD0 | Measured LOD1 | Result |
| --- | --- | ---: | ---: | --- |
| Stucco bay (12 m) | 2,000-4,500 / ~300 | 2,808 | 260 | In range |
| Mansion block, 4-6 storeys | 6,000-12,000 / 600-900 | 6,386 / 7,192 | 742 / 768 | In range |
| City office block | 2,500-5,000 / 400-700 | 3,896 / 3,396 | 416 / 384 | LOD0 in range; LOD1 just under (11 %) |
| Canary Wharf base | 3,000-6,000 / ~500 | 3,336 / 3,460 | 392 / 416 | LOD0 in range; LOD1 slightly under (12 %) |
| Docklands warehouse / shed | 1,000-3,000 / ~250 | 1,676 / 1,220 / 1,040 | 218 / 334 / 192 | LOD0 in range; rail shed LOD1 is 27 % (flat walls need little cut) |

Chunk context: one 24.4 m parade of the new mansion block (7 bays) is 6,386 LOD0 tris
against the 80,000 per-chunk LOD0 cap. A full chunk is 3-4 blocks per side, so a
chunk of this kit stays around 25-35k LOD0 tris plus props and shops (estimate).
All four LDN1 families are used, so draws stay at the existing 4 family draws per
pass (hard 6).

## Placement notes

- Widths are multiples of 3.486 m (the v001 terrace bay width used by
  `planChunk` in `src/london-shops.js`) except the 12 m stucco bay:
  mansion 7 bays (24.4 m), City offices 5 and 6 bays, Canary base 6 bays,
  warehouse and rail shed 7 bays, yard shed 4 bays.
- Mansion blocks have a ground floor of 3.4 m with open shop bays (stone piers,
  stall riser, head beam, mullions), a backing panel and a fascia band from 2.90
  to 3.46 m. The v005 shop kit lands in these bays unchanged: interior cards,
  fascia signs at 2.86 m, awnings at 2.34 m, spill on the pavement.
- Stucco bays are residential: door with fanlight and portico, bay window column,
  no shop bays. Use them on Westminster and park-edge chunks, not as shop parades.
- City offices and Canary Wharf bases use dark glass bands with lit floors and
  warm lobbies. No shop cards. Office glass is `M_GlassLit` on even floors and
  `M_GlassUnlit` on odd floors (stone office), or `M_GlassUnlit` rows with a lit
  lobby row (glass office, Canary base).
- Docklands warehouse and sheds use dark glass only. No shop glow on dock walls.
- Story keep-outs from the map pack still apply: impound gate, yards, dock basin,
  tunnel and forecourt gaps stay open.
- Suggested chunk usage (chunks 15-41, from the district table in
  `OVERDRIVE_LONDON_ART_ASSETS.md` section 2):
  - 15-20 South Bank: stucco bays and mansion blocks on the landward side, low
    wharf and rail shed behind; river edge stays clear.
  - 21-27 Tower Bridge and City: City office stone and glass blocks, mansion stone,
    the City tunnel keeps its gap.
  - 28-34 Docklands and Canary Wharf: warehouses and sheds at the film set, rail
    yard and dock; Canary Wharf bases at 2,630-2,830 m.
  - 35-41 Camden return: mansion brick, stucco bays, rail shed or yard shed near
    the viaduct; Adrian's yard gap stays open.
- LOD bands: LOD0 under 120 m, LOD1 120-350 m. LOD2 stays a derived silhouette in
  the importer (existing behaviour).

## Files

- `london_building_kit_v007.blend` - source scene: one LOD0 of every variant laid
  out in three rows (preview camera and lights are added only at render time).
- `exports/` - 22 GLB 2.0 files (LOD0 and `_lod1` per variant).
- `src/build_v007.py` - deterministic build script (no random numbers).
- `src/verify_glb.py` - round-trip check: GLB 2.0 header, mesh, triangles, bounds,
  material names against the importer table, LOD0/LOD1 bounds match <= 0.15 m.
- `src/render_contact.py` - Cycles dusk contact sheet, preview-only ground/lights.
- `review/v007_cycles_dusk_contact.png` - first contact sheet, flat v001 materials.
- `review/v007_cycles_dusk_contact_v008_facade.png` - current contact sheet with the
  v008 facade pages (Cycles, 14 samples, 1600 x 1060, AgX Medium High Contrast).
- `stats.json`, `verify.json`, `verify_summary.json`, `build.log`, `verify.log`,
  `review/render.log`.

## Verification result (2026-12-22)

- `verify_glb.py` exit 0 (geometry-only strip rebuild, 2026-12-22): 22 GLBs,
  11 variants, 37,218 LOD0 tris, 4,382 LOD1 tris (triangle counts unchanged).
- All materials in the importer table: yes. Embedded images 0, textures 0, samplers 0,
  material texture refs 0. 45 v008 material uses, each with `baseColorFactor` and
  scalar `roughnessFactor` equal to the v008 manifest `roughnessMean`.
- All LOD0/LOD1 bounds pairs within 0.15 m: yes (max 0.12 m).
- v008 runtime pages: packed in `game/public/london/v008/` (3 pages + manifest +
  README + handoff), GPU-decoded and kit look test pass in a scratch worktree with the
  handoff change (`assets/london/v008/review/`).
- Not done: LDN1 pack rebuild, in-app wiring (chat 13 handoff), London perf probe.
  (2026-12-22: shared checkout busy with chat 13 edits, only the v007 + nightlife
  tests were run.)

## Blender skills used

Loaded and followed: `blender-modeling` (box, prism, cylinder and panel builders;
custom low-poly bay prism and gable faces; no booleans), `blender-materials`
(Principled BSDF only, metallic 0 or 1, emission on `M_GlassLit` at 2.2, sRGB to
linear colour conversion), `blender-lighting` (two AREA lights, warm dusk key plus
cool fill, and a third warm back light for the contact render; dark world),
`blender-export` (GLB 2.0, +Y up, applied modifiers/transforms, pre-export mesh
checks), `blender-web-pipeline` (deterministic bpy build script, low-poly budget,
one-material-atlas references, LOD pairs, no Draco because the STRADA importer
reads plain GLB). Blender 5.3.1 was driven headless; no Blender MCP server was used.

## Runtime copy, importer entries and placement data (2026-12-22)

- `game/public/london/v007/` holds the runtime copy: `exports/` (22 geometry-only
  GLBs, 3,097,732 bytes after the texture strip pass), `building-kit.json`
  (2,519,463 bytes flat geometry grouped per piece / LOD / family with atlas cell ids,
  v008 `page` refs and the `facadeSet` tile table; `glbBytes` 3,097,732), `placements.json`
  (unchanged) and `README.md`. Built by `game/tools/strada/import-london-v007.mjs`
  (no new art). The runtime pages for v008 live beside it in `game/public/london/v008/`
  and are loaded by the handoff change in `london-buildings.js` / `london-surface.js`.
- `game/tools/strada/import-london-kit.mjs` `ASSETS` has 11 new `group:'v007'`
  entries (kind `building`, LOD 0 and 1, `derivedLod2`, files
  `../v007/exports/<stem>.glb`). The importer was not run (shared checkout busy).
- `placements.json` (- also `assets/london/v007/placements.json`) is built by
  `game/tools/strada/plan-london-v007.mjs` from `src/maps/london.js` gaps. It
  holds 159 blocks on chunks 15-41 in the art doc districts: South Bank 32
  (stucco bays and mansion blocks, river side open to d 1,480), City 33
  (stone and glass offices, mansion stone fringe; City tunnel 2,040-2,150
  kept clear), Docklands film set and rail yard 21 + 26 (warehouse, rail
  shed, yard shed; dock basin gap 2,520-2,610 kept clear), Canary Wharf 10
  (lobby and glass bases), Camden return 37 (brick and stone mansion blocks,
  stucco bays; yard gaps kept clear). Chunks 26 (tunnel mouth, 10 m left) and
  41 (loop seam, 20 m forecourt) are left open on purpose.
- `game/src/london-buildings.js` (new, no `city.js` edit):
  `loadLondonBuildings(base)`, `activeBuildings()`, `buildKitChunk(i)`,
  `applyKitCity(city)`. It swaps grey-box meshes of chunks 15-41 for kit
  meshes in the same 4 LDN1 families per LOD plus one LOD2 masonry mesh, with
  the same vertex attributes the London surface shader reads (`tone`,
  `atlasCell`, `dataCell`, `facadeUV`). Test: `game/tests/london-buildings.test.js`
  (4 pass). Wiring lines for chat 13 are in the module header.

## Paper budget (chunks 15-41, against `OVERDRIVE_PERF_STRATEGY.md` section 5)

Measured from the placement data and kit triangles; not a probe run.

| Item | Result | Budget | Verdict |
| --- | ---: | ---: | --- |
| Blocks / chunks | 159 blocks, 25 of 27 chunks (26 and 41 open) | - | - |
| LOD0 tris, whole range | 563,602 (avg 22,544 per built chunk) | 30-60k per chunk target | Fits cap; City, mansion and Camden chunks are in or near target; Docklands and South Bank chunks are lighter (6.7-20.5k) |
| LOD1 tris, whole range | 65,942 (avg 2,638) | about 6k per chunk | Under target, no break |
| LOD2 tris, whole range (derived silhouette) | 65,942 (avg 2,638) | - | - |
| Worst chunk LOD0 | 39,476 (chunk 20) | 80,000 cap | Fits |
| Family draws per chunk | up to 4 LOD0, 4 LOD1, 1 LOD2 | 4 target / 6 cap | Fits |
| High window, 21 chunks (3 LOD0 + 6 LOD1 + 12 LOD2) | 195,504 tris worst, 115,110 avg; 48 family draws | gate 1.5M med / 2.0M max tris | Fits: London probe med was 0.35-0.51M tris, so about 0.55-0.71M med expected |
| Net draw change vs grey-box | 0 (same 4 families per chunk LOD) | 250 med / 350 max calls | Fits |
| Whole loop all LODs in memory | 695,486 tris, 213 draws if all drawn | - | Memory/load note |
| New texture pages at runtime | 3 v008 pages in `public/london/v008/` (4.77 MB disk, 33.55 MB decoded with mips, outside the pack); 0 pages added to the pack atlases | 520 MB gate, 64 MB atlas design | High gate passes on estimate (probe 267.8-276.4 + 33.55 = 301.3-310.0 MB); 33.55 MB fits 64 MB alone, over with the v001 pack (94.65 MB) |
| Placement records | 5-8 blocks per chunk, 0 new instanced sets | 5,000 records, 32 sets | Fits |

Where it can break: not the frame budgets on paper. Risks are cold load
(`building-kit.json` 2.52 MB parse plus 27 chunk geometry sets built in the
`CityWorld` constructor; node build of 25 chunks took about 0.7 s) and loose
visual density on Docklands and South Bank chunks, which sit under the 30k
LOD0 target. Confirm with `tools/budget.mjs` and `tools/strada/perf-probe.mjs`
when the checkout is quiet.
