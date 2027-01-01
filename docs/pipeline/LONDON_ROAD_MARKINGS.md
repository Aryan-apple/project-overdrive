# London road markings and traffic signage v1 (Unreal 4.27.2)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Handover for Chat 10. Blender only. No Unreal import was done. Protected files
(street placement, facades, landmarks, vehicles, story buildings, Story Bible,
characters, bank props, Roblox files) are untouched.

## 1. What was built

11 pieces, 680 triangles in total. Exports: `assets/blender/exports/unreal/roads/signage/`.
Manifest: `assets/blender/exports/unreal/roads/signage/unreal_road_signage_manifest.json`.
Placement: `docs/pipeline/london_road_markings_placement.json` (148 placements).

### Flat road markings (paint plane local z = 0, pivot centre, place at world z = 0.152)

| Asset | Size X x Y (m) | Tris | Slot | Notes |
| --- | --- | ---: | --- | --- |
| `SM_London_RoadMarking_Zebra` | 4.80 x 3.00 | 12 | `M_london_road_marking` | 6 white stripes 0.40 m wide, 0.48 m gaps, 3.0 m long along local Y |
| `SM_London_RoadMarking_StopLine` | 4.80 x 0.40 | 4 | `M_london_road_marking` | two segments, 0.16 m gap over the centre dashes |
| `SM_London_RoadMarking_GiveWayLine` | 4.80 x 0.70 | 24 | `M_london_road_marking` | double broken line: 2 rows x 6 dashes 0.55 x 0.20 m, 0.30 m gaps |
| `SM_London_RoadMarking_GiveWayTriangles` | 4.55 x 0.95 | 6 | `M_london_road_marking` | 6 white triangles 0.55 x 0.95 m, apex toward traffic (+Y) |
| `SM_London_RoadMarking_BusLane` | 2.20 x 1.40 | 2 | `M_london_road_bus_lane` | "BUS LANE" white text on asphalt-matched plate, no alpha |

### Solid signage (base z = 0, pivot base centre, front face local +Y, place at world z = 0.30)

| Asset | Size X x Y x Z (m) | Tris | Collision box (m) | Notes |
| --- | --- | ---: | --- | --- |
| `SM_London_Sign_TrafficLight` | 0.40 x 0.59 x 3.70 | 212 | 0.44 x 0.62 x 3.70 | UK 3-lamp head, white border, 3 visors, grey pole, yellow push-button box |
| `SM_London_Sign_BelishaBeacon` | 0.38 x 0.38 x 3.38 | 124 | 0.38 x 0.38 x 3.38 | black/white striped pole, amber globe |
| `SM_London_Sign_StreetNamePlate` | 0.90 x 0.16 x 1.46 | 56 | 0.94 x 0.20 x 1.46 | blank white enamel plate, black border, grey post |
| `SM_London_Sign_BusStopFlag` | 0.46 x 0.16 x 2.85 | 56 | 0.50 x 0.20 x 2.85 | white flag with red roundel, double sided, grey pole |
| `SM_London_Sign_BollardStriped` | 0.20 x 0.20 x 1.02 | 64 | 0.22 x 0.22 x 1.02 | black and white striped bollard |
| `SM_London_Sign_BollardKeepLeft` | 0.28 x 0.28 x 0.90 | 120 | 0.30 x 0.30 x 0.90 | blue bollard, white arrow front and back, reflective band |

All solid pieces use `M_london_road_signage`. The street name plate front face uses
`M_london_road_nameplate` (blank, swappable). Flat markings have no collision box.

## 2. Material slots and textures

Textures are in `assets/blender/textures/city/`.

| Slot | Status | PNG set | Used by |
| --- | --- | --- | --- |
| `M_london_road_marking` | existing (road kit v2) | `road_marking_*.png` | zebra, stop line, give-way line, triangles |
| `M_london_road_signage` | new | `road_signage_*.png` (1024 x 1024, 4 x 4 atlas) | all 6 solid sign pieces |
| `M_london_road_bus_lane` | new | `road_bus_lane_*.png` (1024 x 512) | BUS LANE decal |
| `M_london_road_nameplate` | new | `road_nameplate_*.png` (512 x 128) | street name plate front face |

- Atlas tiles (col, row), row 0 = top: row 0 housing black, pole grey, enamel white,
  black; row 1 red lens, amber lens, green lens, amber globe; row 2 beacon stripes,
  bollard stripes, keep-left arrow, reflective white; row 3 dark metal, bus flag,
  push button, blue.
- Lamp lenses and the amber globe can use an emissive material instance in Unreal.
- Street names: edit `road_nameplate_color.png` or swap the material instance on the
  plate face. Keep the black border and the 4:1 size. Front face UV = full 0..1.

## 3. Placement rules

- Flat markings: world z = 0.152. Local Y runs along the road, local X across the road.
  BUS LANE: local +Y = direction of travel; place in the nearside lane centre.
- Solid signage: world z = 0.30 (kerb / pavement top of road kit v2). Front face =
  local +Y: yaw 0 north, 90 west, 180 south, 270 east.
- If Unreal pavements still have top z = 0.15 (legacy street placement), lower every
  solid signage actor by 0.15 m (place at z = 0.15). Flat markings stay at z = 0.152.
- No flat marking overlaps baked paint. Baked double yellow bands sit at 2.45..2.60 and
  2.75..2.90 m from the road centre; baked centre dashes sit at |x| <= 0.06 m. All new
  flat paint stays inside |lateral| <= 2.40 m and leaves the centre band free (zebra
  stripes, give-way dashes and triangles have a gap at the centre; the stop line has a
  0.16 m gap; BUS LANE sits at 0.15..2.35 m in the lane). No z-fighting.

## 4. Placements (148)

| Group | Count | Where |
| --- | ---: | --- |
| Zebra crossing | 16 | one on each arm of each junction, 14.0 m from the junction centre |
| Belisha beacon | 32 | 2 per zebra, on both pavements 3.50 m from the road centre |
| Stop line | 8 | east-west arms (Quay, Gantry), 8.4 m from the junction centre |
| Give-way line | 8 | north-south arms (Engine, Siding), 8.5 m from the junction centre |
| Give-way triangles | 8 | north-south arms, 10.0 m from the junction centre |
| Traffic light | 16 | 4 per junction, pavement corners at +/-4.2 m on each axis |
| Street name plate | 16 | 4 per junction, pavement corners at +/-5.5 m on each axis |
| Striped bollard | 16 | 1 per junction corner, 5.0 m along the road, 3.6 m from the road centre |
| Keep-left bollard | 16 | 1 per junction corner, 3.6 m from the road centre, 5.0 m along the road |
| BUS LANE decal | 8 | 2 per road (one each direction), nearside lane centre at 48 m on the outer straights |
| Bus stop flag | 4 | 1 per road, nearside pavement at 52 m, facing approaching buses |

- Traffic lights: NE corner yaw 0 (serves southbound traffic), NW yaw 90 (eastbound),
  SW yaw 180 (northbound), SE yaw 270 (westbound).
- Name plates face diagonally outward: NE 315, NW 45, SW 135, SE 225.
- Every junction has 4 zebras, 8 beacons, 2 stop lines, 2 give-way lines, 2 triangle
  sets, 4 traffic lights, 4 name plates, 4 striped bollards and 4 keep-left bollards.
- Full list with world_m and yaw_deg: `london_road_markings_placement.json` -> `placements`.

## 5. Checks

- Re-import (`verify_road_signage.py`): 11/11 OK. Bounds exact, 0 inverted triangles,
  0 degenerate triangles, 0 missing textures, material slots OK, flat paint at local
  z = 0 facing up. Total 680 tris.
- Placement checks: 148 placements, counts match, flat paint max lateral 2.40 m
  (0.05 m clear of the double yellow band), solid pieces min lateral 3.27 m (outside
  the kerb outer edge 3.15 m), minimum distance between solid pieces 1.00 m, 0 flat
  paint overlaps, per-arm paint intervals clear.
- Previews: `docs/blender/preview_road_markings_junction_top.png` (top-down, junction NW),
  `docs/blender/preview_road_markings_junction_street.png` (street level, junction NW),
  `docs/blender/preview_road_markings_grid.png` (top-down, full 2 x 2 grid).
