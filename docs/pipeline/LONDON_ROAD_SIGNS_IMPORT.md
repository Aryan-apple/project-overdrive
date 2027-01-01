# London UK road signs - Unreal import (Chat 10, 2026-12-19)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Status: import done, map saved as London_Map_v12. Source handover: `LONDON_ROAD_SIGNS.md`.
Placement list: `london_road_signs_placement.json` (124 signs, unchanged).

## 1. What was done

- All 15 FBX from `assets/blender/exports/unreal/roads/signs/` are in
  `/Game/Roads/Signs/` (mesh + material slot only, no collision change).
- `MI_London_RoadSigns` (opaque) and `MI_London_RoadSignsPaint` (masked, clip 0.33,
  two-sided) are in `/Game/Materials/RoadMaterials/London/`.
- Two new parent materials were added for the signs:
  `/Game/Materials/RoadMaterials/London/M_London_RoadSigns_Master` (opaque) and
  `M_London_RoadSignsPaint_Master` (masked, two-sided). The two sign instances now
  use these parents.
- All 124 sign actors are in `London.umap`, labelled `A_RoadSign_<placement id>`.
  Counts: 48 solid pole signs, 32 bollard faces, 44 flat paint.

## 2. Axis and rotation (the "grey back" problem)

- The FBX front face is local +Y (Blender). The Unreal FBX import mirrors local Y,
  so the Unreal mesh front is local -Y.
- Correct actor rotation is **placement yaw + 180 degrees**. With that, the face
  points along the placement `yaw_deg` direction, so it reads from the driving
  direction. All 124 actors use yaw + 180.
- The earlier "grey backs" were not a rotation error. Both parent materials
  `M_London_RoadWear_Master` and `M_London_RoadWearAlpha_Master` fail to compile
  in this engine build (their roughness/metalness sampler is Linear Color, but the
  textures are Linear Grayscale). A failed material falls back to the grey checker
  default material, which looks like a grey sign back from both sides.
  The sign instances no longer use those parents, so the sign faces render.
- The wear masters are unchanged. The same compile failure still affects the road
  wear kit. That is outside this task.

## 3. Checks (Unreal editor 4.27.2, London.umap)

- 124 / 124 sign actors present, correct mesh, material, location and yaw + 180.
- `MI_London_RoadSigns`: opaque, parent `M_London_RoadSigns_Master`, compiles.
- `MI_London_RoadSignsPaint`: masked, clip 0.33, two-sided, compiles; disabled
  symbol and parking bay lines visible on the road with clean alpha.
- Face read check (lit close-up): Speed 30 roundel shows "30", NoEntry shows the
  red disc with white bar toward the junction, GiveWay triangle and OneWay plate
  read from the approach side.
- 0 diagnostic actors and 0 diagnostic assets remain in the project.

## 4. Review shots

- `assets/reviews/unreal/London_Map_v12.png` - street level, Quay west approach
  to junction_nw; the 30 roundel reads toward the driver.
- `assets/reviews/unreal/London_Map_v12_wide.png` - wide overview of the grid.
- `assets/reviews/unreal/London_Map_v12_signs_check.png` - junction_nw north arm
  (no-entry, give-way, one-way) with a temporary test light, not saved in the map.
- `assets/reviews/unreal/London_Map_v12_paint_check.png` - disabled symbol and
  parking bay lines (masked paint), with a temporary test light, not saved.

## 5. Backups

- Map backup before this work: `Saved/Backups/London_umap_pre_v12_*.umap`.

## 6. Open request for Aryan

- Decide whether to fix `M_London_RoadWear_Master` / `M_London_RoadWearAlpha_Master`
  (set the Roughness/Metalness sampler to Linear Grayscale, or set the wear
  roughness/metalness textures to Linear Color). The road wear kit does not render
  until that is fixed.
