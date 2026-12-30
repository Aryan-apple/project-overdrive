# London street-level detail runtime kit v009

Date: 2026-12-22. Original PROJECT OVERDRIVE work (`PROJECT-OVERDRIVE-ORIGINAL`, no
external files, no downloads, no AI images, no brands). Own set in
`game/public/london/v009/`: it does not touch or overwrite the v001, v005, v007 or v008
runtime files. Source: `assets/london/v009/`.

> Status in this public tree: the kit files, `placements.json`, the GLBs and the
> v009 data tests are included. The game code does not load v009 yet:
> `game/src/main.js` loads v001, v004, v005, v006 and v007 (with the v008
> pages) only. The "How to wire it" section is the plan for that pass. Paths
> such as `assets/london/v009/` and `tools/strada/` are from the private studio
> tree. The "Full suite on main" line below is the result from that tree.

## Files

| File | Role | Bytes |
| --- | --- | ---: |
| `detail-kit.json` | Runtime kit: 32 materials, 14 variants, LOD0/LOD1 family meshes (positions, normals, indices, colour, cells, glow UV + tone) | 549,805 |
| `manifest.json` | Runtime manifest (materials, variants, lit tone map, totals) | 16,103 |
| `placements.json` | Plan: 367 placed rows, 240 unplaced rows, per-chunk budget table | 376,668 |
| `exports/*.glb` | 28 geometry-only GLBs (`<variant>_v009.glb` LOD0, `<variant>_v009_lod1.glb` LOD1) | 965,668 |
| `README.md` | This file | - |

GLBs carry no images, textures or samplers. Every material has `baseColorFactor` and
`roughnessFactor`; none has emissive or texture references. Triangles: **9,395 LOD0 /
1,206 LOD1** (12.84 %). The kit source, builder, verify log and night previews are in
`assets/london/v009/`.

## How to wire it (for chat 13)

Read `placements.json` (`placements` rows) and `detail-kit.json`. The reference overlay
builder is `assets/london/v009/tools/v009_runtime_ref.js`; it builds one chunk packet per
LOD with the same four LDN1 families as the v007 kit.

For each placement row:

1. Find the v007 block (`blockId`) and build `F = blockFrame(block)` (already in
   `src/london-buildings.js`). World point = `F.T + F.X * (bayCentreX + x) + F.Z * z`,
   `y = F.T[1] + y`. `F.T[1]` is `altitude(dc) + 0.12 - 0.06` (the kit base), so the base
   sits at kit base on the same pavement as v007; no nudge needed.
2. Get `variant = detail-kit.variants[row.variant]`; use `lods["0"]` near, `lods["1"]`
   far (suggested switch about 55 m). Merge each family's meshes into that chunk's
   existing 4-family packet.
3. Vertex attributes (same names as v007 kit):
   - `position`, `normal`: transformed world values.
   - `uv`: `(mesh.spec, 0)`.
   - `tone`: `mesh.col` (linear 0..1, same convention as v007 kit `col`).
   - `atlasCell`: `mesh.cell` (trim atlas cell; glow cell 8).
   - `dataCell`: glow = `mesh.dataCell`; other families 0.
   - `facadeUV`: glow = `mesh.uv` (already snapped to one 1.45 m shader bay cell, `v` =
     height); masonry / glass / trim = facade metres `u = W/2 + bayCentreX + x`,
     `v = y` (projected along the block front wall from its left end).
   - `tileCell`: masonry / glass = `mesh.tileCell` (v008 page cell 0..5, so the v008
     sampling branch runs); trim / glow = -1.
4. No new material or shader branch is needed: masonry and glass use the v008 pages,
   trim uses the v001 trim atlas, glow uses `M_GlassLit` (cell 8) with the existing
   warm-room hash. Materials with `newV009: true` are already mapped in `detail-kit.json`
   (`runtimeMat`) to v001 trim names: AwningBurgundy -> `M_Kit_RedDark`, AwningGreen ->
   `M_Kit_SigGreenOff`, AwningOchre -> `M_Kit_PaintYellow`, FasciaNavy -> `M_RoofSlate`,
   FasciaGreen -> `M_Kit_SigGreenOff`, FasciaOxblood -> `M_DoorOxblood`, ShutterSteel ->
   `M_Kit_Steel`.
5. Lit panes: `glow` meshes are already split per connected pane by the importer. Set
   `dataCell = mesh.dataCell` and `facadeUV = mesh.uv`; 48/48 LOD0 panes were checked
   against the shader hash (storey 0 < 0.58, storey 1 < 0.37) before export. The GLB has
   no emissive mesh; runtime lighting and `warmRoom` do the glow.

Expected result when merged: 0 extra draw families (the same masonry / trim / glass / glow
draws per chunk and LOD; a chunk with v009 rows adds no new material), 0 new textures,
GLB bytes +0.97 MB.

## Placement summary

| Item | Result |
| --- | --- |
| Chunks | 25 (15-25, 27-40) |
| Pattern bays | 607 |
| Placed rows | 367 |
| Unplaced rows | 240 (wide 190, narrow 34, entrance 16) |
| Added LOD0 / LOD1 tris | 230,440 / 31,620 |
| Budget | added cap 10,000 LOD0 tris per chunk; target chunk total <= 50,000; hard cap 80,000 |
| Largest addition | 9,990 (chunks 24, 27, 30) |
| Largest chunk after | 48,994 (chunk 20: 39,476 existing + 9,518 v009) |
| Smallest headroom to 80,000 | 31,006 |

Each row in `placements` has `chunk, side, sideName, blockId, blockAsset, district,
variant, pool, kind, bayPattern, bayIndex, width, bayCentreX, x0, x1, u0, u1, y0, height,
depthMax, wall, trisLod0, trisLod1, litPanels, awning, attach`. `u0/u1` are metres along
the block front wall from its left end (`bayCentreX + W/2 -/+ width/2`).

Placed per variant: shelf 11, counter cafe 13, bookshop 17, double window 15, narrow lit
door 31, florist 30, bakery 35, porch 26, Camden terrace 22, plain backstreet 11, roller
shutter 49, goods door 37, loading bay 44, pier band 26.

### Per-chunk budget table

| Chunk | Added LOD0 | After LOD0 | Placed | Unplaced |
| ---: | ---: | ---: | ---: | ---: |
| 15 | 9,246 | 28,440 | 12 | 4 |
| 16 | 9,693 | 28,887 | 12 | 4 |
| 17 | 9,294 | 28,488 | 12 | 4 |
| 18 | 9,760 | 38,954 | 14 | 9 |
| 19 | 9,893 | 48,281 | 15 | 20 |
| 20 | 9,518 | 48,994 | 14 | 20 |
| 21 | 9,590 | 38,658 | 13 | 10 |
| 22 | 9,793 | 38,761 | 13 | 6 |
| 23 | 9,492 | 38,660 | 13 | 16 |
| 24 | 9,990 | 38,958 | 13 | 6 |
| 25 | 9,802 | 24,386 | 12 | 4 |
| 27 | 9,990 | 19,486 | 20 | 8 |
| 28 | 9,526 | 19,478 | 19 | 8 |
| 29 | 9,848 | 18,940 | 20 | 10 |
| 30 | 9,990 | 20,398 | 20 | 8 |
| 31 | 9,704 | 17,396 | 19 | 6 |
| 32 | 9,542 | 16,194 | 19 | 3 |
| 33 | 6,432 | 26,944 | 12 | 0 |
| 34 | 3,234 | 13,490 | 6 | 0 |
| 35 | 7,754 | 14,514 | 15 | 0 |
| 36 | 9,587 | 34,263 | 16 | 12 |
| 37 | 9,737 | 48,125 | 15 | 20 |
| 38 | 9,605 | 47,187 | 15 | 20 |
| 39 | 9,541 | 48,699 | 13 | 22 |
| 40 | 9,879 | 47,461 | 15 | 20 |

`existingLod0` is the v007 kit LOD0 count from `public/london/v007/placements.json`.
Chunks 26 and 41 have no v007 blocks and no v009 rows.

### What is still unplaced

240 pattern bays are listed in `placements.json.unplaced` (also `suggestedVariant`,
`trisLod0`, `trisLod1`, `reason`). Each one stays open because the chunk reached the
10,000 tri addition cap or kept-clear zone. Counts by chunk are in the table above; by
kind: wide 190, narrow 34, entrance 16. If the budget opens later, place rows in file
order per chunk; the anti-repeat rule and kept-clear zones are recorded in
`placements.json.conventions`.

Kept-clear zones:

- City office blocks: old entrance and canopy bays stay clear (`officeStone` /
  `officeGlass` patterns avoid them).
- Canary Wharf bases: only the two side bays at `bayCentreX` +/-7.0 are used; the middle
  lobby stays clear.
- `docklands_yard_shed`: no `warehouse_pier_band` (it has no high wall). The roller
  shutter, goods door and loading bay carry a string course at `z` 3.6-3.8 m that covers
  the old v007 yard_shed rail.

### Interaction with v005 shop glow and v005 door cards

- A v009 front stands 0.4-1.0 m in front of the wall plane, so it covers v005 interior
  and sign pieces at the same bay. Skip v005 pieces on bays that have a v009 row; the
  v005 pavement spill can stay.
- The v005 doorway interior card behind a South Bank doorway bay is hidden by a v009
  porch or shop door on that bay; skip that card where a v009 row is placed.

## Checks

- Import + plan (private studio tree): `node tools/strada/import-london-v009.mjs`,
  `node tools/strada/plan-london-v009.mjs`.
- Kit tests in this public tree (2026-12-30): `node --test tests/london-details.test.js
  tests/london-buildings.test.js tests/london-nightlife.test.js` -> 19 pass, 0 fail.
- Full suite on main `90d4fa5` (private working tree): `npm test` -> 526 tests,
  526 pass, 0 fail, 99.5 s.
- Night preview (`assets/london/v009/tools/night_preview.mjs`, main `90d4fa5` in scratch
  worktree `game_buffy`): pass, 0 page errors; 10 PNGs and log in
  `assets/london/v009/review/`. The preview does not load `london-shops.js`; the real
  street will also have the v005 glow pieces that are not covered by v009 rows.

## Limits

- Interiors are layered silhouette cards, not rooms.
- Not wired into `src/` yet; that pass belongs to chat 13.
- 240 bays stay bare until the triangle budget opens.
