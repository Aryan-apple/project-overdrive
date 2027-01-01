# London UK road signs v1 (Unreal 4.27.2)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Handover for Chat 10. Blender only. No Unreal import was done. Protected files
(street placement, facades, landmarks, vehicles, story buildings, Story Bible,
characters, bank props, Roblox files) are untouched.

## 1. What was built

15 pieces, 702 triangles in total (max 92 tris per piece). Exports:
`assets/blender/exports/unreal/roads/signs/`.
Manifest: `assets/blender/exports/unreal/roads/signs/unreal_road_signs_manifest.json`.
Placement: `docs/pipeline/london_road_signs_placement.json` (124 placements).
The road manifest `unreal_road_manifest.json` has a new `signs_kit` pointer.

### Solid signs (base z = 0, pivot base centre, front face = local +Y, slot `M_london_road_signs`)

| Asset | Size X x Y x Z (m) | Tris | Collision box (m) | Notes |
| --- | --- | ---: | --- | --- |
| `SM_London_RoadSign_Speed20` | 0.60 x 0.14 x 2.45 | 92 | 0.60 x 0.14 x 2.45 | "20" roundel, 12-sided disc, white face, red ring, black numerals, grey pole |
| `SM_London_RoadSign_Speed30` | 0.60 x 0.14 x 2.45 | 92 | 0.60 x 0.14 x 2.45 | "30" roundel |
| `SM_London_RoadSign_SpeedBlank` | 0.60 x 0.14 x 2.45 | 92 | 0.60 x 0.14 x 2.45 | blank roundel (red ring, no numerals): swap piece or edit the blank tile |
| `SM_London_RoadSign_NoEntry` | 0.60 x 0.14 x 2.45 | 92 | 0.60 x 0.14 x 2.45 | red disc with white bar |
| `SM_London_RoadSign_OneWay` | 0.90 x 0.14 x 2.40 | 56 | 0.90 x 0.14 x 2.40 | blue plate, white arrow pointing right as seen by the driver |
| `SM_London_RoadSign_GiveWay` | 0.75 x 0.14 x 2.45 | 52 | 0.75 x 0.14 x 2.45 | inverted triangle, 0.75 m side, red border, white centre |
| `SM_London_RoadSign_WarningPedestrian` | 0.90 x 0.14 x 2.45 | 52 | 0.90 x 0.14 x 2.45 | upright triangle, 0.90 m side, walking figure over zebra stripes |
| `SM_London_RoadSign_WarningBend` | 0.90 x 0.14 x 2.45 | 52 | 0.90 x 0.14 x 2.45 | upright triangle, 0.90 m side, left bend arrow |
| `SM_London_RoadSign_BollardKeepLeftFace` | 0.24 x 0.03 x 0.24 | 48 | none | small keep-left roundel face, pivot at back centre, face +Y |
| `SM_London_RoadSign_TrafficIslandFace` | 0.30 x 0.03 x 0.30 | 48 | none | pass-either-side roundel face, pivot at back centre, face +Y |

### Flat paint (local z = 0, pivot centre, slot `M_london_road_signs_paint`)

| Asset | Size X x Y (m) | Tris | Place z (m) | Notes |
| --- | --- | ---: | ---: | --- |
| `SM_London_RoadSign_CycleSymbol` | 1.00 x 1.60 | 2 | 0.152 | white bicycle symbol decal with alpha, local +Y = direction of travel |
| `SM_London_RoadSign_CycleLaneLines` | 0.15 x 4.60 | 10 | 0.152 | 5 white dashes 0.60 x 0.15 m, 0.40 m gaps |
| `SM_London_RoadSign_ParkingBayLines` | 2.00 x 5.00 | 4 | 0.152 | 2 white side lines 0.10 x 5.00 m at local x = +/-0.95 |
| `SM_London_RoadSign_DisabledSymbol` | 1.20 x 1.20 | 2 | 0.152 | white wheelchair symbol decal with alpha |
| `SM_London_RoadSign_LoadingBayLines` | 2.00 x 5.00 | 8 | 0.152 | yellow bay outline: 2 side lines + 2 end lines, 0.10 m wide |

Flat paint has no collision box. Pole signs have one simple box each. Bollard faces
have no collision box (the bollards keep their own boxes).

## 2. Material slots and textures

Textures are in `assets/blender/textures/city/`.

| Slot | Status | PNG set | Used by |
| --- | --- | --- | --- |
| `M_london_road_signs` | new | `road_signs_{color,normal,roughness,metalness}.png` (1024 x 1024 opaque, 4 x 4 atlas) | all 10 solid sign pieces |
| `M_london_road_signs_paint` | new | `road_signs_paint_{color,normal,roughness,metalness}.png` (1024 x 1024 RGBA, 4 x 4 atlas) | all 5 flat paint pieces |

- `road_signs` atlas tiles (col, row), row 0 = top: row 0 pole grey, sign back grey,
  plinth dark, speed 20 roundel; row 1 speed 30, speed blank, no entry, one-way arrow;
  row 2 give way, warning pedestrian, warning bend, keep-left roundel; row 3 pass
  either side, white spare, red spare, blue spare.
- `road_signs_paint` atlas tiles: row 0 white paint (0,0), yellow paint (1,0), cycle
  symbol (2,0), disabled symbol (3,0). Other tiles are transparent.
- `road_signs_paint_color.png` has an alpha channel. White and yellow paint tiles are
  fully opaque; the cycle and disabled symbols use alpha. In Unreal use a Masked
  material (alpha to Opacity Mask, clip 0.33) or a Translucent material. Roughness
  0.70, metalness 0.
- `M_london_road_signs` is opaque. Roughness 0.30 on faces, 0.45 on poles, 0.40 on
  backs. Metalness 0.05 on faces, 0.65 on poles, 0.70 on backs.
- To make a custom speed limit: edit the blank tile (1,1) in `road_signs_color.png`,
  or use `SM_London_RoadSign_SpeedBlank` and add a number decal on the face.

## 3. Placement rules

- Pole signs: world z = 0.30 (kerb / pavement top of road kit v2). Pivot at base
  centre. Front face = local +Y: yaw 0 faces north (+Y), 90 faces west (-X), 180
  faces south (-Y), 270 faces east (+X). Poles stand 3.65 m from the road centre
  (0.50 m behind the kerb outer edge at 3.15 m), so the widest 0.90 m plate ends at
  lateral 3.20 m: every plate corner stays outside the kerb.
- Flat paint: world z = 0.152 (same flat plane rule as the paint markings). Local
  paint plane is z = 0. Local Y runs along the road for lines and bays; local +Y =
  direction of travel for symbols. All flat paint stays inside |lateral| <= 2.40 m
  (0.05 m clear of the baked double yellow band at 2.45 m) and outside |lateral| >=
  0.40 m (0.34 m clear of the centre dashes at 0.06 m).
- Bollard faces: pivot at the centre of the back face, face +Y. Mount on the front of
  a bollard: place at the bollard centre + offset along the facing direction.
  Keep-left face: offset 0.125 m, world z = 0.77 (spans z 0.65..0.89, above the
  bollard arrow plate and below the bollard top 0.90 m). Traffic island face: offset
  0.075 m, world z = 0.85 (spans z 0.70..1.00, inside the striped bollard height
  1.02 m). Use the bollard yaw.
- If Unreal pavements still have top z = 0.15 (legacy street placement), lower every
  pole sign by 0.15 m (place at z = 0.15). Flat paint stays at z = 0.152. Bollard
  faces follow their bollards.

## 4. Placements (124)

| Group | Count | Where |
| --- | ---: | --- |
| Speed limit 20 | 8 | north-south roads (Engine, Siding), one per approach to each junction, 22.0 m from the junction centre, left pavement, facing approaching traffic |
| Speed limit 30 | 8 | east-west roads (Quay, Gantry), one per approach to each junction, same rule |
| Speed limit blank | 4 | outer straights at 62 m, left pavement for outward-bound traffic (swappable placeholders) |
| No entry | 4 | one arm per junction: junction_nw north arm, junction_ne east arm, junction_se south arm, junction_sw west arm; 9.0 m from the junction centre, facing the junction |
| One-way arrow | 4 | opposite pavement of the same arm, 12.0 m from the junction centre, facing the junction; arrow points right as seen from the junction |
| Give way | 8 | north-south arms only (Engine, Siding), at the give-way line 8.5 m from the junction centre, left pavement, facing approaching traffic |
| Warning pedestrian | 8 | east-west approaches (Quay, Gantry), 30.0 m from the junction centre (16 m before the zebra), left pavement, facing approaching traffic |
| Warning bend | 4 | outer straights at 68 m, 6 m beyond the blank speed sign, facing outward-bound traffic |
| Bollard keep-left face | 16 | on the 16 existing keep-left bollards at the junction corners |
| Traffic island face | 16 | on the 16 existing striped bollards at the junction corners, facing approaching traffic |
| Cycle symbol | 8 | middle straights, nearside lane centre (lateral 1.25 m), one per direction per road |
| Cycle lane lines | 8 | outer straights, lateral 2.0 m, one per direction per road |
| Parking bay lines | 12 | one bay on one kerb side of each of the 12 straights, bay centre at lateral 1.40 m |
| Disabled symbol | 12 | at the centre of each parking bay |
| Loading bay lines | 4 | one yellow bay per road on an outer straight |

- Each junction has 4 speed signs (2 x 20 on the north-south arms, 2 x 30 on the
  east-west arms), 1 no-entry, 1 one-way, 2 give-way, 2 pedestrian warnings, 4
  keep-left faces and 4 traffic island faces.
- Parking bays: Quay west outer (-66.0, 24.92), Quay middle (-3.46, 24.92), Quay east
  outer (42.96, 24.92), Gantry west outer (-60.0, -22.12), Gantry middle (2.82,
  -22.12), Gantry east outer (42.96, -22.12), Engine south outer (-22.12, -60.0),
  Engine middle (-22.12, -1.98), Engine north outer (-24.92, 42.96), Siding south
  outer (24.92, -42.96), Siding middle (24.92, 5.325), Siding north outer (22.12,
  42.96).
- Loading bays: Quay west outer (-42.96, 22.12), Gantry east outer (45.0, -24.92),
  Engine north outer (-22.12, 41.9), Siding south outer (22.12, -60.0).
- Full list with world_m and yaw_deg: `london_road_signs_placement.json` -> `placements`.

## 5. Checks

- Re-import (`verify_road_signs.py`): 15/15 OK. Bounds exact, 0 inverted triangles,
  0 degenerate triangles, 0 missing textures, material slots OK, flat paint at local
  z = 0 facing +Z. Total 702 tris, max 92 tris per piece.
- Placement checks (`make_road_signs_placement.py`): 124 placements, counts match.
  Flat paint max lateral 2.40 m (0.05 m clear of the double yellow band), min lateral
  0.40 m (0.34 m clear of the centre dashes). 0 flat paint overlaps with the markings
  kit, the wear kit, the gully inlets or other new flat paint. Every pole sign corner
  is outside the kerb (lateral > 3.15 m). Minimum distance between solid pieces
  1.06 m (traffic island face on its bollard to the corner traffic light). All 32
  bollard faces sit on their host bollards at the exact offset.
- Previews: `docs/blender/preview_road_signs_junction_street.png` (street level,
  south arm of junction_nw looking north: 20 roundel, give-way sign, no-entry sign,
  one-way plate, keep-left bollard faces, cycle symbol, parking bay with wheelchair
  symbol, zebra, give-way triangles, signals, bollards, name plates),
  `docs/blender/preview_road_signs_grid.png` (top-down, full 2 x 2 grid with all
  signs, markings and wear), `docs/blender/preview_road_signs_junction_top.png`
  (extra: top-down of junction_nw).

## 6. Chat 10 import steps

1. Import the 15 FBX from `assets/blender/exports/unreal/roads/signs/` into
   `/Game/Roads/Signs/`. Use the road kit import settings. Pole signs keep their one
   simple collision box; flat paint and bollard faces need no collision.
2. Create 2 material instances:
   - `MI_London_RoadSigns` from `M_london_road_signs`: base color, normal, roughness,
     metalness from `road_signs_*.png`. Opaque.
   - `MI_London_RoadSignsPaint` from `M_london_road_signs_paint`: same maps from
     `road_signs_paint_*.png`, alpha channel to Opacity Mask (Masked, clip 0.33) or
     to Opacity (Translucent). Two-sided.
   Assign them to the slots `M_london_road_signs` and `M_london_road_signs_paint`.
3. Place the 124 actors from `docs/pipeline/london_road_signs_placement.json`:
   `world_m` = actor location, `yaw_deg` = actor yaw about Z. Keep the listed z values.
4. Check the bollard faces against the existing bollards: they sit 0.125 m (keep-left)
   or 0.075 m (striped) in front of the bollard centre, at z 0.77 or 0.85, with the
   bollard yaw. If a bollard moves, move its face by the same amount.
5. Optional: the blank speed signs on the outer straights are placeholders. Edit the
   blank tile or swap the mesh for `Speed20` / `Speed30` as needed.
