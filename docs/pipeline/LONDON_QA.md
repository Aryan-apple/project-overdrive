# London QA walkthrough

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Date: 2026-12-16
Scope: street-level walkthrough at 1.7 m eye height. All shots are 1280x720.

## Shots

- `assets/reviews/unreal/walk_01_half_light.png` - outside The Half Light bar, pub front and sign.
- `assets/reviews/unreal/walk_02_garage.png` - inside Daniel's garage, interior and doorway.
- `assets/reviews/unreal/walk_03_main_street.png` - main street toward the City skyline.
- `assets/reviews/unreal/walk_04_river.png` - river bank with Big Ben, Westminster and skyline.
- `assets/reviews/unreal/walk_05_docks.png` - dock warehouse and docks forecourt.
- `assets/reviews/unreal/walk_06_impound.png` - police impound gate.
- `assets/reviews/unreal/walk_05b_rail_yard.png` - rail yard shed (extra; far from the docks).
- `assets/reviews/unreal/walk_06b_adrians_yard.png` - Adrian's yard gate and hut (extra; far from the impound).

## Fix made

- Added warm point light `LampLight_Garage_W` inside Daniel's garage at `(-4264, 0, 350)`.
- Colour `(255, 228, 196)`, intensity `220`, radius `800`, shadows off.
- The garage interior and doorway now read clearly.

## Cleanup

- Deleted 80 unused old `SM_London_Ext_*` textures from `Content/Textures/Environment/London/facade/`.
- Checked 733 material instances and 72 materials. 23 facade textures are still used: 18 new facade textures and 5 neutral masks.
- Remaining unused facade textures: 3 `london_block_*_2048` textures and `london_shopfront_awning_v001_512_color`. No material references them.
- No material references a deleted texture.

## What reads well

- Brick, stone, painted wood and metal textures on facades and story buildings.
- The Half Light sign and red pub wall.
- Daniel's garage interior and doorway with the warm lamp.
- City skyline silhouettes down the main street.
- Big Ben, Westminster and Iron Bridge composition from the river bank.
- Docklands Stage 4 and Rail Yard 9 signs and brick sheds.
- Police impound gate sign and Adrian's yard gate and hut.

## What still looks flat, ranked by AA impact

1. Facade glass and frames: glass is opaque light blue, mullion bars are faint, frames are simple white boxes, and there is no reflection or interior depth. Sash windows read better but still look flat.
2. Streets and forecourts: wide empty asphalt, few cars or people, no puddles, wear or reflections. The City street and dock and impound forecourts feel empty.
3. River bank and landmarks: the river bank edge is a hard cut, the water is a flat plane, and there is no embankment wall or railings. Big Ben, Westminster and Iron Bridge are simple blocky shapes with flat yellow and cream colours.
4. Skyline towers: boxy repeated towers with flat glass grids and little roof or facade detail. They read as blocks.
5. Shopfronts and awnings: awning count is low, fascia panels are plain with no lettering, and shop windows are flat yellow. The pattern repeats.
6. Bay windows and facade overlap: bay windows overlap facade windows on some walls, some pieces look offset, and frames lack depth.
7. Half Light pub front: mostly a blank red wall with a sign and phone box. Little pub frontage detail such as windows, door and trim.
8. Interiors: the garage was dim and is now lit, but materials are still simple and flat, with no floor reflection and few props.
9. Lighting and atmosphere: hard shadows, flat sky, no haze or wet London mood, and street lamps are sparse.
10. Signs: readable but simple flat panels. The impound sign is small from the gate.
