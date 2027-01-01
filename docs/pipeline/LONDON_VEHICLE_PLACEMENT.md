# London vehicle placement

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

17 vehicles placed. Total tri budget 428,364 (LOD1 for near traffic, low-poly/LOD2 for distance).

## Groups
- Hero car: TrackDayCoupe LOD1 parked on the kerb outside Daniel's garage (block W).
- Black cabs: 3 BlackSuvCab LOD1 in lanes on the main roads.
- Red double-decker buses: 2 DoubleDeckerBus LOD1 parked at kerb stops near BusStop props (north and south roads).
- Background cars: 8 parked on kerbs (ExecutiveSedan, ElectricTaxi, SuperSaloon LOD1).
- Distance traffic: 3 low-poly cars (Sedan01, Taxi01, CityBus01) in far lanes.

## Rules
- All vehicles at z = 0.15 m on the road surface.
- UK drives on the left; lanes chosen accordingly.
- Kept clear of junctions, zebra crossings, yellow lines and the tube bay.
- Wheels sit on the road using origin_height_m and wheel_radius_m from the manifest.
- Manifest does not state drive side (left/right hand drive); not recorded.

## Ground level
- z = 0.15 m for all vehicles (road surface).

## Story vehicles (added)

6 vehicles added for story yards/forecourts. First 17 entries untouched.

- Police Impound (84,84,0), yaw 180: 3 cars in painted bays — Sedan01 (low-poly, 2,564 tris), SuperSaloon LOD2 (9,995 tris), TrackDayCoupe LOD2 (9,998 tris). Bay positions approximated at local x=-5,0,5; y=+2 (back half), clear of gate approach.
- DockWarehouse (0,93,0), yaw 0: CityBus01 low-poly (3,093 tris) at (8, 103.5, 0.15), clear of 6.2x4.5 bay opening.
- Adrian's yard (-84,-84,0), yaw 180: Sedan01 low-poly (2,564 tris) at (-84, -86, 0.15), clear of gate/shed/gate-hut doors.
- Half Light bar (block N): ExecutiveSedan LOD1 (29,994 tris) at (-8, -33, 0.15) on kerb.

Added tris: 58,208. Total vehicles: 23.
