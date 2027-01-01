# London road wear and street-level detail v1 (Unreal 4.27.2)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Handover for Chat 10. Blender only. No Unreal import was done. Protected files
(street placement, facades, landmarks, vehicles, story buildings, Story Bible,
characters, bank props, Roblox files) are untouched.

## 1. What was built

14 pieces, 278 triangles in total (every piece under 100 tris). Exports:
`assets/blender/exports/unreal/roads/wear/`.
Manifest: `assets/blender/exports/unreal/roads/wear/unreal_road_wear_manifest.json`.
Placement: `docs/pipeline/london_road_wear_placement.json` (63 placements).
The road manifest `unreal_road_manifest.json` has a new `wear_kit` pointer.

### Flat road pieces (flat plane local z = 0, pivot centre, no thickness)

| Asset | Size X x Y (m) | Tris | Slot | Place z (m) | Notes |
| --- | --- | ---: | --- | ---: | --- |
| `SM_London_RoadWear_ManholeSolid` | 0.72 x 0.72 | 48 | `M_london_road_wear` | 0.153 | round solid cast iron cover, 16-sided disc, rim ring, grid pattern |
| `SM_London_RoadWear_ManholeSeam` | 0.66 x 0.66 | 48 | `M_london_road_wear` | 0.153 | round cover with subtle seam along local Y, 2 hinge blocks |
| `SM_London_RoadWear_GullyGrate` | 0.46 x 0.30 | 2 | `M_london_road_wear` | 0.153 | flat rectangular cast iron grate, 5 slots, long side local X |
| `SM_London_RoadWear_PatchA` | 1.76 x 1.51 | 12 | `M_london_road_wear` | 0.1525 | repair patch, irregular 12-sided outline, darker asphalt, dark cut edge |
| `SM_London_RoadWear_PatchB` | 1.14 x 1.20 | 10 | `M_london_road_wear` | 0.1525 | repair patch, irregular 10-sided outline, darker asphalt, dark cut edge |
| `SM_London_RoadWear_CrackA` | 1.90 x 1.90 | 2 | `M_london_road_wear_alpha` | 0.152 | crack decal with alpha, branching |
| `SM_London_RoadWear_CrackB` | 2.60 x 1.50 | 2 | `M_london_road_wear_alpha` | 0.152 | long crack decal with alpha, branches |
| `SM_London_RoadWear_OilStain` | 0.90 x 0.70 | 2 | `M_london_road_wear_alpha` | 0.152 | dark translucent oil blotch |
| `SM_London_RoadWear_TyreMark` | 1.60 x 2.40 | 2 | `M_london_road_wear_alpha` | 0.152 | two dark translucent tyre streaks 1.2 m apart, along local Y |
| `SM_London_RoadWear_SkidMarks` | 1.73 x 6.00 | 48 | `M_london_road_wear_alpha` | 0.152 | 2 curved arcs 0.18 m wide, 6.0 m long, bow 0.35 m; local +Y = travel, arcs at local x -2.39..-0.66 |

### 3D pieces (no collision box)

| Asset | Size X x Y x Z (m) | Tris | Slot | Place z (m) | Notes |
| --- | --- | ---: | --- | ---: | --- |
| `SM_London_RoadWear_GullyInlet` | 0.46 x 0.32 x 0.03 | 96 | `M_london_road_wear` | 0.15 | kerb-side gully with drain recess: frame, 3 slats, near-black recess plate. Pivot at kerb-side edge centre; local +Y faces the kerb; body extends 0.32 m into the road along local -Y |
| `SM_London_RoadWear_KerbScuffA` | 2.40 x 0.15 (face) | 2 | `M_london_road_wear_alpha` | 0.15 | kerb face overlay: dark scuff streaks |
| `SM_London_RoadWear_KerbScuffB` | 2.40 x 0.15 (face) | 2 | `M_london_road_wear_alpha` | 0.15 | kerb face overlay: dirt blotches and green moss at the base |
| `SM_London_RoadWear_KerbScuffC` | 2.40 x 0.15 (face) | 2 | `M_london_road_wear_alpha` | 0.15 | kerb face overlay: dark grime streaks and moss at the base |

Kerb overlays: pivot at bottom centre on the kerb face. Face looks along local +Y
(toward the road). Local X runs along the kerb. Local Z is up (0..0.15 m).

No piece has a collision box. Flat pieces and the 0.03 m gully inlet sit on the road
slab. The road slab collision box (0.15 m tall) carries vehicles.

## 2. Material slots and textures

Textures are in `assets/blender/textures/city/`.

| Slot | Status | PNG set | Used by |
| --- | --- | --- | --- |
| `M_london_road_wear` | new | `road_wear_{color,normal,roughness,metalness}.png` (1024 x 1024 opaque, 4 x 4 atlas) | manholes, gully grate, gully inlet, repair patches |
| `M_london_road_wear_alpha` | new | `road_wear_alpha_{color,normal,roughness,metalness}.png` (1024 x 1024 RGBA, 4 x 4 atlas) | cracks, oil stain, tyre mark, skid marks, kerb overlays |

- Opaque atlas tiles (col, row), row 0 = top: row 0 cast iron dark, manhole cover
  solid, manhole cover seam, gully grate flat; row 1 patch asphalt A, patch asphalt B,
  cast iron rim, near-black recess.
- Alpha atlas tiles: row 0 crack A, crack B, oil stain A, oil stain B (spare);
  row 1 tyre mark, skid mark arc, kerb scuff A, kerb scuff B; row 2 kerb scuff C.
- `road_wear_alpha_color.png` has an alpha channel (transparent background). In
  Unreal make a Masked material (alpha to Opacity Mask, clip 0.33) or a Translucent
  material (alpha to Opacity). Suggested roughness: cracks 0.80, oil 0.30, tyre and
  skid 0.85, kerb scuffs 0.90. Metalness 0.
- Cast iron tiles use metalness 0.75..0.80 and roughness 0.55..0.62. Patches use
  roughness 0.82, metalness 0.

## 3. Placement rules

- Manholes and the flat gully grate: world z = 0.153 (3 mm above the road surface
  z = 0.15, 1 mm above paint z = 0.152). No z-fight with asphalt or paint.
- Repair patches: world z = 0.1525 (0.5 mm above paint).
- Cracks, oil stain, tyre mark, skid marks: world z = 0.152 (same flat plane rule as
  the paint markings).
- All flat wear stays inside |lateral| <= 2.40 m from the road centre. It is 0.05 m
  clear of the baked double yellow band (2.45..2.60 and 2.75..2.90 m).
- Centre-band manholes sit in the gaps between baked centre dashes. All other flat
  wear stays at least 0.27 m clear of the centre dash band (|x| <= 0.06 m).
- Gully inlets: world z = 0.15 on the kerb line (3.0 m from the road centre), 0.6 m
  outside the junction arm seam (7.0 m from the junction centre). The piece is 3D
  (z 0.15..0.18) and covers the outer double yellow band for 0.46 m, as a real gully
  interrupts the yellow line. No z-fight. Its footprint is clear of all markings and
  flat wear.
- Kerb overlays: world z = 0.15, 2.998 m from the road centre line (2 mm in front of
  the kerb face at 3.0 m). Local +Y points toward the road centre. Yaw: E-W road north
  kerb 180, south kerb 0; N-S road east kerb 90, west kerb 270.
- Yaw = rotation about +Z (Unreal Z), counter-clockwise from +X. Same as `rot_z_deg`
  in the road junction kit.

## 4. Placements (63)

| Group | Count | Where |
| --- | ---: | --- |
| Manhole solid | 4 | 2 on centre band (Quay middle, Engine middle), 2 on lane edges (Quay north, Engine east) |
| Manhole seam | 4 | 2 on centre band (Gantry middle, Siding middle), 2 on lane edges (Quay south, Siding west) |
| Flat gully grate | 4 | outer straights, lane edge at lateral 2.10..2.40 m (Quay west, Quay east, Engine north, Siding south) |
| Gully inlet (3D) | 16 | 4 per junction, on the E-W road kerbs (Quay, Gantry), 0.6 m outside the arm seam |
| Repair patch A | 2 | Quay middle north lane, Engine middle west lane |
| Repair patch B | 2 | Gantry middle south lane, Siding middle east lane |
| Crack A | 2 | Quay west outer straight, Gantry east outer straight |
| Crack B | 2 | Engine middle east lane, Siding middle east lane |
| Oil stain | 6 | kerb edges: Quay middle north and south, Gantry middle south, Engine middle east, Siding middle west, Quay west north |
| Tyre mark | 4 | one per road on an outer straight, lane centre, local +Y = travel direction |
| Skid marks | 1 | south approach to junction_nw (Engine middle, northbound lane, y 1.5..7.5, 0.52 m before the zebra) |
| Kerb scuff A / B / C | 6 / 5 / 5 | 16 overlays on the middle straights of all 4 roads, 2 per kerb, 5.0 m apart |

- Centre manholes: Quay (-3.48, 23.52) solid, Gantry (4.52, -23.52) seam,
  Engine (-23.52, 7.48) solid, Siding (23.52, -4.52) seam.
- Lane-edge manholes: Quay north (5.0, 25.52) solid, Quay south (-5.0, 21.52) seam,
  Engine east (-21.52, -5.0) solid, Siding west (21.52, 5.0) seam.
- Gully inlets: junction local (sx * 7.6, sy * 3.0), yaw 0 for sy > 0, yaw 180 for
  sy < 0. Example junction_nw: (-31.12, 26.52), (-15.92, 26.52), (-31.12, 20.52),
  (-15.92, 20.52).
- Full list with world_m and yaw_deg: `london_road_wear_placement.json` -> `placements`.

## 5. Checks

- Re-import (`verify_road_wear.py`): 14/14 OK. Bounds exact, 0 inverted triangles,
  0 degenerate triangles, 0 missing textures, material slots OK, flat pieces at local
  z = 0 facing +Z, kerb overlays at local y = 0 facing +Y with z 0..0.15. Total 278
  tris, max 96 tris per piece.
- Placement checks (`make_road_wear_placement.py`): 63 placements, counts match.
  Flat wear max lateral 2.40 m (0.05 m clear of the double yellow band). Min clearance
  to the centre dashes 0.27 m. All 4 centre manholes sit in dash gaps. 0 flat wear vs
  markings overlaps, 0 flat wear vs flat wear overlaps, 0 gully inlet vs markings or
  flat wear overlaps. Min gap between kerb overlays 2.60 m. Min gap kerb overlay to
  gully inlet 11.49 m.
- Previews: `docs/blender/preview_road_wear_junction_top.png` (top-down, junction_nw,
  wear + markings + signage), `docs/blender/preview_road_wear_junction_street.png`
  (street level, south arm of junction_nw looking north: skid marks, crack, manhole,
  oil stain, kerb scuff, gully inlet, zebra, give-way triangles, signals, signs),
  `docs/blender/preview_road_wear_grid.png` (top-down, full 2 x 2 grid, all 63 wear
  placements with markings and signage).

## 6. Chat 10 import steps

1. Import the 14 FBX from `assets/blender/exports/unreal/roads/wear/` into
   `/Game/Roads/Wear/`. Use the same import settings as the road junction kit
   (FBX_SCALE_NONE, no collision generation, no lightmap UV change needed).
2. Create 2 material instances:
   - `MI_London_RoadWear` from `M_london_road_wear`: base color, normal, roughness,
     metalness from `road_wear_*.png`. Opaque.
   - `MI_London_RoadWearAlpha` from `M_london_road_wear_alpha`: same maps from
     `road_wear_alpha_*.png`, alpha channel to Opacity Mask (Masked, clip 0.33) or to
     Opacity (Translucent). Two-sided.
   Assign them to the slots `M_london_road_wear` and `M_london_road_wear_alpha`.
3. Place the 63 actors from `docs/pipeline/london_road_wear_placement.json`:
   `world_m` = actor location, `yaw_deg` = actor yaw about Z. Do not add collision.
   Do not change z: the z values are set to avoid z-fighting with the road (0.15),
   paint (0.152) and the baked double yellow.
4. Check the gully inlets against the kerb: pivot on the kerb line, body 0.32 m into
   the road, 0.46 m long. They sit above the outer double yellow band by design.
5. Check the kerb overlays: 2 mm in front of the kerb face, local +Y toward the road
   centre. If a kerb face moves, keep the 2 mm offset.
6. Optional: add the wear placements to the same level as the markings kit. The
   placement file uses the same world coordinates and yaw convention.
