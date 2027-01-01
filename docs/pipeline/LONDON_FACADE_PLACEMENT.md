# London facade placement plan (Unreal 4.27.2)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Planning document only. No mesh, block, Story Bible, character or prop is changed. No Unreal import.

## 1. Source data

- `assets/blender/exports/unreal/unreal_blocks_manifest.json` (9 blocks, faces, heights).
- `docs/pipeline/LONDON_STREET_PLACEMENT.md` (street-facing roads and sides).
- `assets/blender/exports/unreal/facade/unreal_facade_manifest.json` (8 pieces).

## 2. Rules used

- Only street-facing walls are dressed (ring_sides from the block manifest).
- Block-local space, origin at block base centre, metres. Rotation in degrees (yaw about Z).
- Bay spacing 3.25 m along the wall. 8 bays per 26 m wall.
- Cornice along the top of each street-facing wall (8 per side).
- WindowLarge on upper storeys, skip ground floor, every other storey row, in the bay grid. WindowSmall where a wall is broken by a door or the wall is narrow.
- ShopFascia along ground floor at shop height. Awning on every other bay where it fits.
- Drainpipe at wall ends and middle bays.
- DoorSurround at existing doors only where it fits (pub door 1.3 m fits; garage door 2.0 m does not).
- Chimney at the roof edge on each side (2 per side), only where the flat roof allows.

## 3. Existing windows and doors in the block source

The block textures already paint windows and doors on the facade. The new pieces are 3D details that mount on top. Where a new piece sits over a painted window, Chat 10 should either snap the piece to the painted window centre or hide the painted window in that bay. Door bays on block N (pub, +X face, centre y -9.92, 1.3 x 2.4 m) and block W (garage, -X face, centre y 3.08, 2.0 x 2.4 m) are kept clear of ShopFascia and Awning; DoorSurround is used only at the pub door because the garage opening (2.0 m) is wider than the DoorSurround clear opening (1.3 m).

## 4. Counts

Total placements: 676.

| Piece | Count |
| --- | --- |
| WindowLarge | 300 |
| Cornice | 120 |
| ShopFascia | 118 |
| Awning | 59 |
| Drainpipe | 45 |
| Chimney | 30 |
| WindowSmall | 4 |

Per block: NW 130, N 41, NE 82, W 38, C 98, E 82, SW 82, S 41, SE 82.

## 5. Skipped

- Tube pieces have no canon home (unplaced).
- DoorSurround skipped on the garage door (opening too wide).
- ShopFascia and Awning skipped on door bays.
- WindowSmall used only near the two doors (4 pieces).
- Chimneys only on flat roofs (all blocks are flat-topped, so all sides get them).

## 6. Problem

The block textures already contain windows, so the new 3D pieces overlap painted windows. Chat 10 must snap pieces to painted window centres or remove the painted window in that bay. No other problem found.

## 7. Output

- `docs/pipeline/london_facade_placement.json` (machine-readable, positions in metres, yaw in degrees, 676 placements).
- `docs/pipeline/LONDON_FACADE_PLACEMENT.md` (this file).
PYEOF
echo written
## 8. Painted windows vs plain textures

The block GLB UV maps 1:1 to metres (u 0-1 = 26 m wall width; v 0-1 = storey height). Glass geometry on the blocks shows the real window bays. Seven street-facing walls have a clean painted window grid: glass bays at along -4, -2, 2 and 4 m, a 2.0 m pitch, repeated every storey at the 3.776 m storey height. On those walls WindowLarge and WindowSmall snap to those centres and cover the painted opening. The other eight street-facing walls (dense glass curtain walls and walls with only sparse or top-storey glass) have no clean painted window grid; they need a plain texture before the 3D windows mount. Those walls get London stock brick where they are terrace-style and white stucco where they are Georgian-style fronts. Research is downloading Poly Haven Yellow Brick and White Stucco 2K into assets/blender/library/external/; do not download anything else and do not edit the block textures. Shopfronts, fascias, awnings, cornices, drainpipes and chimneys stay as placed, clear of doors. No mesh, block, texture, Story Bible, character, bank prop or Roblox export was changed, and nothing was imported into Unreal.

Snap walls (7): NW_N, N_N, NE_N, C_N, SW_S, S_S, SE_S.
Plain-texture walls (8): NW_W, W_W, E_E, NE_E, SW_W, SE_E, E_S, C_W.

### Plain wall textures (Unreal-ready sets)

Built in `assets/blender/textures/unreal/walls/` (8 PNGs per set, 2048 x 2048). Colour is sRGB; normal, roughness and AO are linear. Normal maps are DirectX (green channel flipped from the OpenGL source). Source files untouched. Licence: Poly Haven CC0.

- London stock brick: `london_wall_brick_color_2048.png`, `..._normal_2048.png`, `..._roughness_2048.png`, `..._ao_2048.png`. Tile 2.0 m x 2.0 m. Brick colour slightly desaturated and darkened with a cool soot tint.
- White stucco: `london_wall_stucco_color_2048.png`, `..._normal_2048.png`, `..._roughness_2048.png`, `..._ao_2048.png`. Tile 3.0 m x 3.0 m.

Tile counts (block UV is 1:1 to metres; U = 26 / tile, V = storey height / tile):
- Brick walls (NW_W, W_W, E_E): 13.0 x 1.69 (NW) or 13.0 x 1.89 (W, E) tiles.
- Stucco walls (NE_E, SW_W, SE_E, E_S, C_W): 8.67 x 1.26 tiles, except C_W at 8.67 x 1.18.

Manifest: `assets/blender/textures/unreal/walls/unreal_wall_textures_manifest.json`.

## 9. External pieces folded in

External FBX pieces from `assets/blender/exports/unreal/external/` were swapped into the plan where they fit better than the simple kit pieces. Total placements: 686 (under 800).

Swaps:
- SashWindow (72): replaced WindowLarge on upper storeys of the 7 snap walls where the painted opening is tall and narrow.
- BayWindow (50): replaced WindowLarge on upper storeys of the 8 plain walls for variety.
- AwningExt (29): replaced every other Awning with the striped awning over shop fronts.
- BrickChimneyStack (10) + ChimneyPots (10): replaced simple Chimney on the roof edges of the brick blocks (NW, W, E).

Left out: SM_London_Ext_ModularWallWindow and SM_London_Ext_ModularWallDoor do not fit cleanly on the dressed walls, so they are not placed. The thatched roof and shed roof are also left out.

Kept clear of the pub door on N, the garage door on W, the signs and the tube bay. The 3.25 m bay rhythm is unchanged.

## 10. Overlap fixes (this pass)

Overlaps found by Chat 10 on imported walls: drainpipes and brick chimney stacks
sat on top of facade windows and bay windows at the same wall span and storey.
Awning-over-fascia, cornice-over-chimney and chimney-pots-on-stack are kept
(intended).

Changes made (keep bay window / facade window, drop or move the clashing piece):
- Removed 12 Drainpipe placements that overlapped a WindowLarge, SashWindow or
  BayWindow at the same bay and storey (Drainpipe count 45 -> 33).
- Removed 4 BrickChimneyStack + 4 ChimneyPots placements that overlapped a window
  at the same bay (counts 10 -> 6 each).
- Added 3 AwningExt placements on canon shop walls that had an empty ground-floor
  bay: N (bar), E e (fish bar), E s (fish bar). AwningExt count 29 -> 32.

New total placements: 669 (was 686), still under 800. No change to doors, signs or
tube bay. Bay spacing 3.25 m unchanged. No mesh, block, texture or Story Bible
change.

## 11. Facade detail layout v002 and blocks v3 (2026-12-19)

This section replaces the old kit layout from sections 1 to 10 for Chat 10.

- New kit: 9 pieces in `assets/blender/exports/unreal/facade_detail/`
  (adds `Drainpipe` and `BrickBand` to the 7-piece kit).
- New blocks: 11 FBX in `assets/blender/exports/unreal/blocks_v3/` with 4.0 m wall
  sets (`assets/blender/textures/unreal/walls/large/`) and the fixed block C upper
  wall (old atlas wall slot removed, now plain portland).
- Placement: `docs/pipeline/london_facade_detail_placement.json` (v002), 1,325 pieces:
  390 BrickBand, 154 Drainpipe, 352 SashWindow, 69 SashWindowNarrow,
  215 StuccoWindowSurround, 24 DoorSurroundFanlight, 31 Shopfront,
  54 CorniceParapet, 36 ChimneyStack.
- Old kit placements (669, `london_facade_placement.json`) must be removed or hidden.
- Rules: blank faces only (27 faces); 9 ring faces keep their painted facade slots;
  pub fronts on block N stay clear; story buildings get nothing.
- Handover: `docs/pipeline/LONDON_FACADE_DETAIL.md`.
