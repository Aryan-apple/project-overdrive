# London facade detail kit and blocks v3 (handover for Chat 10)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Status: built and checked in Blender only. Nothing is imported into Unreal.

## What this pass made

1. **Facade detail kit v005**: 9 FBX in `assets/blender/exports/unreal/facade_detail/`.
   - SashWindow, SashWindowNarrow, StuccoWindowSurround, Shopfront, CorniceParapet,
     ChimneyStack, DoorSurroundFanlight (from v004).
   - **New:** Drainpipe (cast iron downpipe module, 3.0 m, stacks to the wall top) and
     BrickBand (2.92 m brick banding + stone string course strip, 0.36 m tall).
   - 7 material slots. All maps are existing repo textures (Poly Haven CC0 + original
     work) plus 3 small new PNG in the same folder. Licence: CC0, paid game allowed.
   - Old kit folder and manifests backed up in
     `assets/blender/exports/unreal/facade_detail_backup_v004/`.

2. **Blocks v3**: 11 FBX in `assets/blender/exports/unreal/blocks_v3/` (same names as v2).
   - Breaks the 2 m tiling repeat: brick, oxblood, portland and stucco exterior walls use
     new 4096 px wall sets covering **4.0 m** (same texel density as v2). 16 PNG in
     `assets/blender/textures/unreal/walls/large/`. UVs scaled to the 4.0 m tile.
   - **Fixes the bright pink panel on block C upper wall.** Cause: the upper wall of
     `SM_London_Block_C_B` (z 15..24.9 m) used the legacy atlas wall slot
     `london_city_c_pack_b_wall`; in Unreal its atlas UVs showed an unfilled area as pink.
     507 polygons moved to the existing slot `london_city_c_pack_b_wall_plain_portland`
     with 4.0 m portland UVs. The old atlas slot is removed from C_B. No new material name.
   - Geometry, triangle count, bounds, glass, trim, roof and timber slots are identical to v2.
   - `blocks_v2/` is untouched and stays as the backup.

3. **Placement file v002**: `docs/pipeline/london_facade_detail_placement.json`.
   - 1,325 placements on 27 blank faces: 390 BrickBand, 154 Drainpipe, 352 SashWindow,
     69 SashWindowNarrow, 215 StuccoWindowSurround, 24 DoorSurroundFanlight, 31 Shopfront,
     54 CorniceParapet, 36 ChimneyStack. 154,038 placed triangles.
   - All checks pass: footprint rays, no overlaps, keep-clears (pub fronts, fire escapes,
     meter boxes, signs, lamps, rooftop drainpipes), roofline, story buildings untouched.
   - Placement uses blocks_v3. The 9 ring faces keep their painted facade slots.

4. **Previews** (Blender Cycles, not Unreal):
   - `assets/reviews/facade_detail_street_preview.png`
   - `assets/reviews/facade_detail_closeup_preview.png`
   - `assets/reviews/facade_detail_block_c_upper_preview.png`

## What Chat 10 does (short)

1. Import the 9 FBX from `assets/blender/exports/unreal/facade_detail/` (scale 1.0).
   Import the 16 PNG from `assets/blender/textures/unreal/walls/large/` (colour sRGB;
   normal, roughness, ao linear; normals are DirectX, no flip).
2. Import the 11 block FBX from `assets/blender/exports/unreal/blocks_v3/` in place of
   `blocks_v2/`. Do not use `SM_London_Block_C_B.fbx` from `blocks_v2/`.
   Point the `*_wall_plain_*` material instances at the new `*_large_*_4096` textures.
   Slot names are unchanged.
3. Update the 7 `M_FacadeDetail_*` material instances from
   `docs/pipeline/unreal_facade_detail_manifest.json` `material_slots`.
   New slot: `M_FacadeDetail_CastIron` uses `facade/london_facade_metal_color_512.png`
   and `..._normal_512.png`.
4. Remove or hide the 669 old facade-kit placements from `london_facade_placement.json`
   (12 old assets). Keep Half Light pub front, rooftop clutter, wall furniture, fire
   escapes and story buildings.
5. Spawn every entry in `london_facade_detail_placement.json` `placements` at
   `world_position_m`, rotation `(0, yaw_deg, 0)`, scale 1.0.

## Limits and open items

- Not tested in Unreal. The pink panel fix must be confirmed in the Unreal viewport:
  block C top (z 15..24.9 m) should be plain portland stone.
- Block C upper wall (C_B) is slightly recessed (12.0 to 13.0 m) from C_A, so the
  kit does not place pieces on C_B yet.
- Brick faces with a ground-floor shopfront get no Drainpipe (the 3.6 m shopfront
  covers the pipe gap); they start above shopfront level only if space allows.
- 125 kit candidates (mostly BrickBand on legacy atlas/trim bays) are still blocked by
  legacy panels on blank faces. Removing those panels is a block edit outside this pass.
- Previews use daylight in Blender. Night lighting was not checked.

## Scripts

- `tools/blender/make_large_wall_textures.py` (system Python + PIL)
- `tools/blender/export_blocks_v3.py` (Blender)
- `tools/blender/build_facade_detail.py` (Blender)
- `tools/blender/place_facade_detail.py` (Blender)
- `tools/blender/render_facade_detail_previews.py` (system Python + PIL)

Blender skills used: none matched Blender CLI export/render work; the scripts use the
existing repo pipeline.
