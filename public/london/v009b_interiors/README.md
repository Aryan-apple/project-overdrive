# v009b shop interior rooms — runtime data

Shallow real interior rooms for the 7 v009 shopfront variants. Built in
`assets/london/v009b_interiors/` (see its README for geometry, numbers, previews).
This folder is the runtime copy; no `src/` file was changed by this set.

## Files

| File | Size | Contents |
|---|---:|---|
| `interiors-kit.json` | 127,868 B | 7 variants x LOD0/LOD1 meshes merged by material; attributes and frame copied from v009 conventions |
| `manifest.json` | 11,066 B | per-variant frame, tris, lit panels, lamp, cull, material map, totals |
| `placements.json` | 922,118 B | 152 rooms on placed v009 shop bays, 175 unplaced, 16 chunks, summary |
| `exports/*.glb` | 203,952 B (14) | geometry-only GLBs (atlas-free): no images, textures, samplers or texture refs |

## Kit meshes

Same shape as the v009 detail kit, with explicit facade UVs in metres on every mesh:

`{mat, runtimeMat, family, cell, spec, col, col255, tileCell, tris, pos, nrm, idx, uv}`
plus for `glow`: `dataCell`, `baySlot`, `storey`, `lit`.

- Families: `masonry` (v008 pages, `tileCell` = v008 page cell 0..5), `trim` (v001 trim
  cells, `tileCell -1`), `glow` (`M_GlassLit`, trim cell 8; `uv` snapped inside slot 0,
  storey 0, `dataCell` = 3; hash pass worst 0.37 vs 0.58). No `glass` family.
- LOD0 = open box + counter + shelving + pendant (7 lit faces: back-wall wash, diffuser,
  bulb). LOD1 = 5-quad shell only (10 tris, masonry only, no lamp).
- Bounds (glTF): X across the bay +/- (W/2 - 0.1); Y 0.1 floor .. 2.6 ceiling; Z +0.1 open
  front rim, back wall at -(depth - 0.1) (wide -3.3, narrow -2.9).

Runtime write on merge (same as `assets/london/v009b_interiors/tools/v009b_runtime_ref.js`):
`position, normal, uv=(spec,0), tone=col, atlasCell=cell, dataCell (glow tone, else 0),
facadeUV=mesh.uv, tileCell (masonry/glass = mesh.tileCell, else -1)`. Rooms merge into the
chunk's existing `masonry`, `trim` and `glow` geometries: **no new material, no new texture,
same 4 families per chunk, 0 extra draws**.

World transform per row (same as the v009 row):
`world = F.T + F.X*(bayCentreX + x) + F.Z*z`, `y = F.T[1] + y` with
`F = blockFrame(block)` from `src/london-buildings.js`.

## Placements

152 rows, one per placed v009 shop bay, plus 175 `unplaced` shop-type bays (no v009
shopfront there) and a `rooms` map (per-variant opening/cull/lamp). Row keys:
`chunk, side, sideName, blockId, blockAsset, district, v009Variant, variant, kind,
bayPattern, bayIndex, width, bayCentreX, x0, x1, u0, u1, widthInterior, depth, floorY,
ceilingY, frontY, backY, trisLod0, trisLod1, litPanels, lamp, attach, frontCut, cull`.

`trisLod0/trisLod1` are per-room GLB triangles (198-228 / 10). `litPanels` = 5 glow meshes
per room (7 lit faces merged). Placed totals if all were drawn: 31,466 LOD0 / 1,520 LOD1
(cull prevents this at runtime).

## Wiring contract (for chat 13)

For each room row, at bay distance `d` from the camera/player (cull in row):

| `d` | Draw | Front handling |
|---|---|---|
| <= 18 m | room LOD0 | room bay active |
| 18 < d <= 45 m | room LOD1 (shell only) | room bay active |
| > 45 m | nothing | restore full v009 overlay for that bay |

Room bay active means, for that v009 shop row (matched by `blockId + bayIndex`):

1. Keep the v009 front architecture: pilasters, fascia/sign, awning, sash uprights,
   mullions, sill, stall riser, door, masonry, glass, and any non-bay glow panes.
2. Skip the bay's v009 `glow`-family panes (flat lit cards / door glass / transom).
3. Skip v009 flat silhouette trim triangles: drop a v009 `trim` triangle only when all
   3 vertices lie inside one box of `row.frontCut.v009Silhouettes.boxes` (bay-local glTF
   asset coords x across, y height, z out; 18-49 boxes per variant). Reference:
   `filterV009Silhouettes(mesh, boxes)` in the asset `tools/v009b_runtime_ref.js`.
4. Clip the v007 chunk geometry against `row.frontCut.v007WallOpening`
   (`{x0,x1,z0,z1,outMin:-0.05,outMax:0.35}` bay-local prism) and replace with
   `cutFrontWallGeometry(geo, cuts)` output. v007 wall faces are big quads: polygon
   subtraction is required (a centroid drop leaves the wall in front of the room).
5. Merge the room LOD geometry into the chunk packets and draw.

Restore the v009 glow panes **and** silhouettes for the bay when the room is culled or when
the room LOD drops to null. `frontCut.v009Silhouettes.restoreWithGlowBeyondCull = true`.
The silhouette box list is pure data from `silhouetteBoxesForShop()` in
`game/tools/strada/london-interiors-model.mjs`; if a v009 front variant changes, regenerate
the plan (`node tools/strada/plan-london-v009b.mjs`).

## Rebuild and checks

```bash
node tools/strada/import-london-v009b.mjs   # GLBs + assets manifest -> kit/manifest
node tools/strada/plan-london-v009b.mjs     # v009 placements -> placements.json
node --test tests/london-interiors.test.js # 5 tests
```

Pure logic (no I/O) is in `tools/strada/london-interiors-model.mjs`:
`INTERIOR_CULL`, `chooseInteriorLod`, `inWallOpening`, `roomsByShop`, `wallOpeningFor`,
`silhouetteBoxesForShop`, `pointInSilhouetteBox`, `triangleInSilhouetteBoxes`,
`planInteriorRows`. Preview harness and night PNGs live in
`assets/london/v009b_interiors/tools/` and `review/previews/`.
