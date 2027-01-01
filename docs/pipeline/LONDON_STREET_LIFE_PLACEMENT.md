# London street-life placement (Unreal 4.27.2)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

About 87 detail pieces placed on the map grid. Positions in world metres (x, y, z), yaw in degrees. Clear of junctions where cars turn, zebra crossings, yellow lines, tube bay, the 3 doors, signs, building gaps, river (0,-150,0), dock warehouse (0,93,0), rail yard (89,0,0), impound (84,84,0), Adrian's yard (-84,-84,0).

## Groups
- Junction: 8 traffic lights (4 junctions, 2 per junction), 4 ped push boxes, 4 Belisha beacons.
- Bus: 1 bus shelter + 1 flag at CityBus01 stop kerb.
- Kerbs: 12 litter bins, 8 bollards, 3 bike racks, 3 newspaper boxes, 10 ped barrier segments.
- Pavement: 4 benches, 3 parked bicycles.
- Canon corners: 1 pillar post box near bar, 1 phone box near garage.
- Roadworks set: 4 cones, 2 barriers, 1 skip, 1 crate stack, 1 sandwich board on one side street.
- Road: 4 manhole covers, 2 steam vents.
- Bar front: 3 flower baskets.
- Walls: 4 blank posters.
- Roofs: 2 TV aerial masts.

Total: 87 pieces. Source: `docs/pipeline/london_street_life_placement.json`.
Manifest: `assets/blender/exports/unreal/detail/unreal_detail_manifest.json`.
