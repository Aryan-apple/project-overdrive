# Project Overdrive — London circuit design

Date: 2026-12-21. Author: Freebuff (Buffy). **Design only.** No game code was changed. No Unreal file was touched. No track was built.

Read with: `STORY_BIBLE.md`, `MISSION_DESIGN.md`, `GAME_DESIGN_DOCUMENT.md`, `ART_DIRECTION.md`, `docs/pipeline/STRADA_WEB_ENVIRONMENT.md` (how the STRADA world works), `docs/pipeline/STRADA_WEB_MIGRATION_PLAN.md` (lanes, stages, licence list), `docs/pipeline/STRADA_WEB_RUN.md`.

## 0. Answers locked by Aryan (2026-12-21)

| # | Decision | Effect on this design |
| --- | --- | --- |
| 1 | The London circuit is a **closed loop**. It suits 3 laps and keeps the timing system intact. | Loop wrap, lap counter and finish on lap 3. One core change to STRADA timing (section 6). |
| 2 | Length about **5.5 km**, **6 sectors**. Adjust if the layout needs it. **Ruling (Aryan, 2026-12-21): shorten the loop to about 3.3 km, 6 sectors of about 550 m**, so a 3-lap race lands in the 2-4 minute window. 3 laps and 18 checkpoints stay canon for L-02. | 6 × 550 m sectors. Timing splits and sector code reused with a new sector length. All distances in this doc are the ruled 3.3 km loop. |
| 3 | **One polished slice first**: one street and one landmark to STRADA quality. The rest follows after review. | Slice = The Half Light street + the Elizabeth Tower and Parliament group (section 3). |
| 4 | Landmarks: **generic London-style first**, recognisable silhouettes where free. No paid models, no copied textures. | Use the repo's own Blender landmark models (free, already built) and CC0/CC BY sources with a credit line. |
| 5 | Traffic drives **on the left**, UK rules. | Adapt STRADA traffic lane logic and UK paint, signs and signals. |
| 6 | Install the free Python libraries and ffmpeg. | Done this turn (section 8). |

## 1. Sources read

- `STORY_BIBLE.md` sections 5, 6, 10, 12, 15 (prologue, Chapter 1 missions L-01 to L-08, canon rules).
- `MISSION_DESIGN.md` sections 4, 5, 6 (mission places, L-02 three laps and 18 checkpoints, slice contents).
- `GAME_DESIGN_DOCUMENT.md` sections 7.3 (maps are condensed, not 1:1), 9, 14, 19.
- `ART_DIRECTION.md` section 7.1: London is "grey, wet, warm pockets". Dusk into night, rain, overcast sky, slate and gunmetal, warm sodium pools on cool streets, Victorian brick and stone plus modern glass towers at Canary Wharf kept in their own district.
- `docs/pipeline/LONDON_STREET_PLACEMENT.md`, `LONDON_LANDMARK_PLACEMENT.md`, `LONDON_QA.md` (which story places exist in the earlier London work).
- `docs/pipeline/STRADA_WEB_ENVIRONMENT.md` (STRADA environment facts and measured numbers).
- `docs/pipeline/STRADA_WEB_MIGRATION_PLAN.md` (lanes and owners, Stage 4 map pack contract, licence rules).
- `assets/blender/library/external/external_manifest.json` (84 free external asset groups and their licences).
- `game` source (read-only).

## 2. The London circuit

### 2.1 Concept

One condensed 3.3 km **closed loop** through a fictional, compressed London. It is not real London geography: the game document says maps are condensed, not 1:1. The loop is drawn so that every London story place from Chapter 1 sits on or beside it, and so that one lap passes three clearly different looks in order: **old north London → Westminster and the river → the City and Docklands → back up to north London**.

- Direction: one way, anti-clockwise on the map. Start north, run south to Westminster, cross the river, run east along the South Bank, cross Tower Bridge north into the City, east to Docklands, then north-west and back to the start.
- UK drive-on-left: the racing line hugs the left of each road, so the river is on the left along the South Bank and the inside of corners follows UK habit. Traffic (when on) drives on the left.
- Lap: **3,300 m**. 3 laps = 9.9 km.
- Sectors: **6 × 550 m**. Splits at 550, 1,100, 1,650, 2,200, 2,750 m. Lap and sector boundaries need not move again if a corner moves by a few metres. Survey target: `LENGTH = 3300 ± 5 m`.
- Checkpoints (L-02): 18 in total = **6 per lap, one at the start of each sector**. This matches the mission design ("3 laps, 18 checkpoints").
- Start and finish: the same place. **The start/finish line sits on the Half Light street, directly in front of The Half Light bar, at d = 0 (and d = 3,300).** The 10-car grid stands on the last 60 m of Sector 6, so the field launches past the bar. The lap ends where it began.
- The timing gantry (`cronometro` in STRADA, MIT) and the chequered finish flag in the road shader move to d = 0 on the London pack.

### 2.2 The six sectors

| Sector | Name (timing / HUD) | From → to (m) | Length | Character and look | Story locations on it |
| --- | --- | --- | --- | --- | --- |
| 1 | **Half Light** | 0 → 550 | 550 m | Old north London street. Tight Victorian brick terraces (2-3 storeys), pub front, a garage mews, a gated yard. Warm sodium pools on wet asphalt. 2-3 gentle bends. | **The Half Light bar** at d = 0 (Elias and Nathan work there; L-01). **Daniel's garage** in a mews off the street at d ≈ 250 m (L-04). **Police impound lot** gate at d ≈ 480 m (L-06). |
| 2 | **Westminster** | 550 → 1,100 | 550 m | Camden Road join, then stucco terraces and a park strip with railings and plane trees, then Parliament Square. Opens up: wider road, stone buildings, the Elizabeth Tower (Big Ben) above the skyline. | **Camden** at the sector join (L-06 tail ends here). **Westminster / Parliament** at d ≈ 960-1,100 m (end of the slice). Start of the L-03 delivery route (West London to the City). |
| 3 | **South Bank** | 1,100 → 1,650 | 550 m | Stone bridge over the Thames, then the riverside embankment road heading east: river wall, railings, moored boats, the London Eye silhouette on the left, long gentle bends. | The **River Thames**, **South Bank**, **London Eye** silhouettes. The river is the open, bright gap of the lap. |
| 4 | **Tower Bridge and the City** | 1,650 → 2,200 | 550 m | Crosses Tower Bridge heading north (twin towers, high walkways, stone parapets). Then a tighter City street: St Paul's, Gherkin, Tower 42, 22 Bishopsgate and the Shard silhouettes, then into the **City tunnel** under a tower base (about 110 m). | **The City** (end of L-03; start of L-07). |
| 5 | **Docklands** | 2,200 → 2,750 | 550 m | Comes out of the tunnel to water and brick warehouses: the **old film set warehouse and yard**, the **rail yard shed and dock circuit gate**, a dock basin with cranes, then the **Canary Wharf** glass towers and the **underground service road** entry. | **Old film set** (Prologue, L-01 detour) at d ≈ 2,220-2,370 m. **Rail yard and docks** (L-02, L-05) at d ≈ 2,370-2,550 m. **Dock basin** at d ≈ 2,550-2,630 m. **Canary Wharf and underground service road** (L-07) at d ≈ 2,630-2,750 m. |
| 6 | **Camden return** | 2,750 → 3,300 (= 0) | 550 m | Underground service road exit, **Adrian's yard** gates, a short elevated viaduct road over a rail cut (skyline behind), then the drop back into the Half Light street and the finish line at the bar. | **Canary Wharf service road exit** (L-07) at d ≈ 2,750-2,830 m. **Adrian's yard** (L-08) at d ≈ 2,870 m. **Finishing straight and finish line** at d = 3,300 = 0. |

### 2.3 Story places on one lap

| Story place | Story source | On the loop | Sector |
| --- | --- | --- | --- |
| The Half Light bar (north London corner) | Story Bible 6, L-01 | Start/finish line, d = 0 | 1 |
| Daniel's garage | L-04 | Mews yard off the Half Light street, d ≈ 250 m | 1 |
| Police impound lot | L-06 | Gated yard at d ≈ 480 m | 1 |
| Camden | L-06 | Sector join, d ≈ 550 m | 2 |
| Westminster, Elizabeth Tower, Parliament | Scenery, L-03 route | d ≈ 960-1,100 m | 2 |
| South Bank, London Eye | Scenery | d ≈ 1,140-1,440 m | 3 |
| Tower Bridge | Scenery | d ≈ 1,650-1,770 m | 4 |
| The City (St Paul's, towers) | L-03 end, L-07 | d ≈ 1,770-2,200 m | 4 |
| Old film set (Docklands warehouse) | Prologue, L-01 detour | d ≈ 2,220-2,370 m | 5 |
| Rail yard and dock circuit | L-02, L-05 | d ≈ 2,370-2,550 m | 5 |
| Dock basin and cranes | L-02, L-05 | d ≈ 2,550-2,630 m | 5 |
| Canary Wharf towers, underground service road | L-07 | d ≈ 2,630-2,830 m | 5-6 |
| Adrian's yard | L-08 | d ≈ 2,870 m | 6 |

All places are tabletops of the story places from `LONDON_STREET_PLACEMENT.md`. No street, tube station or building name is invented beyond what the Story Bible names.

### 2.4 Lap time and the 3-lap race

- Ruled by Aryan: 3 laps and 18 checkpoints stay canon for L-02, and the loop is shortened to about 3.3 km so a 3-lap race lands in the 2-4 minute window of `MISSION_DESIGN.md` section 4.
- Lap target: about **1:15 to 1:25** at race pace (3,300 m at 140-158 km/h average). 3 laps = about **3:45 to 4:15**, target **under 4:00**.
- This is faster than a 120 km/h street average, so road width, corner radii, top speed and grip must let the car hold roughly 150 km/h on the lap. The loop survey (L-02) sets the minimum radius from the real car, and the race pace is measured in L-09 and F-11. If a clean lap runs over 1:25, tune the layout and the car, not the lap count.
- **Pace check (test, Aryan ruling 2026-12-21):** the loop is tuned for a hero-car lap of **1:15 to 1:25**. Test: a scripted hero-car lap on the London pack reads 1:15.00 to 1:25.00 in the timing system; the result and the average speed are written in the L-02 test record. F-11 repeats the check at the default preset. A lap outside the band is a fail of L-02 until the layout or car tuning moves it inside.

## 3. The first polished slice

### 3.1 What the slice is

**Slice L1: "Half Light street to Parliament Square", d = 0 to about 1,100 m.**

- **The street:** Sector 1, the Half Light street (0-550 m): a 550 m Victorian north London street with 2-3 storey terraced houses both sides, the Half Light pub frontage (the hero building), a garage mews opening (Daniel's garage), a gated yard (the impound), Victorian lamps outside the bar and modern lamps further down, wet asphalt, UK markings, signs, furniture. Camden join at 550 m leads into the start of Sector 2.
- **The landmark:** the **Elizabeth Tower (Big Ben) and the Parliament group** at the end of the slice (about 960-1,100 m): the tower, the palace range and Parliament Square, seen at the end of the street and from across the square.

### 3.2 Why this street and this landmark

1. **It is the story's home.** Elias works at The Half Light. L-01 starts there, the slice missions PR-01 and L-01 are London, and the start/finish line sits at the bar. Every lap of every London race passes it.
2. **It shows the London look in one screen.** Wet road, warm sodium pools, brick and stone, rain and dusk. `ART_DIRECTION.md` section 7.1 calls this contrast the London identity. If this street reads well, the rest of London has a target.
3. **It tests every environment system once.** Road and camber, pavement and kerb, building rows with LOD, UK paint, UK signs, lamps, furniture, wet reflections, shadows, LOD and streaming. Nothing in the other sectors needs a system that this street does not use, except water, bridges and tunnels.
4. **The repo already has the key sources.** The Half Light frontage and bar interior, Daniel's garage room, the terrace block kit and the facade detail kit exist as Blender work in `assets/blender` (own work). The Elizabeth Tower and Parliament exist as own Blender landmark models (`assets/blender/exports/roblox/landmarks/london_mon_elizabeth_tower_v001.fbx`, `london_mon_admiralty_arch_v001.fbx`, `london_mon_nelsons_column_v001.fbx`, `london_mon_buckingham_palace_v001.fbx`) plus the older `ClockTower`, `GothicPalace`, `IronBridge`, `BigBenPoly` (Poly Pizza, CC BY 3.0) models in `assets/blender/exports/unreal/landmarks`. This keeps new building work small and free.
5. **Smallest new asset set, highest visual payoff.** One terrace kit, one pub front, one landmark silhouette. The river, Tower Bridge, the docks, the tunnel and the skyline towers wait for Phase F.

### 3.3 Slice review gate

The slice passes when, on Aryan's laptop in Chrome at the default preset:

- Driving d = 0 to 1,100 m (and back) shows the street and the tower with no missing assets, no console errors, no holes at the road edge.
- The Half Light bar front, the garage mews, the impound gate, the pavement, kerbs, paint, signs, lamps and furniture all read in rain at dusk.
- The lap start line, the timing gantry and the chequered finish flag work at d = 0.
- Frame rate and draw calls stay inside the London budget (section 7).
- Aryan reviews screenshots and a short drive video. Only then does Phase F start.

## 4. Asset list

### 4.1 Rules for every asset

1. **Own work first** (PROJECT OVERDRIVE original Blender/Python work already in the repo: no licence duty).
2. Then **CC0** (record it, no credit duty). Then **CC BY** (credit line required, record in `ASSET_LICENCES.md`).
3. **No paid model, no copied texture, no unlicensed file.** STRADA MIT code and assets keep the MIT notice. Three.js keeps its notice.
4. Every shipped file gets one line in `docs/pipeline/ASSET_LICENCES.md` (owner: Chat 6, per the migration plan).
5. Every asset is converted to the game's own packed `.bin` + `.webp/.png` format (the way STRADA does it: `art/*.py` exports and `public/models`, `public/surface`). The Blender sources and the exporter stay in `assets/blender` and `tools/blender`.

### 4.2 Slice assets (Half Light street + Elizabeth Tower)

| # | Asset group | What is needed | Action | Source and licence | Owner |
| --- | --- | --- | --- | --- | --- |
| 1 | City ground | Flat road corridor, pavement strip, yard ground, no mountain terrain. Ground material for wet paving and asphalt. | **Adapt STRADA**: `terrainHeight(d,l)` branch for a city, terrain bank mesh, `soil.js` contact field, worker stream. Ground textures from the repo or CC0. | STRADA code MIT. Textures: ambientCG `PavingStones115C` CC0 (wet paving with puddles), `Leaking012A` CC0, `asphalt025c` CC0 in `assets/blender/library/approved`. | World, Chat 13 |
| 2 | Pavements and kerbs | Straight, corner, dropped kerb, tactile crossing, drain grate, manhole, bollard, bin, railing, cycle stand. | **Reuse own kit as-is**: 16 Blender pieces, 31,841 tris, in `assets/blender/exports/unreal/roads/pavement/`. Re-export to `.bin`. | Original PROJECT OVERDRIVE work (`LONDON_PAVEMENT.md`). No duty. | Chat 7 |
| 3 | UK road paint | Edge lines and centre dashes (base), double yellow, zebra, stop line, give-way line and triangles, box junction, bus lane text, cycle symbol and lane, parking and loading bays. | **Adapt STRADA + reuse own kit**: new UK paint layer in `roadFrag` (`surface.js:165-198`); own pieces: 11 markings and 5 flat-paint pieces (680 tris + paint), `assets/blender/exports/unreal/roads/signage/`, `.../roads/signs/`. | Own work (`LONDON_ROAD_MARKINGS.md`, `LONDON_ROAD_SIGNS.md`). STRADA shader MIT. | Chat 13, Chat 7 |
| 4 | UK signs | 20 / 30 speed roundels, no entry, one way, give way, pedestrian and bend warnings, keep-left and island bollard faces, street-name plates, traffic lights, Belisha beacons, bus stop flag and shelter, striped and keep-left bollards. | **Reuse own kits**: 15 signs (702 tris) + 11 road signage pieces (680 tris) + street kit (`assets/blender/exports/unreal/street/`). Replace STRADA's Italian sign kit and atlas (`sign-kits.js`, `signage.js`, `sign-layout.js`, `sign-sites.js`). New placement rules for a loop. | Own work (`LONDON_ROAD_SIGNS.md`, `LONDON_ROAD_MARKINGS.md`). | Chat 7, World |
| 5 | London building kit **with LOD** | Terrace rows (brick and stucco), corner pub, shop fronts, parapets, sash and bay windows, cornices, drainpipes, chimneys, roofs. Three levels (LOD0 hero, LOD1 simplified, LOD2 merged silhouette) and one merged mesh per block. | **Adapt own kits**: blocks v3 (`blocks_v3/`), facade detail kit (9 pieces, 1,325 placements), facade kit (8 pieces), external `Vinish.dev` roofs and `Grab3D` bay window/walls. **Build new**: LOD generator and block merger in `tools/blender`; a web exporter. **Slice v001 built 2026-12-21** in `assets/london/slice/v001/terrace_block/`: 7-house parade, 24.4 m, 2-3 storeys, one house per facade tone, 4,732 tris LOD0 / 392 tris LOD1, 7 tone maps at 1,024 px (GLB). | Own work. `Grab3D` CC0 1.0; `Poly Haven` CC0 1.0; `Vinish.dev` CC BY 4.0 (credit). | Chat 7 (kit, LOD, export), Chat 13 (draw path) |
| 6 | The Half Light bar (hero building) | Pub frontage with sign, red wall, windows, door, trim; optional small interior. | **Adapt own work**: `tools/blender/build_half_light_frontage.py`, `assemble_bar.py`, `london_int_half_light_room_v001.glb` in `assets/blender/exports/roblox/_glb/`. **Slice v001 built 2026-12-21** from the repo script in `assets/london/slice/v001/half_light_bar_front/`: 1,284 tris, 1 material + 4 glow panels, 2,048 colour map with 1,024 data maps (GLB). | Original PROJECT OVERDRIVE work. No duty. | Chat 7 |
| 7 | Daniel's garage and impound yard (slice parts) | Garage mews front and roller door (slice); impound gate and sign (slice); interiors can come later. | **Adapt own work**: `build_garage_room.py`, `london_int_garage_room_v001.glb`, street kit `SM_London_Sign_Garage`, `SM_London_Sign_HalfLight`, story building kit (`SM_London_Building_PoliceImpound`). | Own work. | Chat 7 |
| 8 | Street furniture | Victorian lamps (3 outside the bar), modern lamps (every 18.7 m), bench, litter bin, phone box, pillar box, bus shelter, pedestrian railing, bike rack, bollard, newspaper box, roadworks set, flower baskets. | **Reuse own kits**: 24 street pieces + detail kit (~40 pieces) in `assets/blender/exports/unreal/street/` and `.../detail/`. Extra free props from `Grab3D` (CC0), `Poly Haven` (CC0), `Kenney` city kit (CC0). | Own work. CC0 sources recorded in `external_manifest.json`. | Chat 7 |
| 9 | Lamps, light and weather | London dusk-into-night with rain: overcast sky, no sun disc, warm sodium pools on wet asphalt, emissive windows and lamp glass, wet reflections. | **Adapt STRADA**: `light.js`, `weather.js`, `optics.js`, wet/puddle road shader, emissive material. **Build new**: London light preset (Chat 13). Optional free HDRI for sky fill. | STRADA MIT. `Poly Haven` "Modern Buildings Night" HDRI CC0; `london_real/hdris` (Poly Haven urban street set, CC0; confirm per item in `external_manifest.json`). | Chat 13 |
| 10 | Traffic and parked cars (slice) | Black cab, double-decker bus, 2-3 UK cars, parked cars along the kerb. | **Adapt STRADA**: traffic pool, lane logic to the left (`traffic.js`). **Reuse free models**: `Vinish.dev` black SUV cab, double-decker bus, sedan, taxi, City Bus 01; `Grab3D` double-decker bus and sports car (CC0). | STRADA MIT. `Vinish.dev` CC BY 4.0 (credit). `Grab3D` CC0 1.0. | Gameplay (traffic), Chat 7 (models) |
| 11 | Landmark: Elizabeth Tower and Parliament | Tower silhouette with clock faces and a lit dial, palace range, Parliament Square paving, a few trees. | **Reuse own work**: `london_mon_elizabeth_tower_v001.fbx`, `london_mon_admiralty_arch_v001.fbx`, `london_mon_nelsons_column_v001.fbx` (`assets/blender/exports/roblox/landmarks/`); older `ClockTower`, `GothicPalace`, `IronBridge`, `BigBenPoly` (fallback). **Build new**: close-range detail and LOD for the tower; the slice shows it from about 150-400 m. | **Slice v003 built 2026-12-21** in `assets/london/slice/v003/`: Elizabeth Tower LOD0/LOD1/LOD2 = 770/158/84 tris, Parliament riverside + bay LOD0/LOD1 = 3,520(+232)/734 tris, own clock dial 512 px (GLB). LOD bands: LOD0 < 120 m, LOD1 120-350 m, LOD2 350-900 m. | Own work. `BigBenPoly` (Poly Pizza) CC BY 3.0 if used (credit). | Chat 7 |
| 12 | Skyline backdrop (slice) | Distant London skyline behind Parliament and the street ends. | **Adapt STRADA** `crinale.js` draw-range idea. **Build new**: one skyline layer from the own landmark silhouettes. **Slice v003 built 2026-12-21**: 9 skyline towers/blocks, 436 tris total, LOD1 only, one 1,024 px atlas, far backdrop beyond 900 m; 40 x 40 m city ground tiles A/B (38/28 tris, edge height z = 0.14 m, meets the pavement kit). | Own work. | Chat 7, World |
| 13 | Minimap plate | London relief plate and map extent for the route menu. | **Adapt STRADA**: `tools/relief.mjs` (needs ffmpeg, now installed), `chart-extent.js`, `chart.js`. | STRADA MIT. | World |
| 14 | Timing and finish | Start gantry, start lights, chequered finish flag at d = 0. | **Adapt STRADA**: `cronometro` gantry, finish shader band, sector logic. | STRADA MIT. | Gameplay, Chat 13 |

### 4.3 Full track adds (Phases E and F)

| # | Asset group | What is needed | Action | Source and licence | Owner |
| --- | --- | --- | --- | --- | --- |
| 15 | The Thames and embankment | River water surface (about 90 m wide), embankment wall, railings, steps, moored boats, reflections. | **Adapt STRADA**: `basin.js` water shader and `riva.js` shore idea. **Build new**: embankment kit (`assets/blender/exports/unreal/embankment/` exists from the earlier London work), boats. | Own work. Water normal/spec maps: OpenGameArt lake pair CC BY 3.0 (credit, Keith333) or own. | Chat 7, Chat 13 |
| 16 | Westminster Bridge | Stone arch bridge, about 120 m, carrying the road over the Thames. | **Adapt STRADA** bridge deck idea; **reuse own** `SM_London_Landmark_IronBridge.fbx` (Westminster style) and the new `Junction`/bridge pieces; **build new** arches. | Own work. | Chat 7 |
| 17 | Tower Bridge | Twin towers, high walkways, stone parapets, bascules; the road crosses it. | **Reuse own work**: `london_mon_tower_bridge_v001.fbx` / `SM_London_Landmark_TowerBridge.fbx`; add a drivable deck, LOD and close detail. | Own work. | Chat 7 |
| 18 | City tunnel | 180 m of cut-and-cover road tunnel with lamps and a tunnel shader tint. | **Adapt STRADA**: `tunnels.js` approach (survey-anchored tubes, `tone` lamp colour in the road shader, `tunnelShade`), or build a simple city underpass from the same code path. | STRADA MIT. | World, Chat 13 |
| 19 | City skyline | St Paul's, Gherkin, Tower 42, 20 Fenchurch, 22 Bishopsgate, Leadenhall, Canada Square 1 and 8, Shard, BT Tower, cranes. | **Reuse own work**: 19+ models in `assets/blender/exports/roblox/landmarks/` (`london_mon_*.fbx`). **Build new**: LOD1/LOD2 for each, placement on the route. | Own work. | Chat 7 |
| 20 | Docklands set | Film set warehouse and yard, rail yard shed, dock basin, cranes, dock fence and gates, Adrian's yard gates and hut, Canary Wharf tower bases, underground service road. | **Reuse own work**: `SM_London_Building_DockWarehouse`, `SM_London_Building_RailYardShed`, `SM_London_Building_AdriansYard` (`assets/blender/exports/unreal/buildings/`), landmark towers, `london_mon_gantry_cranes_v001.fbx`. **Build new**: dock water and quay. | Own work. | Chat 7 |
| 21 | Viaduct return (Sector 6) | Short elevated road on piers over a rail cut. | **Adapt STRADA**: `bridges.js` rail-bridge builder idea, guardrail contour LOD. **Reuse own**: `SM_London_Landmark_IronBridge.fbx` style piers. | Own work. STRADA MIT. | World, Chat 7 |
| 22 | Parks and street trees | Plane trees and railings along the park strip (Sector 2), a few trees at Parliament Square. | **Adapt STRADA**: `scatter.js`/`nature.js` instancing, tree LOD chain, `botany.webp` leaf atlas (generic foliage), wind. **Build new**: a London plane tree model and street-tree scatter rules. | STRADA MIT. Own tree model. | World, Chat 7 |
| 23 | Signal and junction dressing | Cross-street mouths, side roads as scenery (not drivable), zebra crossings, traffic lights at 4-6 corners. | **Reuse own kits**: traffic light, zebra, give-way, box junction, name plates. **Build new**: cross-street facade gaps and a "closed side street" rule. No drivable junctions (see environment doc). | Own work. | World, Chat 7 |
| 24 | Weather set | Rain (already in STRADA), steam vents, puddles, oil stains, wet decals. | **Adapt STRADA**: rain, puddle shader. **Reuse own** `SM_London_Decal_*` (puddle, oil stain, tyre marks, damp patch). | Own work. STRADA MIT. | Chat 13 |
| 25 | London audio (optional for environment) | Street ambience, distant siren, rain beds. | **Find free**: `Vinish.dev` traffic loop (CC BY 4.0), BigSoundBank street bed and siren (CC0), already in `assets/blender/library/external`. | CC BY 4.0 / CC0. | Audio |

Not environment, but needed by the playable slice (other lanes): campaign save and mission shell (Gameplay), menu and branding placeholder (Chat 6, Stage 1 of the migration plan), two safe radio tracks and own loading plates (Chat 6 / Audio, per migration plan section 7).

### 4.4 What is free in the repo today (licence summary)

| Source | Licence | Duty | Examples |
| --- | --- | --- | --- |
| PROJECT OVERDRIVE Blender work (`assets/blender/exports`, `tools/blender/build_*.py`) | Original work | None | Road junction kit, pavement kit, signs, markings, facade kits, Half Light, garage, landmark models, furniture |
| STRADA game code and procedural assets | MIT | Keep the MIT notice | Streamer, road shader, instancing/LOD, weather, traffic, timing gantry |
| Three.js 0.180.0 | MIT | Keep the notice | Renderer |
| Poly Haven (textures, models, HDRIs) | CC0 1.0 | Record | Brick, stucco, street seating, fire escape, trash can, HDRI |
| ambientCG (textures) | CC0 1.0 | Record | Bricks075A, PaintedWood007A, asphalt025c, PavingStones115C, Leaking012A |
| Grab3D (models) | CC0 1.0 | Record | Traffic light, bus shelter, bollard, railing, phone booth, bay window, striped awning, double-decker bus |
| Kenney, Quaternius (kits) | CC0 1.0 | Record | City kit, road kit, car kit, furniture kit, downtown megakit |
| OpenGameArt | CC0 1.0, or CC BY 3.0 for water maps | Record, credit for CC BY | Billboards, posters, crate/pallet (CC0); lake water maps (CC BY 3.0, Keith333) |
| Vinish.dev (roofs, windows, vehicles, sounds) | CC BY 4.0 | Credit line | Sash window, roofs, chimneys, black cab, bus, sedans |
| Poly Pizza | CC BY 3.0 (BigBen, Sandwich Board), CC0 (roof antenna) | Credit for CC BY | Big Ben fallback |
| BigSoundBank, looneybits | CC0 1.0 | Record | Street beds, siren, doors |

Unclear or not allowed (do not use): any STRADA music/plate/brand files on the migration plan's replacement list; anything not in the manifest; any paid model or copied texture.

## 5. Task list: the 9 build steps, in order

Owners are the migration plan lanes: **World** (map packs, scenery builders, route tables), **Chat 7** (Blender assets and web export), **Chat 13** (renderer, shaders, materials, performance), **Chat 6** (build, loading, packaging, licence file), **Gameplay** (campaign, race, timing), **Chat 10** (gate and acceptance record). A task starts only when the gate before it passes. Phase S builds the slice (section 3). Phase F finishes the loop. Each task says what it must prove with a real test result.

### 5.1 Phase S — foundations and the slice

| ID | Step (from the environment doc) | Task | Owner | Must prove |
| --- | --- | --- | --- | --- |
| **L-01** | 1. Decide the track shape | Lock this design as the brief: closed loop, **3.3 km (ruled)**, 6 sectors of 550 m, 3 laps, 18 checkpoints, left-hand traffic, slice = Half Light street + Elizabeth Tower with Parliament. | Chat 10, World | Written gate entry: Aryan's rulings (2026-12-21) and the slice list are in the doc. |
| **L-02** | 2. Route survey | Add the **map pack contract** (`src/maps/london/`): route tables for the loop (heading, elevation, bank, curve), `LENGTH = 3300`, sector length 550, the 6 sector names, and a `wrap(d)` function. Move Passo Sera content to `src/maps/passo-sera.js` with the `route.js` API unchanged (migration plan Stage 4). Build the loop path with no grade over about 3 % and corner radii that suit the car at race speed. | World, Chat 13 | `tools/survey.mjs` (adapted) passes on the loop: loop closes (position and heading at d = 3300 equal d = 0 within 1 cm and 0.001 rad); length 3300 ± 5 m; 6 sectors of 550 m; 42 chunks of 80 m with no gap or overlap at chunk joins; minimum radius above the agreed limit (measure it with the real car); checkpoints and the 6 sector starts are reachable; **pace check: scripted hero-car lap 1:15.00-1:25.00, result + average speed in the test record** (section 2.4); Passo Sera still passes its own tests. |
| **L-03** | 9 (missing systems). Closed loop core support | Wrap `d` at `LENGTH`, count laps, finish on the last lap, keep sector splits and the ghost/trial path working on a loop. Joint task with a handover note (Aryan ruling 4). | Gameplay, World (core change with a handover note and test record, as the migration plan requires) | Unit tests: a scripted drive crosses d = 3300 and continues at 0 with lap +1; lap 3 fires `finish` once; sector times reset each lap; 18 checkpoints = 6 per lap; race scoring places cars by lap and distance; the Passo Sera 24 km route time trial and 5-rival race behave as before and all 400 tests stay green (`npm test` unchanged for the old route). |
| **L-04** | 3. Terrain cross-section | London `terrainHeight(d,l)`: flat or gently graded city ground, pavement strip, yard ground, no mountain, no lake, no snow. The terrain bank mesh covers the street, the yards and the square. Ground material for wet paving, asphalt and soil. | World, Chat 13 | Survey and screenshots: no hole at the road edge along 0-1,100 m; pavement top flush with kerb top; contact shading works; no stray mountain/snow texture; worker packets build in under the Passo Sera packet time. |
| **L-05** | 4. Road cross-section and roadside | Road mesh stays. Add kerbs and pavements **on both sides**, the Half Light street lamps, drains, manholes, studs, bollards, railings, two zebra crossings, one side-street mouth (scenery). New UK paint layer in `roadFrag`: edge lines, centre dashes, double yellow, zebra, stop line, give-way, box junction where needed. | Chat 13 (shader), World (kerb/roadside builders), Chat 7 (pavement and paint meshes) | `npm run verify:shaders` or shader compile clean; top-down and street-level screenshots at 3 points; paint stays inside the lane and clear of the double yellow band (the earlier London placement rules); no z-fighting; wet reflection still reads on the new paint. |
| **L-06** | 5. Buildings and set pieces | London building kit **with LODs** and block merge. Place Sector 1: terrace rows both sides, shop fronts, the Half Light pub frontage, the garage mews, the impound gate. Place the slice landmark: Elizabeth Tower + Parliament group + Parliament Square at about 960-1,100 m. No Italian assets anywhere. | Chat 7 (kit, LOD, export, placement), Chat 13 (draw path and LOD switch) | Build log: every kit piece has LOD0/1/2 with a measured triangle count; per 80 m chunk draw calls and triangles recorded; screenshots at 60 km/h, parked and in rain; the tower reads from 400 m and from 150 m; the kit has no gaps, no floating parts, no painted-window overlap (the known earlier problem). |
| **L-07** | 6. Scatter and street dressing | London scatter rules in place of the forest rules: parked cars, lamp glow, bins, benches, phone box, pillar box, bus shelter, posters, a few street trees. Raise the per-chunk record cap or add a second pass if the slice needs it. | World, Chat 7 | Survey asserts record count and instance capacities per chunk; the budget table (section 7) holds; every street prop sits on the pavement, not on the road or the paint. |
| **L-08** | 7. Map plate, lookouts, text, UI | London map extent and plate (`tools/relief.mjs`, ffmpeg now installed), sector names in the menu and HUD, London lookouts (start at Half Light, South Bank, Tower Bridge, Canary Wharf), London weather and sky preset (dusk, rain). | World, Chat 13, Gameplay | Route menu shows the London loop with 6 sectors; HUD shows the right sector name; the London preset loads; Passo Sera look is unchanged when the Passo Sera preset is active. |
| **L-09** | 8. Regenerate and test | Run the tool chain on the new pack and the slice: `survey.mjs`, `check-*.mjs` (adapted), `npm test`, `npm run build`, and `tools/verify-overdrive.mjs` extended with a London drive check (menu, drive 0-1,100 m, 3 screenshots at set points, screenshot of the tower). | World, Chat 6, Chat 10 | All commands pass with exit 0; 0 console errors, 0 failed requests; slice review gate (section 3.3) screenshots viewed by Aryan. |

### 5.2 Phase F — the rest of the loop (starts after the slice passes review)

| ID | Task | Owner | Must prove |
| --- | --- | --- | --- |
| **F-01** | Sector 2 (Westminster, 550-1,100 m): Camden Road join, stucco terraces, park strip with railings and plane trees, Parliament Square and the city ground to the river wall. | World, Chat 7 | Survey passes; park trees stay inside the scatter caps; screenshots at 0.2, 0.55 and 0.9 km. |
| **F-02** | The Thames and embankment (1,100-1,440 m): water surface, wall, railings, moored boats, wet reflections. | Chat 7, Chat 13 | Water renders in main, mirror and probe passes at the budget; no gap between road and wall; screenshots. |
| **F-03** | Westminster Bridge (1,100 m) and Tower Bridge (1,650-1,770 m): drivable decks on the road survey, towers and high walkways, stone parapets, LOD. | Chat 7, World | Car crosses both bridges with no bump or gap; rails and kerbs continue; bridge LOD swaps with no pop (check tool); screenshots from both directions. |
| **F-04** | Sector 4 City (1,770-2,200 m) and the City tunnel (about 110 m): tighter streets, St Paul's and the City towers as skyline, tunnel with lamps and tunnel tint. | World, Chat 7, Chat 13 | Tunnel shade and lamp tone work; the tunnel does not hide the racing line in rain (art direction rule); survey passes. |
| **F-05** | Sector 5 Docklands (2,200-2,750 m): film set warehouse and yard, rail yard shed and gate, dock basin with cranes, Canary Wharf towers and the underground service road entry. | Chat 7, World | Story places readable from the racing line; screenshots at each; draw calls inside budget. |
| **F-06** | Sector 6 (2,750-3,300 m): service road exit, Adrian's yard gates, viaduct over a rail cut, drop back into the Half Light street, finish line at d = 0. | World, Chat 7 | Viaduct deck matches the road; finish gantry and chequered flag at the bar; the loop closes. |
| **F-07** | Left-hand traffic for London: lane side, overtaking, junction-free route rules, traffic pool with UK vehicles (black cabs, buses, cars). | Gameplay, Chat 7 | Scripted drive: AI traffic stays in the left lane, brakes for the player, never drives into oncoming traffic; `traffic` tests pass; no fail from traffic alone (repeated test). |
| **F-08** | Full skyline backdrop and far LODs for all six sectors (one skyline layer, building LOD2/backdrop bands). | Chat 7, Chat 13 | Building draw calls and triangles per frame inside the London budget at 6 drive points; no pop at LOD switch; surveyed. |
| **F-09** | Full test chain: `survey.mjs`, `check-canopy`, `check-signs` (adapted for UK), `npm test`, `npm run build`, extended `verify-overdrive.mjs` (full lap, race start, 3-lap timing), memory dispose check. | World, Chat 6, Chat 10 | All exit 0; full lap driven; map dispose returns memory to Passo Sera baseline + 10 % (migration plan risk 3). |
| **F-10** | L-02 wiring: 10-car grid at d = 3,240-3,300, 3 laps, 18 checkpoints, finish on lap 3; timing screen, best lap, ghost. | Gameplay, Chat 13 | Race completes with 10 cars; checkpoint order enforced; finish page shows lap and total times; save and reload keeps the result. |
| **F-11** | Performance pass on Aryan's laptop: measure all presets at 6 points, tune the London preset, record the numbers. | Chat 13 | Measured 60 fps target and never below 30 fps at the default preset during the race (migration plan Stage 5 gate); report numbers. |
| **F-12** | Acceptance record for the full London loop and slice exit tests (migration plan Stage 4/5). | Chat 10 | Signed gate record; no unlicensed asset in `ASSET_LICENCES.md`. |

## 6. Performance budget for the London loop

Baseline is the measured STRADA (Passo Sera) run on Aryan's laptop: Chrome for Testing 159, 1440 × 810, AMD Radeon Pro 5300M through Direct3D 11, default preset Auto, dev server (`STRADA_WEB_RUN.md`). London numbers marked **target** are design targets to prove with `tools/profile.mjs`, `tools/budget.mjs` and `tools/measure.mjs`. They are not measurements yet.

### 6.1 Measured baseline (Passo Sera)

| Item | Measured |
| --- | --- |
| Cold load, dev server | 13.5 s, 250 requests, ~86.6 MB |
| Parked at start | 132 draw calls, 767k triangles |
| Road race, 6 cars | 211 draw calls, 1.15M triangles |
| Free-drive cruise | 60 fps (median 16.7 ms, 95 % 17.2 ms, 0 stalls), 174 draw calls, 1.31M triangles at 94 km/h |
| Scatter records, whole 24 km route | 541,761 (average 1,806 per 80 m chunk, max 3,304, hard cap 3,600) |
| Instanced sets | 24 fixed sets; selection buffer 28,400 instances |
| Road chunks visible at Auto | 18 (12 ahead, 6 behind); grove packets kept 12 ahead + 7 behind; road packets 15 ahead + 7 behind |
| Road chunks visible at Ultra | 27 (18 ahead, 9 behind) |
| Sun shadow | ortho box 110 × 66 m, 238 m deep, map 1,280-3,840 px by preset (2,304 at High) |
| Render passes | main, sun shadow, road mirror (720 × 405 mip-mapped), cube probe (256-512 px) |
| Camera far plane | 6,600 m |
| Adaptive resolution | only pixel density reacts to frame time; world distances and density never change |

### 6.2 London loop budget (target at 1440 × 810, default preset)

| Budget line | Passo Sera measured | London target | Hard cap | How it is shown |
| --- | --- | --- | --- | --- |
| Frame time | 60 fps | 60 fps, 95 % ≤ 16.7 ms | never above 33 ms | `measure.mjs` on 6 drive points, 3 laps |
| Main pass draw calls | 174-211 | ≤ 220 | 300 | `budget.mjs` per point |
| Main pass triangles | 0.77-1.31 M | ≤ 1.6 M | 2.0 M | `budget.mjs` |
| Shadow pass | not split | ≤ 40 calls, ≤ 400k tris; box 140 × 90 m, 260 m deep (covers 30 m buildings) | 45 calls | `profile.mjs` |
| Mirror pass | not split | ≤ 80 calls, ≤ 300k tris; buildings drawn at LOD1 only | 100 calls | `profile.mjs` |
| Cube probe | 256 px, partial faces | 256 px, partial faces every 10 m, buildings LOD2 only | — | `profile.mjs` |
| Scenery records per 80 m chunk | 3,304 max (cap 3,600) | raise the cap to 5,000 for the city pack | 5,000, survey assert | `survey.mjs` |
| Instanced sets | 24 | 28 (add lamps, parked cars, railings, street trees) | 32 | survey assert |
| Building geometry (per 80 m chunk, both sides) | none (villages merged per town) | 16-20 buildings, 30-60k tris merged | 80k tris | survey report |
| Building draw calls per chunk | 1 per block per pass (towns) | ≤ 4 per pass (one per material) after block merge | 6 | `budget.mjs` |
| Building LOD bands | trees only | LOD0 below 120 m, LOD1 120-350 m, LOD2 350-900 m, skyline backdrop beyond 900 m | — | check tool, screenshots |
| Skyline backdrop | `crinale` slice | 1-2 meshes, ≤ 60k tris, one draw | 2 draws | `budget.mjs` |
| Texture memory | 48 MB on disk (`public/surface`) | ≤ 1.5× Passo | 1.5× | load log, renderer info |
| Cold load | 13.5 s | ≤ 15 s with a real progress meter | 18 s | `verify-overdrive.mjs` timing |
| Pack transfer | 86.6 MB (Passo assets) | Passo baseline + ≤ 110 MB for the London pack, loaded only when London is active | — | load log |
| Map switch memory | — | after `dispose()`, back to Passo baseline + 10 % | +10 % | memory readout (migration plan risk 3) |

### 6.3 What a dense city costs, using the measured numbers

The loop is 3,300 m = 42 chunks of 80 m (41.25 rounded up). Both sides of the road gives 6.6 km of frontage. With one terraced house every 8-10 m and shops or corners in between, that is about **660-840 frontage houses** on the full track (about 100-120 seven-house parades like the slice block), or **36-40 frontage houses on the slice street** (550 m, both sides).

| Item | Passo Sera | London loop estimate |
| --- | --- | --- |
| Scenery objects | 541,761 records over 24 km (1,806 per chunk) | About 700-850 frontage houses + about 2,500-3,600 street props and lamp parts over 3.3 km. Buildings are **not** scatter records: they are merged blocks per chunk (like `villages.js`), so the record cap only carries props and trees. |
| Triangles per visible chunk | About 6-8k for road + terrain + rails; trees and plants on top | About 30-60k for buildings + 6-8k road/terrain + props. About 5-8× the Passo chunk, but the road/terrain part shrinks because a city ground is simpler than the 5,120-triangle mountain bank + heavy ground shader. |
| Visible triangles, whole window (Auto, 18 chunks) | 0.77-1.31 M measured | Buildings: LOD0 in 3 chunks (≈ 150k) + LOD1 in 6 chunks (≈ 70k) + LOD2 in 10 chunks (≈ 30k) + backdrop (≤ 60k) ≈ 310k. With road, props, traffic (10-20 cars at 2-10k tris) and the player car, the total stays inside 1.6 M. |
| Draw calls | 174-211 measured | Road strip blocks 4-6 + buildings 4 per chunk × 18 = 72 + props/lamps 4-8 sets × 3 passes + traffic + car + sky + backdrop ≈ 130-200. The main risk is **draw calls**, not triangles. Merge every block per material; never one draw per window or cornice. |
| Render passes | Main + shadow + mirror + probe | Buildings inside the 140 × 90 m shadow box and the 267 m mirror window are drawn 2-4 times. Cap the mirror to LOD1 blocks and the probe to LOD2. |
| Streaming | 18-27 chunks visible, 19-22 packets kept | Same chunk size and window. No building geometry beyond 900 m; the skyline backdrop replaces it (cheaper than Passo's 734-1,235 m tree line). |
| Worker time | One job per 80 m chunk, one at a time | Building blocks are placed once (static) and merged per chunk; the worker job stays comparable to the Passo road packet. Watch the first 3 chunks after a jump (sector restart): pre-build the start grid area during loading. |
| Shadow | 110 × 66 m box | Taller box (140 × 90 m, 260 m deep) for building height. Same map size first; measure before raising. |

**Proposed frame-time split** (target, to confirm with `profile.mjs`): main pass ≤ 9 ms, shadow ≤ 2 ms, mirror ≤ 2 ms, cube probe ≤ 1 ms, post ≤ 2 ms. Sum ≈ 16 ms.

**Design rules that keep the city inside the budget:**

1. One merged mesh per material per 80 m chunk for buildings. Detail (windows, cornices, drainpipes) is baked into the kit or merged, never separate draws.
2. Three building LODs plus a skyline layer. No high-detail building beyond 120 m.
3. Two facade atlases at most (brick range and stucco/stone range), plus the tiling CC0 textures STRADA already uses.
4. Street props are instanced sets (lamps, bins, bollards, railings, parked cars), not merged unique meshes.
5. Rain and reflection stay pixel-budget only: adaptive resolution handles a slow frame, never draw distance.
6. The slice (0-1,100 m) is measured first; the same numbers then apply to the full loop.

## 7. Free tools installed this turn (Aryan approved)

| Tool | State | Where |
| --- | --- | --- |
| Python `numpy` 2.5.5, `Pillow` 13.0.0 | Installed with `python -m pip install numpy pillow` (default Python 3.15) | site-packages |
| `ffmpeg` 9.1 essentials (gyan.dev build) | Downloaded and unpacked; added to the user `Path` | `tools/ffmpeg/ffmpeg.exe` |

Nothing paid, no account, no admin rights. `tools/relief.mjs` can now find `ffmpeg` after a new terminal is opened.

## 8. Open questions and what I need from Aryan

Ruled by Aryan (2026-12-21):

1. **Lap time -> resolved.** 3 laps and 18 checkpoints stay canon for L-02. The loop is **3.3 km, 6 sectors of 550 m**, so a 3-lap race lands in the 2-4 minute window (target under 4:00). Design tables updated.
2. **Slice landmark -> resolved.** The slice is the **Half Light street (0-550 m) + the Elizabeth Tower with Parliament at the far end (about 960-1,100 m)**.
3. **Condensed geography -> accepted.** Film-like London, not a map; Docklands and Canary Wharf near the City is fine.
4. **Loop wrap -> confirmed** as a joint task with Chat 10 (Gameplay) and World (L-03), with a handover note. The 24 km Passo Sera route must behave exactly as before and all 400 tests stay green. Passo Sera stays as a bonus/test map.
5. **Exporter -> resolved.** Chat 7 owns the Blender → game `.bin` exporter; World supports formats only.

Still open:

6. **Race pace for under 4:00.** The 1:15-1:25 lap target needs about 140-160 km/h average. Confirm the intended car and grip level for L-02, or accept a slightly longer race (up to about 4:30 at 130 km/h average).

## 9. Method

- Design only this turn. No file under `game` was changed. No Unreal file was touched. No Python library or ffmpeg was used on game files.
- Story places and mission facts come from `STORY_BIBLE.md` and `MISSION_DESIGN.md`. Asset facts come from the files listed in section 1. Measured numbers come from `STRADA_WEB_RUN.md` and `STRADA_WEB_ENVIRONMENT.md`.
- British spelling and simple sentences follow the repo style.
- 2026-12-21 update: Aryan's rulings 1-5 applied (3.3 km loop, 550 m sectors, slice 0-1,100 m, open questions closed). The slice assets v001 (Half Light bar front and terrace block) are described in `assets/london/slice/README.md`; no game code changed.
