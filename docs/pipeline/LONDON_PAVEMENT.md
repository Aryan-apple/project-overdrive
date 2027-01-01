# London pavement infill v2 (Unreal 4.27.2)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Handover for Chat 10. Blender only. No Unreal import was done. Road kit, markings,
signs, wear, facades, landmarks and street life are untouched.

- Exports: `assets/blender/exports/unreal/roads/pavement/` (16 FBX)
- Manifest: `assets/blender/exports/unreal/roads/pavement/unreal_pavement_manifest.json` (v002)
- Placement: `docs/pipeline/london_pavement_placement.json` (220 placements: 72 base + 148 detail)
- v1 backup (FBX, manifest, placement, this doc): `pavement/_backup_v1/` and `docs/pipeline/_backup/`
- Build: `tools/blender/build_road_pavement_v2.py` + `tools/blender/make_pavement_detail_textures.py`
- Checks: `tools/blender/verify_road_pavement_v2.py` + `tools/blender/make_pavement_details_placement.py`
- Previews: `tools/blender/render_pavement_details_preview.py` -> `assets/reviews/pavement/`
- Licence: all 16 meshes and all 4 new texture sets are **original work, PROJECT OVERDRIVE**.
  No third-party asset is in this kit. The two existing texture sets (pavement, kerb) are reused.

## 1. What changed from v1

v1 was 9 flat slab boxes. v2 keeps the same 9 asset names, pivots, footprints and
collision boxes, and replaces the flat tops with real geometry. 7 new assets add
tactile paving, drains, manholes and street clutter. 16 pieces, 31,841 tris total.

Base pieces (same names as v1, rebuilt in place):
- Kerb stone row 0.30 m wide along the road edge: individual stones ~0.9-1.2 m with
  6 mm joints, chamfered road edge, slight height variation (top z = 0.300..0.302).
- Paving slabs: 0.60 / 0.90 / 1.20 m mixed courses with 6 mm joints, per-slab height
  and tilt variation, settled slabs, and a per-slab UV offset on M_london_pavement so
  every slab samples a different part of the tile (colour variation, same texture).
- Mortar bed box below (z 0..0.272) shows through the joints.
- Corners: quarter-arc kerb stones r 1.85..2.15 m (10 segments, same arc centre as
  the road kit), straight kerb rows along both arms, slabs clipped to the arc.
- Dropped kerb: same wedge bounds, top split into 3 slabs with 8 mm kerb joints.

## 2. Asset list (16)

| Asset | Tris | Size X x Y x Z (m) | Place z | Collision |
| --- | ---: | --- | ---: | --- |
| `SM_London_Pavement_Straight_26_00_Narrow` | 3552 | 7.37 x 26.00 x 0.303 | 0 | box as v1 |
| `SM_London_Pavement_Straight_26_00_Wide` | 4686 | 10.33 x 26.00 x 0.303 | 0 | box as v1 |
| `SM_London_Pavement_Straight_47_00_Narrow` | 5910 | 7.37 x 47.00 x 0.302 | 0 | box as v1 |
| `SM_London_Pavement_Straight_47_00_Wide` | 7940 | 10.33 x 47.00 x 0.303 | 0 | box as v1 |
| `SM_London_Pavement_Corner_7_37x7_37` | 1047 | 7.37 x 7.37 x 0.302 | 0 | box as v1 |
| `SM_London_Pavement_Corner_7_37x10_33` | 1495 | 7.37 x 10.33 x 0.302 | 0 | box as v1 |
| `SM_London_Pavement_Corner_10_33x7_37` | 1433 | 10.33 x 7.37 x 0.302 | 0 | box as v1 |
| `SM_London_Pavement_Corner_10_33x10_33` | 1956 | 10.33 x 10.33 x 0.302 | 0 | box as v1 |
| `SM_London_Pavement_DroppedKerb` | 30 | 0.60 x 3.00 x 0.150 | 0 | box as v1 |
| `SM_London_Pavement_TactileCrossing` | 1612 | 1.20 x 3.00 x 0.038 | 0 | none (flush) |
| `SM_London_Pavement_DrainGrate` | 166 | 0.45 x 0.65 x 0.022 | 0 | none (flush) |
| `SM_London_Pavement_ManholeCover` | 536 | 0.62 x 0.62 x 0.022 | 0 | none (flush) |
| `SM_London_Pavement_Bollard` | 560 | 0.27 x 0.27 x 1.00 | 0.30 | box 0.27 x 0.27 x 1.00 |
| `SM_London_Pavement_LitterBin` | 412 | 0.58 x 0.58 x 0.955 | 0.30 | box 0.58 x 0.58 x 0.955 |
| `SM_London_Pavement_Railing` | 276 | 0.18 x 2.11 x 1.125 | 0.30 | box 0.18 x 2.11 x 1.125 |
| `SM_London_Pavement_CycleStand` | 230 | 0.13 x 0.83 x 0.824 | 0.30 | box 0.13 x 0.83 x 0.824 |

Pivots: base 9 pieces unchanged from v1 (see the manifest `snap` fields). Flat details
(tactile, drain, manhole) are built on the pavement top (z 0.30..0.338) and placed at
world z = 0: tactile and drain pivot at the kerb outer edge centre (local +X away from
the road, local Y along the road); manhole pivot at the cover centre. Clutter props
pivot at the base centre (local Y = length / front) and are placed at world z = 0.30.
Box collision notes and centres are in the manifest `pieces[].collision`.

## 3. Materials and textures

| Slot | Status | Textures (assets/blender/textures/unreal/roads/ unless noted) | Used by |
| --- | --- | --- | --- |
| `M_london_pavement` | existing (v1) | `london_road_pavement_{albedo,normal,roughness}_2048.png` | slab tops, dropped kerb top |
| `M_london_street_kerb_512` | existing (road kit) | `kerb_*.png` in `textures/city/` | kerb stones, sides, bottoms |
| `M_london_tactile_buff` | new (512) | `london_tactile_buff_{color,normal,roughness,metalness}_512.png` | tactile pad |
| `M_london_cast_iron` | new (512) | `london_cast_iron_{color,normal,roughness,metalness}_512.png` | drain, manhole, bollard, bin band |
| `M_london_street_metal_black` | new (512) | `london_street_metal_black_{color,normal,roughness,metalness}_512.png` | bin body, railing, cycle stand |
| `M_london_reflective_white` | new (256) | `london_reflective_white_{color,normal,roughness,metalness}_256.png` | bollard band |

All normal maps are DirectX (green down): import as Normalmap, no green flip.
Albedo/color is sRGB; normal, roughness and metalness are Non-Color. All opaque.
Max 3 slots per asset. New textures: original work, PROJECT OVERDRIVE (no credit needed).

## 4. Placements (220)

| Group | Count | Where |
| --- | ---: | --- |
| straight | 24 | as v1 (middle 26 m + outer 47 m runs) |
| corner | 16 | as v1 (4 per junction) |
| dropped_kerb | 32 | as v1 (2 per zebra crossing) |
| tactile_crossing | 32 | 1 behind each dropped kerb: pivot 3.15 m from road centre, yaw = dropped kerb yaw |
| drain_grate | 32 | kerb edge, ~19 m from each junction centre, 4 arms x 2 sides x 4 junctions |
| manhole_cover | 8 | 2 per road, wide-side outer straight, 2.0 m from kerb outer edge, ~52 m along |
| bollard | 32 | 2 per junction corner, 0.60 m from kerb outer edge, outside the arc kerb stones |
| litter_bin | 16 | 2 per road side, middle straight, 0.95 m from building line |
| railing | 16 | 1 per junction arm, kerb edge, ~16.8 m from junction centre (between tactile and drain) |
| cycle_stand | 12 | 3 per road, narrow shop side, middle straight, 0.85 m from building line |

Rules and full notes: `london_pavement_placement.json` (`rules`, `placements`).
Where a candidate spot clashed with an existing prop, the next spot along the kerb or
building line was used; the placement file stores the final coordinates.

Collision: base 9 pieces keep the v1 simple box (0.15 m thick, z 0.15..0.30). Flat
details add no collision. Clutter props get one simple box each (table in section 2,
details in the manifest).

## 5. Checks

- `verify_road_pavement_v2.py`: 16/16 OK. Bounds, triangle count, material slots,
  0 degenerate triangles, UV layer present, all textures found. Total 31,841 tris,
  max 7,940 tris per piece (hard cap 15,000). Manifest written.
- `make_pavement_details_placement.py`: 220 placements, counts match; base v1 checks
  kept. All 148 detail footprints on the pavement, 0 clashes with the 80 solid signs,
  87 street-life pieces, kept street furniture and each other. Tactile pads sit
  exactly 0.15 m behind their dropped kerb and share its yaw.
- Previews viewed (`assets/reviews/pavement/`):
  - `pavement_junction_street_v2.png`: street level at junction_nw. Kerb stone rows,
    varied slabs, tactile pad, bollards, guard rail, drain grate all read.
  - `pavement_corner_closeup_v2.png`: corner arc kerb stones, clipped slabs, cast
    iron bollards with white band, drain at the kerb edge.
  - `pavement_crossing_closeup_v2.png`: buff blister tactile pad behind the dropped
    kerb, guard rail panel, drain grate.
  - `pavement_props_lineup_v2.png`: railing, litter bin, bollard, cycle stand, drain,
    manhole, tactile pad on one wide straight.
  - `pavement_grid_v2.png`: top-down full 2 x 2 grid, all 220 placements.

## 6. Chat 10 import steps

1. Back up the current pavement actors and meshes.
2. Import the 16 FBX from `assets/blender/exports/unreal/roads/pavement/` into
   `/Game/Roads/Pavement/` with the v1/road-kit settings (FBX_SCALE_NONE, apply unit
   scale, bake space transform, metres). Replacing the 9 v1 meshes in place is fine:
   names, pivots and collision boxes match.
3. Materials: create `MI_London_TactileBuff`, `MI_London_CastIron`,
   `MI_London_StreetMetalBlack`, `MI_London_ReflectiveWhite` from the new maps (no
   green flip on normals). Reuse `M_london_pavement` and `M_london_street_kerb_512`.
   Slot names on the meshes match the slot names above.
4. Place all 220 actors from `london_pavement_placement.json`:
   `asset` = mesh, `world_m` = actor location (keep z), `yaw_deg` = yaw about Z.
   Flat details are already built at pavement height, so z = 0. Props are z = 0.30.
5. Collision: base 9 pieces = the v1 box (unchanged). Flat details = none. Props = one
   simple box each (manifest `collision`).
6. Old actors: remove `SM_London_Pavement_Module` and `SM_London_Kerb_Unit` as in v1.
   Also remove (or replace) the old `SM_London_Kerb_KerbDropped` at (-27.5, -10.0, 0.15):
   the new dropped kerb + tactile pad sit there. Keep `SM_London_Kerb_GutterUnit` at
   (-15.0, 27.5, 0.15) and raise it to z = 0.30.
7. Known conflict to fix in Unreal: the existing street-life BikeRack at (10.0, 27.5)
   and Bicycle at (10.0, 27.0) stand on the tactile pad of the junction_ne west-arm
   north zebra (`pavement_tactile_junction_ne_west_north`). Move both props about 1.5 m
   along the kerb (clear of the pad, x 8.02..11.02, y 26.67..27.87). No other clash.
8. After placement, check one junction: pavement top is flush with the road kit kerb
   top at z = 0.30, the corner kerb arc matches the road kerb arc, and the tactile pad
   butts the kerb stones behind the dropped ramp.

## 7. Blender skills used

`blender-modeling` (mesh helpers, bevel-style chamfers, smooth shading on lathe and
tube faces) and `blender-rendering` (EEVEE setup, AgX view transform, camera framing).
