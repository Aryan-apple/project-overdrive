# London rooftop and wall detail placement

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Building-side life detail for the 9 London blocks. Each entry is in block-local metres (origin at block base centre, z=0). This file goes with `london_rooftop_detail_placement.json`.

## Files and inputs

- Placement JSON: `docs/pipeline/london_rooftop_detail_placement.json`
- Blocks and map grid: `assets/blender/exports/unreal/unreal_blocks_manifest.json` (26 m blocks, 24 m streets, 50 m grid pitch).
- Windows, doors and facade parts checked: `docs/pipeline/london_facade_placement.json` and block `door_cut` data.
- Kit: `assets/blender/exports/unreal/detail/` (`SM_London_Detail_*.fbx`, 10 detail texture PNGs, `unreal_detail_manifest.json`, merged with Chat 7's 24 street-clutter entries).

## Counts

| Group | Pieces placed | Notes |
| --- | ---: | --- |
| Rooftop clutter | 73 | 7-9 pieces per block (NW 9, N 9, NE 7, W 8, C 9, E 8, SW 7, S 9, SE 7) |
| Fire escapes | 8 | 4 two-storey + 4 three-storey on 8 plain brick/stucco street walls |
| Drainpipes | 24 | Corner pipes: 5-storey x18, 7-storey x3, 10-storey x3 |
| Wall lamps | 3 | One above each of the 3 doors (N pub, W garage, E shop) |
| Meter boxes | 8 | One on each plain wall, base z=2.80 m |
| Blank sign brackets | 6 | Plain walls, mount z=9.75 m, no text |
| **Total placements** | **122** | 15 kit pieces, 5868 triangles total |

## Rooftops

| Block | Storeys | Ridge | Peak z (m) | Slope | Pieces | Min edge clear (m) | Min ridge clear (m) | Min piece gap (m) |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| NW | 10 | X | 32.02 | 8.62 deg | 9 | 4.05 | 1.66 | 3.04 |
| N | 5 | X | 17.02 | 8.69 deg | 9 | 4.02 | 1.66 | 2.51 |
| NE | 5 | X | 17.02 | 8.69 deg | 7 | 4.31 | 1.86 | 1.87 |
| W | 5 | Y | 17.02 | 8.69 deg | 8 | 4.31 | 1.66 | 3.43 |
| C | 7 | X | 23.02 | 8.62 deg | 9 | 3.86 | 1.66 | 2.54 |
| E | 5 | Y | 17.02 | 8.69 deg | 8 | 4.03 | 1.66 | 3.43 |
| SW | 5 | X | 17.02 | 8.69 deg | 7 | 3.86 | 1.66 | 3.29 |
| S | 5 | X | 17.02 | 8.69 deg | 9 | 3.65 | 1.66 | 1.91 |
| SE | 5 | X | 17.02 | 8.69 deg | 7 | 4.27 | 1.66 | 3.03 |

Pieces sit on the slope, tilted flush, yaw 0, kept clear of the central ridge strip and inside the roof bounds. The 7 kit pieces: water tank (9), AC condenser (16), twin vent (8), chimney flue (12), roof hatch (9), aerial mast (9), satellite dish (10).

## Fire escapes

| Wall | Storeys | Bay | Along (m) | Base z (m) | Windows on wall | Min window gap (m) | Bay side margin (m) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| NW_W | 3 | 2 | -8.125 | 3.80 | 40 | 0.430 | 0.133 |
| NE_E | 2 | 6 | 4.875 | 3.80 | 16 | 0.050 | 0.133 |
| W_W | 3 | 2 | -8.125 | 3.80 | 16 | 0.430 | 0.133 |
| C_W | 2 | 7 | 8.125 | 3.80 | 24 | 0.430 | 0.133 |
| E_E | 2 | 7 | 8.125 | 3.80 | 16 | 0.430 | 0.133 |
| E_S | 3 | 6 | 4.875 | 3.80 | 16 | 0.050 | 0.133 |
| SW_W | 2 | 3 | -4.875 | 3.80 | 16 | 0.050 | 0.133 |
| SE_E | 3 | 7 | 8.125 | 3.80 | 16 | 0.418 | 0.133 |

## Wall furniture

**Wall lamps above the 3 doors**

| Block | Wall | Door | Mount z (m) | Lamp bottom z (m) | Door top z (m) | Clearance (m) |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| N | N_E | pub | 3.35 | 3.025 | 2.60 | 0.425 |
| W | W_W | garage | 3.45 | 3.125 | 2.60 | 0.525 |
| E | E_E | shop | 3.30 | 2.975 | 2.50 | 0.475 |

**Corner drainpipes (24)**  
NW 3, N 2, NE 3, W 2, C 3, E 3, SW 3, S 2, SE 3. Heights: 18.50 m (5-storey), 24.50 m (C, 7-storey), 33.50 m (NW, 10-storey). Pipe centre is 0.33 m off the wall. Hopper tops stop 0.078 m under cornice bottoms; shaft clears the shop fascia band by >=0.023 m.

**Meter boxes:** NW_W, NE_E, W_W, C_W, E_E, E_S, SW_W, SE_E at bay centres (4.875 or 1.625 m), base z=2.80 m, top z=3.80 m. Minimum window gap 0.361 m; minimum facade gap 0.212 m.

**Blank sign brackets:** NW_W, NE_E, W_W, C_W, E_E, SW_W at bay +/-8.125 m, mount z=9.75 m, board z=9.12-9.60 m. No text. Minimum window gap 1.359 m; minimum facade gap 3.075 m.

## Checks (all passed)

- Rooftop: 9/9 blocks have 7-9 pieces (73 total); all inside bounds with min edge clearance 3.65 m; clear of the ridge by >=1.66 m; min piece gap 1.87 m; overlaps: 0 piece-piece, 0 with facade/roof-edge parts.
- Fire escapes: 8/8 on plain brick/stucco street-facing walls; 160 window placements checked, 0 overlaps; min part-to-window gap 0.050 m; 0 overlaps with other facade parts or door clear boxes; bay fit margin 0.133 m each side.
- Drainpipes: 24 corner pipes; 480 window placements checked on their walls, 0 overlaps; 0 facade or door overlaps; min facade gap 0.023 m.
- Wall lamps: 3/3 above the 3 doors; min door-head clearance 0.425 m; 0 window/facade/door overlaps.
- Meter boxes: 8; 0 overlaps with windows, facade parts or doors; min window gap 0.361 m.
- Sign brackets: 6 blank brackets; 0 overlaps with windows, facade parts or doors; min window gap 1.359 m.
- Cross-piece: 0 overlaps between new wall pieces on the same block; total existing facade/window overlaps 0; total door clear box overlaps 0.
- Re-import (from `unreal_detail_manifest.json`): 15/15 pieces OK, 0 inverted triangles, 0 winding mismatches, 0 degenerate triangles, max bounds delta 0.000003 m; 5868 triangles total.

## Clear rules and problems

- Door bays: N pub door, W garage door and E shop door have only the lamp above the head. Door clear boxes from the block manifest stay free.
- Signs and tube bay: TubeBay, TubeEntrance and TubeSign are unplaced in `london_street_placement.json`, so no tube bay or street sign coordinates exist. No street-level or pavement footprint is added; all wall pieces are on walls at z>=2.8 m except corner drainpipes against the wall.
- Every plain-wall bay has window placements (0 window-free bays), so fire escapes stand 0.90 m off the wall (0.05 m clear of the deepest window) and use edge brackets only.
- Shared `detail/` folder: Chat 7's 24 street-clutter FBX files and manifest entries were kept unchanged. The new rooftop TV mast is `SM_London_Detail_AerialMast` because `SM_London_Detail_TVAerial` already existed in their kit.
- Not imported into Unreal. Existing blocks, facade kit, wall textures, landmarks, vehicles, story buildings, Story Bible, characters, bank props and Roblox files were not changed.
