# London street placement plan (Unreal 4.27.2)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Planning document only. No asset, Story Bible or Unreal project is changed.

## 1. Sources used

- Story Bible (`STORY_BIBLE.md`) sections 5, 6, 10, 11, 15.
- Mission design (`MISSION_DESIGN.md`) mission list, places.
- Street furniture manifest: `assets/blender/exports/unreal/street/unreal_export_manifest.json` (24 pieces).
- Road manifest: `assets/blender/exports/unreal/roads/unreal_road_manifest.json` (4 roads, 36 strips, 4 junctions).
- Lamp snap notes: `street_lighting` block in the street furniture manifest.
- City manifest: `assets/blender/exports/roblox/city/city_manifest.json` (9 blocks, 4 roads).

## 2. Story locations that exist in the bible (London only)

| Location | Story source | Area on the grid |
| --- | --- | --- |
| The Half Light bar | Story Bible 6, L-01. Elias works there. Nathan works there. "fictional corner of north London". | North, top row (N block). |
| Old film set (Docklands) | Prologue, L-01 (now a building site), L-05. Night, rain, warehouse, docks. | East, right column (E/NE/SE blocks). |
| Disused rail yard and dock circuit | L-02. Ten drivers, race. | East, docks (E/SE blocks). |
| Daniel's garage | L-04. Crew meets, first customisation, time trial. | West/central (W or C block). Location not fixed in the bible. |
| Adrian's yard | L-08. Meeting with Adrian, escape. | East/industrial (E/SE block). |
| Canary Wharf | L-07. Towers, underground service road, tunnels, escape at heat 3. | East (E/SE block). |
| Police impound lot | L-06. File car, tail to Camden. | North (N/NW block). |
| West London to the City | L-03. Delivery route across London. | West road to centre. |
| Camden | L-06. Tail ends here. | North (NW/N block). |
| Docks / docklands | L-02, L-05, prologue. | East (E/SE block). |

The bible does not name a tube station, a garage address, a street name or a building name beyond those above. No place is invented below.

## 3. The real grid (metres, from the manifests)

- 9 blocks, centres at (+/-50, +/-50) m (NW at -50,-50 ... SE at +50,+50). Note: the city manifest lists block "nw" at (-50,-50); in this document NW means the block at (-50,+50) in world coordinates (north-west). Block names follow the manifest; positions below use world x (east) and y (north).
- 4 roads (corridors), each 6.0 m wide, 168.0 m long, 0.15 m high, 9 strips of 18.667 m:
  - Quay road: centre (0, +23.52), runs east-west.
  - Gantry road: centre (0, -23.52), runs east-west.
  - Engine road: centre (-23.52, 0), runs north-south.
  - Siding road: centre (+23.52, 0), runs north-south.
- 4 intersections (crossroads) at (+/-23.52, +/-23.52). Corner road and kerb pieces snap there (kerb radius 2.0 m).
- Road surface at z = 0.15 m. Pavement top at z = 0.15 m. Kerb height 0.15 m.
- Pavement centre is about 4.0 m from the road centre line (north/south or east/west).

## 4. Placement table

Columns: piece (file name without .fbx), story location, position x,y,z (m), rotation (deg, about Z), why.

| Piece | Story location | x | y | z | Rot | Why |
| --- | --- | --- | --- | --- | --- | --- |
| SM_London_Street_BusStop | The Half Light, north road | -20.0 | 27.5 | 0.15 | 180 | Bus stop on the street in front of the bar where Elias works. |
| SM_London_Street_NamePlate | The Half Light corner, north road | -27.5 | 27.5 | 0.15 | 0 | Street name sign at the junction by the bar. |
| SM_London_Street_BrickWall | Old film set, docks | 27.5 | -20.0 | 0.15 | 90 | Boundary wall of the docklands set / rail yard. |
| SM_London_Kerb_GutterUnit | The Half Light street | -15.0 | 27.5 | 0.15 | 0 | Street detail in front of the bar. |
| SM_London_Kerb_KerbDropped | Daniel's garage entrance | -27.5 | -10.0 | 0.15 | 0 | Dropped kerb at the garage driveway (west/central). |
| SM_London_Kerb_MarkingCentre | The Half Light street | -20.0 | 20.5 | 0.15 | 0 | Kerb marking on the road in front of the bar. |
| SM_London_Kerb_MarkingDash | The Half Light street | -10.0 | 20.5 | 0.15 | 0 | Kerb marking along the same street. |
| SM_London_Kerb_MarkingZebra | The Half Light crossing | -20.0 | 20.5 | 0.15 | 0 | Pedestrian crossing by the bar. |
| SM_London_Kerb_MarkingStop | Half Light junction | -20.0 | 20.5 | 0.15 | 0 | Stop marking at the junction by the bar. |
| SM_London_Kerb_Manhole | Docks street | 23.5 | -20.0 | 0.15 | 0 | Road detail on the docks street. |
| SM_London_Kerb_Gully | Docks street | 23.5 | -10.0 | 0.15 | 0 | Road detail on the docks street. |
| SM_London_Kerb_Drain | Docks street | 27.5 | -20.0 | 0.15 | 0 | Road detail on the docks street. |
| SM_London_Kerb_Beacon | Docks crossing | 20.5 | -20.0 | 0.15 | 0 | Traffic beacon at a docks crossing. |
| SM_London_Kerb_TubeSign | (unplaced) | - | - | - | - | No named tube station in the bible. Candidate: Canary Wharf tunnels (L-07). |
| SM_London_Road_MarkingDoubleYellow | The Half Light front | -20.0 | 23.5 | 0.152 | 0 | No-parking line in front of the bar. |
| SM_London_Road_MarkingStopLine | Half Light junction | -20.0 | 23.5 | 0.152 | 90 | Stop line at the junction by the bar. |
| SM_London_Road_MarkingZebraRun | Half Light crossing | -20.0 | 23.5 | 0.152 | 90 | Zebra crossing by the bar. |
| SM_London_Road_MarkingGiveWay | Half Light side junction | -15.0 | 23.5 | 0.152 | 90 | Give way at a minor junction by the bar. |
| SM_London_Road_MarkingBoxJunction | Docks junction (SE) | 23.5 | -23.5 | 0.152 | 0 | Box junction at a busy docks junction. |
| SM_London_Road_MarkingBusStopBox | Half Light bus stop | -20.0 | 23.5 | 0.152 | 0 | Bus stop box at the bus stop in front of the bar. |
| SM_London_Street_TubeBay | (unplaced) | - | - | - | - | No named tube station in the bible. Candidate: Canary Wharf tunnels (L-07). |
| SM_London_Street_TubeEntrance | (unplaced) | - | - | - | - | No named tube station in the bible. Candidate: Canary Wharf tunnels (L-07). |
| SM_London_Street_LampModern | All main roads (repeat) | -20.0 | 27.5 | 0.15 | 180 | Representative position. See repeat rule below. |
| SM_London_Street_LampVictorian | The Half Light street | -30.0 | 27.5 | 0.15 | 180 | Period lamp on the street in front of the bar. |

## 5. Lamp repeat rule

- SM_London_Street_LampModern (8.0 m, modern streetlight, single material): one lamp per strip (every 18.667 m) on each of the four main roads (Quay, Gantry, Engine, Siding). Alternate sides: left pavement on strip 1, right pavement on strip 2, and so on. Base on pavement at z = 0.15 m. Arm reaches over the road. Lantern centre in local space: (0.0, 0.005, 7.476) m.
- SM_London_Street_LampVictorian (4.5 m, black iron, glass and warm bulb slots): short run of 3 lamps on the street in front of The Half Light bar only (north pavement of Quay road, x from -40 to -10), 18.667 m apart, same side. Base on pavement at z = 0.15 m. Lantern centre in local space: (0.15, 0.0, 4.25) m.
- Modern lamp on modern roads (docks, Canary Wharf, delivery route). Victorian lamp on the older north-London street by the bar. This matches the bible: London is grey and wet; the bar sits in an older corner of north London.

## 6. Summary

- Pieces with a canon home: 21 of 24.
- Unplaced (no canon home in the bible): 3 (SM_London_Kerb_TubeSign, SM_London_Street_TubeBay, SM_London_Street_TubeEntrance).
- Gaps in the kit for story locations: no Half Light bar building mesh, no Daniel's garage or Adrian's yard building mesh, no police impound or dock warehouse mesh, no rail-yard mesh, no named tube station. The city pack buildings cover generic blocks. The tube pieces and any garage or dock building are needed before those locations can be dressed.
- Modern lamp has one material only (no separate glass or bulb slot). The Victorian lamp has separate glass and bulb slots for emissive.
- Positions above are on the manifest grid. Chat 10 should snap to the nearest strip and intersection before final placement.
PYEOF
echo written