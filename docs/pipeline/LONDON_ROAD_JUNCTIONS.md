# London road junctions v2 (Unreal 4.27.2)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Handover for Chat 10. No Unreal import was done. Street placement, facades,
landmarks, vehicles, story buildings, Story Bible, characters, bank props and
Roblox files are untouched.

## 1. Audit found (old road set)

Source: `docs/pipeline/london_road_audit.json` (tools/blender/audit_roads.py).

- Grid: 9 blocks, 26 m footprint, 50 m pitch. Road corridors at x/y = +/-23.52 m,
  6.0 m wide, 168 m long (-84..+84), 4 crossroads at (+/-23.52, +/-23.52).
- Manifest strip `world_m` is wrong: 0 of 36 strips land on the +/-23.52 m corridors.
  As written they form one cross through the origin (x=0 / y=0, -168..168) and cut
  936 m2 through 5 blocks (N, C, S, W, E). `road_groups[].centre_m` is correct.
- Old strips on the true corridors cross at all 4 junctions: 4 x 36 m2 = 144 m2 of
  double asphalt at z=0.15 (z-fight). No single junction mesh.
- Old Road_Corner slab is a quarter disk around (3,3). The Kerb_Corner arc is around
  (5,5). They do not match: asphalt spills up to 1.172 m past the kerb, 2.283 m2 per
  corner, 36.53 m2 over 16 corners.
- Kerb breaks: 16 quarter arcs = 48.4 m against 1184 m of kerb line needed.
  1135.6 m missing (95.9%); 16 open kerb ends; no straight kerbs.
- Markings: box junction at 1 of 4 junctions planned, 2 cm off centre. Double yellow
  6 m against 1184 m needed (0.5%). No baked markings on any strip.
- Snap: no world snap offsets for corners or junctions. Corner snap text says (3,3),
  true bbox centre is (4,4): 1.0 m error on each axis.
- Strip quality: 254-326 triangles per 18.667 m slice, UV cuts every strip, no kerbs.

## 2. New pieces (assets/blender/exports/unreal/roads/)

| Asset | Size X x Y x Z (m) | Tris | Pivot | Notes |
| --- | --- | ---: | --- | --- |
| `SM_London_Road_Junction4` | 14.00 x 14.00 x 0.30 | 852 | crossing centre | 4 arms, 4 rounded kerb corners r=2.0, box junction, double yellows |
| `SM_London_Road_Junction3` | 14.00 x 10.15 x 0.30 | 476 | junction centre | T: arms +X, -X, -Y; closed kerb +Y; 2 rounded corners; box junction |
| `SM_London_Road_Straight_33_04` | 6.30 x 33.04 x 0.30 | 60 | piece centre | 6.0 m carriageway + 0.15 m kerb each side; double yellows; white centre dashes |
| `SM_London_Road_Straight_53_48` | 6.30 x 53.48 x 0.30 | 70 | piece centre | same, outer straight to the +/-84 m road end |

- Road slab: z 0..0.15, road surface z=0.15. Kerb upstand: z 0.15..0.30. Paint z=0.152.
- Straights: local long axis Y. Yaw 0 = north-south, yaw 90 = east-west.
- Junction arm seams: 7.0 m from centre. Straights butt at seams, 0 gap, 0 overlap.
- Slots: `M_london_road_asphalt`, `M_london_street_kerb_512`, `M_london_road_marking`.
- New textures (assets/blender/textures/city/): `road_marking_color.png`,
  `road_marking_normal.png`, `road_marking_roughness.png`, `road_marking_metalness.png`.
  Chat 10 needs one material instance `M_london_road_marking` from these maps.
- Export: binary FBX, FBX_SCALE_NONE, apply_unit_scale=True, bake_space_transform=True,
  metres, mesh only, axis -Y / Z (same as existing road exports).

## 3. Snap offsets and placements

Junction4 (yaw 0, z=0):

| Crossroad | world_m |
| --- | --- |
| Quay x Engine | (-23.52, 23.52, 0) |
| Quay x Siding | (23.52, 23.52, 0) |
| Gantry x Engine | (-23.52, -23.52, 0) |
| Gantry x Siding | (23.52, -23.52, 0) |

Straights (z=0):

| Asset | world_m | Yaw |
| --- | --- | ---: |
| Straight_53_48 | (-57.26, 23.52), (57.26, 23.52), (-57.26, -23.52), (57.26, -23.52) | 90 |
| Straight_33_04 | (0, 23.52), (0, -23.52) | 90 |
| Straight_53_48 | (-23.52, -57.26), (-23.52, 57.26), (23.52, -57.26), (23.52, 57.26) | 0 |
| Straight_33_04 | (-23.52, 0), (23.52, 0) | 0 |

Full JSON: `unreal_road_manifest.json` -> `junction_kit_v2.placements`.

T-junction rule: place origin on the T crossing centre. Yaw 0 stem -Y, 90 stem +X,
180 stem +Y, 270 stem -X. Closed kerb side is opposite the stem. 0 T-junctions are
needed on the current 2 x 2 grid; the piece is ready for side roads.

## 4. Collision

One simple box per actor, 0.15 m tall (z 0..0.15), footprint = piece bounding box.
Boxes butt at seams; no gaps. Kerb upstand (z 0.15..0.30) is visual only.

| Piece | Box (m) |
| --- | --- |
| Junction4 | 14.00 x 14.00 x 0.15 |
| Junction3 | 14.00 x 10.15 x 0.15 |
| Straight_33_04 | 6.30 x 33.04 x 0.15 |
| Straight_53_48 | 6.30 x 53.48 x 0.15 |

## 5. Chat 10 swap

Remove:

- 36 old strip actors (Gantry_00..08, Quay_00..08, Engine_00..08, Siding_00..08).
- Old corners: 8 actors per junction (4 road corners + 4 kerb corners) x 4 junctions
  = 32. Total remove = 68. If corners were placed at one junction only: 36 + 8 = 44.
- Old markings on the new road tiles: SM_London_Road_MarkingBoxJunction and the
  SM_London_Road_MarkingDoubleYellow pieces (baked into the new mesh now). Remove or
  move any ZebraRun / StopLine / GiveWay / BusStopBox that lies inside a 14 x 14 m
  junction square or on the new double yellow bands. These are not in the 68 / 44.

Place: 16 actors = 4 Junction4 + 4 Straight_33_04 + 8 Straight_53_48. 0 Junction3.
Coverage: 4 roads x 168 m = 672 m (112 m junction arms + 132.16 m middle + 427.84 m outer).

## 6. Checks

- Re-import (`verify_road_junctions.py`): 4/4 OK. Bounds exact, 0 inverted triangles,
  0 degenerate triangles, 0 missing textures, material slots OK, seam width 6.30 m at
  every arm, asphalt top area matches the design (135.4852 / 109.7426 / 198.24 / 320.88 m2).
- Preview: `docs/blender/preview_road_crossroads.png` (crossroads, top-down).
  Grid: `docs/blender/preview_road_grid.png` (all 16 placements, top-down).
