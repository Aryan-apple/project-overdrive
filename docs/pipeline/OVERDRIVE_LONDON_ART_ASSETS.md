# Project Overdrive — London art direction: asset families and gap list

Date: 2026-12-22. Author: Buffy (Chat 7 lane: London street assets, props, Blender, vehicles).
Status: deliverable 5 (asset half), with companion deliverable 7 in
[OVERDRIVE_NIGHTLIFE_PLAN.md](OVERDRIVE_NIGHTLIFE_PLAN.md). Docs only. No game code edited.
No London map rebuilt. No canon text changed. Checkout note: other lanes committed `b389d47`
(v005 shop kit import) and `c75ea3e` (Half Light lighting, shop bays, facade UVs) while this doc
was written. My asset copies are in history; no game code came from this lane.

Read with: [OVERDRIVE_LONDON_RENDERING.md](OVERDRIVE_LONDON_RENDERING.md) (rendering design and
budgets), [OVERDRIVE_ART_BIBLE.md](OVERDRIVE_ART_BIBLE.md) (look rules), [OVERDRIVE_LONDON_TRACK.md](OVERDRIVE_LONDON_TRACK.md)
(loop, sectors, story places), [OVERDRIVE_PERF_BASELINE.md](OVERDRIVE_PERF_BASELINE.md) (gate),
[OVERDRIVE_LONDON_FREE_ASSETS.md](OVERDRIVE_LONDON_FREE_ASSETS.md) (free source research),
[LONDON_V004_ASSETS_PLACEMENT_PLAN.md](LONDON_V004_ASSETS_PLACEMENT_PLAN.md),
[LONDON_IMPORT.md](LONDON_IMPORT.md), [LONDON_SHOPFRONTS.md](LONDON_SHOPFRONTS.md).

## 0. Short answer

- The slice kit is a good base. It covers only **15 of 42 chunks (0-14)**. Chunks 15-41 still draw
  the grey-box. Measured from `assets/london/import/v001/manifest.json`:
  15 real chunks, 81 blocks, 424,149 LOD0 triangles total, worst chunk 0 with 44,381 LOD0
  triangles, 57 props, 52 lamp records, 73 road paint strips.
- **Building kit v007 built 2026-12-22 (not imported yet).** `assets/london/v007/` holds 11
  original variants for the five missing families, 22 GLBs (LOD0 + LOD1), 37,218 / 4,382 tris
  measured, all materials already in the importer table, no new atlas pages. Runtime copy,
  kit manifest and 159-block placement on chunks 15-41 are in `game/public/london/v007/`.
  Facade update 2026-12-22: the masonry and unlit glass faces use the new v008 facade
  texture set (`assets/london/v008`: 6 tiles x basecolor + normal + roughness, 18 x 1,024 px
  seamless, 12,679,994 B; triangle counts unchanged). Needs importer atlas pass and perf
  probe (section 4 and section 8).
- Keep what works. The renderer draws four merged material families per chunk per LOD
  (`masonry`, `trim`, `glass`, `glow`). New assets must merge into these families, or into the
  v005 shop channels. Do not add one draw per window, awning or lamp.
- Top missing families, in order:
  1. **Buildings for chunks 15-41.** 4-6 storey brick and stone blocks, stucco terraces, City
     office frontage, Canary Wharf glass/tower base, Docklands warehouse and rail shed.
  2. **Street furniture and variety.** A distinct modern LED lamp mesh, 8-10 invented fascia
     names (only 3 exist), a prop instancing path for v004, street-name plates, beacon,
     bus shelter, planters, outdoor seating.
  3. **UK moving traffic.** Black cab, double-decker bus, hatchback/van LITE models. The v006
     staged Vinish models are 596-844 triangles. That is a start, not a playable LOD0.
  4. **Commercial depth.** More lit interior cards (dining, office floors through glass) and a
     3D Half Light pub interior for close-ups.
  5. **Near landmarks.** Tower Bridge (drivable span, 1,650-1,770 m) and London Eye silhouette
     (South Bank, 1,140-1,440 m), with LOD chains.
- Licence status: `assets/london/v006` README was corrected on 2026-12-22 by Chat 7 per
  HEADMASTER ruling 4. It lists 14 Vinish models (CC BY 4.0, credit required, credit line per
  piece) and 2 `3dmr` files with no licence statement. Those 2 are on hold. See section 7.

Every number marked **measured** comes from a README, stats JSON, manifest or source read on
2026-12-22. Numbers marked **(estimate)** are design targets, not test results.

## 1. What the renderer can draw today (asset contract)

Read from `game/src/city.js`, `game/src/london-surface.js`, `game/src/london-pack.js`,
`game/src/london-shops.js` (committed `b389d47`, wired `c75ea3e`), `game/src/renderer.js`,
`game/src/surface.js`, `game/src/light.js`, `game/src/fidelity.js`.

| Fact | What it means for assets |
| --- | --- |
| LDN1 geometry is merged per chunk per material family: `masonry` (0), `trim` (1), `glass` (2), `glow` (3). Kit LDN1 is not loaded at runtime. | New building and prop art must merge into these families by chunk. A 16-material GLB is fine as source, not as runtime. |
| `london-surface.js` adds ground family 4. It samples `masonry_atlas` (2,048 x 1,024), `data_atlas` (2,048 x 1,024) and `trim_atlas` (1,024 x 1,024), plus the 8 lamp pools and 4 lamp shadow tiles. | Facade and ground materials are already in place. Extend the atlases and tone ids, not the shader. |
| Chunk LOD bands (`city.js` `nextBand`): LOD0 under 120 m, LOD1 120-350 m, LOD2 350-900 m, skyline layer beyond 900 m. Mirror pass uses LOD1 within about 267 m. Probe pass uses LOD2. Shadow pass draws LOD0 `masonry` and `trim` only. | Every repeated piece needs LOD0 and LOD1 at the same pivot. LOD2 is one merged silhouette per chunk. Emissive parts are never in the shadow pass. |
| Budgets in `OVERDRIVE_LONDON_RENDERING.md` section 6.2: 30-60k LOD0 tris per chunk (cap 80k), <= 4 draws per pass per chunk (hard 6), 5,000 records per chunk, instanced sets target 28 (cap 32), atlases <= 2,048 px, High texture gate <= 520 MB. | A full chunk must stay under 80k LOD0 tris. The worst real chunk is 44,381 today. |
| v005 shop pieces are merged per chunk in `london-shops.js` into `interiors`, `signs`, `flat`, `spill` channels at LOD0 and LOD1, plus one additive `halo` mesh for manifest lamps and fixtures. Extras are hidden in the shadow pass. At LOD2 only `shop_interiors` LOD1 stays visible. | There is room for shopfront glow, but it adds extra chunk draws on top of the 4-family budget. Count it and measure it. |
| In `CITY` mode the renderer builds a no-op `nature` with `sets: []` (`renderer.js`). | There is no instanced prop path on London today. v004 cannot be placed without a new props module (new file) or import into chunk packets. |
| Emissive values come from `KHR_materials_emissive_strength`. The v001 emissive table has `windowWarm` 2.2, `halfLightSign` 1.6, `halfLightLamp` 3.2, `lampGlass` 3.0, `signalRed` 4.0. Post bloom threshold is 1.4. | Keep strengths in the 1.3-3.2 range. Values far above that clip to white and break the "one warm accent" rule. |
| Real chunks draw from `packChunk(i)`; the rest fall back to `chunkBlocks(i)` grey-box. | Asset work can land now; chunks 15-41 turn real only when the pack includes them. |

## 2. Districts and their reason to exist

The loop has six sectors (`OVERDRIVE_LONDON_TRACK.md` section 2.2) and 42 chunks of 80 m
(chunk 41 is 20 m). Every asset family below names the Story Bible or mission place it
serves. No asset goes on the loop "for filler".

| District | Loop range (chunks) | Story places (source) | Look and materials | Allowed, and not allowed |
| --- | --- | --- | --- | --- |
| **North London / The Half Light** | Sector 1, d 0-550 (chunks 0-6) | The Half Light bar at d = 0 (Story Bible 6, L-01); Daniel's garage mews at d ~ 250 (L-04); police impound gate at d ~ 480 (L-06); Camden join at d ~ 550 | Victorian brick and stock-brick terraces, pub front in oxblood 94,26,32 and cream, warm sodium lamps, wet black road | Terraces, pub, shopfront glow, mews, yard fences, parked cars. No glass towers, no bright neon. |
| **Westminster** | Sector 2, d 550-1,100 (chunks 7-13) | Camden at the join (L-06); stucco terraces, park strip 640-800; Parliament 1,000-1,068; Elizabeth Tower at d ~ 1,140 (slice, L-03 route) | Stucco/render and Portland stone, park railings and plane trees, stone ranges, lit clock dial | Stucco and stone blocks, trees, railings, benches, bus stops, warm/white shops. Green/cream awnings. No neon and no awnings on the park strip or Parliament stone. |
| **South Bank** | Sector 3, d 1,100-1,650 (chunks 14-20) | River Thames, South Bank, London Eye silhouettes; bridge at 1,100; embankment road to 1,650 | River wall, railings, wharf conversions, low riverside commercial, open bright gap in the lap | Riverside railings, benches, trees, 1-2 cafe/bar fronts, boats, landmark silhouette. No shop spill on water edges or bridge spans. |
| **Tower Bridge and the City** | Sector 4, d 1,650-2,200 (chunks 20-27) | Tower Bridge 1,650-1,770; City 1,770-2,200 (end of L-03, start of L-07); City tunnel 2,040-2,150 | Stone bridge, tighter City streets, stone office grids and dark glass towers on the skyline, cool LED and cyan accents | Office frontage, City skyline towers, cyan `NORTH STAR NEWS` + slate/cyan awnings on City shops. Glass towers only at Canary Wharf and the City skyline slots. Keep emissive geometry out of the tunnel unless the tunnel task asks. |
| **Docklands** | Sector 5, d 2,200-2,750 (chunks 28-34) | Old film set warehouse and yard 2,220-2,370 (Prologue, L-01); rail yard and dock circuit 2,370-2,550 (L-02, L-05); dock basin and cranes 2,550-2,630; Canary Wharf and underground service road 2,630-2,830 (L-07) | Brick warehouses, corrugated sheds, wet concrete, containers, dock water, glass towers at Canary Wharf | Warehouses, sheds, fences, gantries, containers, tower bases and lit lobbies at Canary Wharf. No shop glow on warehouse, yard, dock or tower walls. |
| **Camden return** | Sector 6, d 2,750-3,300 (chunks 35-41) | Service-road exit 2,750-2,830; Adrian's yard gates ~ 2,870 (L-08); viaduct over rail cut; drop back to Half Light street and finish at d = 0 | Yard gates and hut, viaduct piers, brick/stone return blocks, final terrace run | Yard fences, warm shop interiors only where street shops exist, viaduct, terraces. Keep story gates clear and do not duplicate a sign across the chunk 41/0 wrap. |

**Mayfair note.** The standing directive names Mayfair as one of the London districts. The
Story Bible London places and the 3.3 km loop do not name a Mayfair sector or place. L-03 is
the "West London to the City" delivery route. Do **not** add a Mayfair set or a Mayfair
sign to the loop without a HEADMASTER ruling. Keep the Mayfair language (cream stucco
terraces, red-brick mansion blocks, embassy railings, quiet expensive shopfronts) in reserve
for a future L-03 route or track expansion. Until then the City/Westminster edge uses a
restrained version of the same stone and stucco families.

## 3. Asset families and gap list

Legend: **Have** = suitable for the slice now. **Needs upgrade** = exists, but has a named
gap. **Missing** = no web-ready asset. Budgets for missing items are targets (estimates),
not measurements.

Budget rules used in the tables:

- Facade bay/module LOD0 1,500-4,000 tris. Parade or block LOD0 4,500-12,000 tris. LOD1 about
  8-10 % of LOD0 (slice terrace: 4,732 -> 392 = 8.3 %). LOD2 one silhouette of 120-250 tris.
- Street prop LOD0 <= 500 tris, LOD1 44-150 tris (v002 rule). Hero story prop <= 4,000 tris
  (Half Light 1,882). Landmark tower <= 8,000 LOD0, palace/range <= 16,000 LOD0, whole
  skyline layer <= 60k tris.
- Atlases <= 2,048 px. One decoded 2,048 x 2,048 RGBA page with mips is about 22.4 MB
  (rendering doc section 3.5). London texture budget about 64 MB; High gate 520 MB.

### 3.1 Architecture

| Item | Status | What we have (measured) | Target budget | Story reason | Action |
| --- | --- | --- | --- | --- | --- |
| Victorian brick terrace parade (24.4 m, 7 houses) | Have, needs upgrade | v001 `terrace_block`: 4,732 / 392 tris; 7 tones, 7 x 1,024 px tiles packed into masonry 2,048 x 1,024 + data 2,048 x 1,024; house grid 3.2-3.6 m | 4,500-9,000 / 390 / 120 tris per parade | Half Light street chunks 0-6 | Add 4-6 storey variants (Art Bible says 4-6 storeys; slice is 2-3) and 2-3 more parade patterns so no row repeats. Keep the 7 tones. |
| Stucco terrace / cream render bay (west London, Westminster edge) | Have v007, not imported | v007 `stucco_bay_cream_v007`, `stucco_bay_stone_v007`: 2,808 / 260 tris each, 12.92 x 7.84 x 13.08 m bounds, render and Portland tones, bay window column, portico door, stucco bands | 2,000-4,500 / 300 / 80 tris per 12 m bay (estimate) | Westminster 550-960, park edge 640-800, Camden return | Built. Needs LDN1 import and placement in chunks 15-41 (not on shop parades). |
| Brick and stone mansion block, 4-6 storeys (flats over shops) | Have v007, not imported | v007 `mansion_block_brick_5s_v007` 6,386 / 742 tris (5 storeys, 25.40 x 12.58 x 17.12 m), `mansion_block_stone_6s_v007` 7,192 / 768 tris (6 storeys, 25.72 x 12.58 x 20.12 m); 7 bays of 3.486 m; open ground-floor shop bays with fascia band 2.90-3.46 m for v005 cards and awnings | 6,000-12,000 / 600-900 / 120-250 tris per block (estimate) | Chunks 15-41 vacancies, Camden return, City fringe, Westminster side streets | Built. Needs LDN1 import and placement; shop bays match the v005 kit. |
| Corner pub / shop terrace (generic, non-hero) | Missing | Hero Half Light only: 1,882 tris (1,284 front + 598 glow), 2,048 colour + 1,024 normal/rough, no LOD | 2,000-4,000 / 300 / 100 tris (estimate) | Neighbours of The Half Light, Camden, South Bank | Export one generic corner pub and one double-bay shop terrace. Do not copy the Half Light name or sign. |
| City office block / curtain wall (near, LOD0/LOD1) | Have v007, not imported | v007 `city_office_stone_6s_v007`: 3,896 / 416 tris, 18.27 x 12.99 x 23.00 m, Portland stone grid with lit/unlit floor rows; `city_office_glass_8s_v007`: 3,396 / 384 tris, 22.88 x 15.35 x 29.40 m, dark glass ribbons, canopy, rooftop plant. Far skyline still 9 towers, 436 tris, 1,024 atlas | 2,500-5,000 / 400-700 / 100-200 tris per block (estimate) | City 1,770-2,200 (L-03/L-07), tunnel portals at 2,040-2,150 | Built. Needs LDN1 import and placement; LOD1 is 11 % of LOD0 (416 / 384 tris), just under the 400-700 estimate. |
| Canary Wharf glass tower base and lobby | Have v007, not imported | v007 `canary_wharf_base_glass_v007`: 3,336 / 392 tris; `canary_wharf_base_lobby_v007`: 3,460 / 416 tris; both 23.08 x 15.80 x 13.80 m bounds with 1.8 m entrance canopy, double-height lobby glazing, lit band, pylon caps. Skyline towers unchanged | 3,000-6,000 / 500 / 150 tris per near base (estimate) | Canary Wharf 2,630-2,830 (L-07), service road entry | Built. Needs LDN1 import and placement. Glass towers stay only in this district and the City skyline slots. |
| Docklands warehouse, rail shed, yard shed | Have v007, not imported | v007 `docklands_warehouse_brick_v007`: 1,676 / 218 tris, 25.10 x 11.10 x 12.10 m; `docklands_rail_shed_v007`: 1,220 / 334 tris, 25.04 x 8.72 x 8.35 m; `docklands_yard_shed_v007`: 1,040 / 192 tris, 14.58 x 8.04 x 6.80 m. Repo Unreal models not ported | 1,000-3,000 / 250 / 80 tris each (estimate) | Film set 2,220-2,370 (Prologue), rail yard 2,370-2,550 (L-02, L-05), Adrian's yard ~ 2,870 (L-08) | Built in v007. Needs LDN1 import and placement. Rail shed LOD1 is 27 % of LOD0 (flat walls need little cut). |
| Civic stone: Parliament and Elizabeth Tower | Have, needs upgrade | Tower 770 / 158 / 84 tris; Parliament riverside 3,520 / 734; bay module 232 (no LOD1); clock dial 512 px | Tower <= 8,000 LOD0; range <= 16,000 LOD0; bay LOD1 <= 60 tris | Westminster slice end d 960-1,100, tower d ~ 1,140 | Add LOD1 for the bay and LOD2 for Parliament. Raise tower detail for the 150 m shot without passing 8k tris. |
| Window kit: sash frames, sills, lintels, bay windows, dormers | Needs upgrade | v001 windows in mesh; v004 `window_sill` 48 / 12, `cornice_3m` 120 / 24; repo facade detail kit (9 pieces) is Unreal-only | 40-120 / 12-24 tris per modular piece | Every terrace, stone and mansion block | Export bay windows, dormers and sash frame modules for the new 4-6 storey blocks. Use the trim family. |
| Roofs, chimneys, pots, parapets, roof plant, lift overruns | Needs upgrade | v001 chimneys and pots built in; v004 `chimney_stack` 84 / 24; no roof plant | 30-150 / 12-30 tris per piece | Roofscape in S3/S5, City and Docklands blocks | Add roof plant boxes, tanks and lift overruns for taller blocks. Art Bible: chimney stacks with pots on terraces. |
| Entrances, doors, porticos, garage roller door | Needs upgrade | v005 glazed doors 96 / 62 and 130 / 62; v001 doors; repo garage kit is Unreal-only; v006 `rollershutter_window_01` 1,110 tris (CC0 candidate) | 100-300 tris each | Daniel's garage (L-04), shop doors, Half Light side door | Re-export the garage roller door. Gate the v006 shutter on a no-graffiti/no-brand check. |
| Shopfront bays, fascias and awnings | Have | v005: 3 fascias 62 / 14, 3 awnings 232 / 120, 64 / 32, 2 doors, spill; v004 blank sign and awning 180 / 72 | Existing counts; one merged shop channel per chunk | Active commercial frontage on all sectors | Add 2 more shopfront bay shapes (corner wrap, double bay) and more invented names (see 3.4). |
| Balconies, fire escapes, drainpipes, wall lamps, meter boxes, sign brackets | Missing in web (own repo kit exists) | Repo rooftop detail kit: 15 pieces, 5,868 tris, 122 placements (Unreal only) | 60-400 / 20-80 tris per piece | Terrace back streets, warehouse conversions, dock sheds | Re-export the 15 repo pieces to trim family. No new Blender art needed. |
| Near landmarks: Tower Bridge, London Eye, St Paul's, Shard | Missing in web | v003 skyline 9 towers 436 tris; own repo landmark FBX; v006 staged models (section 4) | Bridge 8,000-12,000 LOD0, LOD1 <= 6,000, LOD2 <= 1,500; towers as skyline (estimate) | Tower Bridge 1,650-1,770 (Sector 4); London Eye 1,140-1,440 (Sector 3); City skyline (L-03/L-07) | Re-export own Tower Bridge with a drivable deck. Add one London Eye silhouette. Check every v006 model licence first. |

### 3.2 Road and kerbside

| Item | Status | What we have (measured) | Target budget | Story reason | Action |
| --- | --- | --- | --- | --- | --- |
| Asphalt surface and variation | Have | STRADA `roadFrag` wet asphalt, puddles, rings, mirror; v006 `asphalt_03` 2K diffuse/normal/rough (CC0, staged) | Shader, no new mesh | Whole loop | Keep `roadFrag`. Use v006 only as a bake/reference for patch and wear variation. No shader edit from this lane. |
| UK road paint | Have, needs upgrade | v002 `uk_road_paint_set_v001`: 43 tris, 7 marks (edge lines, double yellow, centre dashes, zebra, stop line, give way, lane arrow); 73 strips placed in chunks 0-14; quads 6 mm over the camber | Existing 43 tris per 15 m strip; no LOD | Whole loop; 220 strips planned | Add box junction, bus stop box, cycle symbol, turn arrows and worn paint. Paint has no pool/shadow data today. |
| Kerbs, pavements, tactile panels, dropped kerbs | Needs upgrade | v002 pavement kit 1,700 tris (4 objects); v003 ground tiles 38 / 28 tris; current ground is drawn by London ground family 4, kits are not placed | Ground merged into family 4; kerb/tactile pieces <= 1,300 tris | Every chunk; dropped kerbs at garage mews 244-262, side street 404-416, impound 470-492 | Decide one ground method. If family 4 stays, add dropped kerbs and tactile panels at the three kerb drops and crossing points. Add damp/puddle decals. |
| Drains, gullies, manholes, gutter grates | Needs upgrade | v002 `Drain_Grating` 168 tris (1 object); repo own manhole, gully, drain are Unreal-only | <= 100 tris each, trim family | Gutter line both sides, wet-street close-ups (S1/S4) | Re-export the repo pieces. Place at gutters every 20-30 m, clear of crossings. |
| Bollards | Have | v002 330 / 62 tris; 23 placed in slice; 84 planned | Existing | Kerb ends, corners, crossings; impound and yards | Place per v004 plan (2 per chunk at +24 m and +56 m). |
| Street lamps | Have, needs upgrade | v002 Victorian lamp 562 / 102 tris, `LampPoint` at 4.78 m, sodium 255,196,120 at strength 3.0; 52 lamp records in slice (6 Victorian outside the bar, 46 modern kind); 150 planned | 300-600 / 102 tris | Every pavement; 3 Victorian lamps outside Half Light | Add a **distinct modern LED lamp** mesh (records already use kind `modern`, but the kit has one lamp mesh). Add wall bracket lamps for mews and yards. |
| Crossings and traffic signals | Have, needs upgrade | v002 `traffic_light` 292 / 104 tris, red lens lit `signalRed` 255,48,44 at 4.0, amber and green dark; 6 placed at 3 kerb drops; repo `london_street_beacon_v001` Unreal-only | Existing counts; animated lens split adds 6 tris | Controlled crossings near d 244, 404, 480, 550, 1,650, 2,370 | Keep the one-red-lens rule. Add a Belisha beacon for zebra crossings and a lens split mesh for animation (see nightlife plan). |
| UK signs and street plates | Have, needs upgrade | v002 6 plates, 500 tris total: 20 mph, 30 mph, bend left/right, one way, keep left; `uk_signs_sheet_1024.png`; 13 placed in slice; repo has 15 signs (702 tris) Unreal-only; 24 groups planned | 60-104 tris per sign, 1,024 px sheet | Speed changes, junctions, crossings, one-way | Add street-name plates, no-entry, bus/loading plates and direction boards. No real transport logos. |

### 3.3 Urban street life

| Item | Status | What we have (measured) | Target budget | Story reason | Action |
| --- | --- | --- | --- | --- | --- |
| London black cab | Missing | v006 `city-black-cab.glb`: 596 tris, 231,012 B, Vinish CC BY 4.0 (bounds 2.4 x 5.6 x 1.86 m, base plane included) | 1,500-3,000 LOD0, <= 800 LOD1 (estimate) | Every street; prologue ends with Isabella leaving in a taxi | Build or upgrade a LITE cab with glass, lit lens faces and a shared 1,024 atlas. Do not use the raw 596-tri mesh as the LOD0. |
| Double-decker bus | Missing | v006 `double-decker-bus.glb`: 844 tris, 242,420 B, Vinish CC BY 4.0 (3.2 x 12 x 4.26 m) | 2,500-4,000 LOD0, <= 1,200 LOD1 (estimate) | Westminster and City background life, bus stop bays | Upgrade with window band and lit interior texture. No operator logo or route text from a real company. |
| Parked cars | Have | v004 three tones: 448 / 264 tris each, 24 GLBs, 3,148 / 1,520 total; 107 planned; GLBs now in `game/public/london/v004/exports/` (commit `2c8448b`) | Existing; optional van/hatch/estate 450-700 tris (estimate) | Kerbside bays, garage mews, yards | Add one van and one hatchback variant. Lamps stay unlit. Needs the props placement path (section 5). |
| Bus stop flag and shelter | Needs upgrade | v002 `bus_stop` flag 152 / 58 tris + `bus_stop_flag_512.png`; 12 stops planned at d = 120+550n and 395+550n | Flag existing; shelter 300-500 tris (estimate) | 12 stops around the loop; Half Light street stop | Flag is ready. Shelter, timetable case and advert panel are missing (no asset in v006). |
| Phone boxes | Have | v002 `phone_box` 400 / 44 tris (K6-style, own `TELEPHONE` strip 512 px); 3 placed | Existing | Garage mews ~ 244, South Bank ~ 1,485, Adrian's yard approach ~ 2,870 | Keep. v006 `red-phone-box.glb` 1,504 tris (CC BY 4.0) is a possible hero version; pick one, do not place both. |
| Litter bins, post boxes, benches, bollards | Have | v002 bin 420 / 94, post box 398 / 78, bollard 330 / 62; v004 bench 200 / 140; plans: 42 bins, 12 post boxes, 84 bollards, 12 benches | Existing | Half Light street; park; Parliament Square; embankment | Place per v004 plan. Benches face the park or river. |
| Railings and fences | Have | v004 railing 3 m 328 / 80 tris; fence 3 m 388 / 80 tris; plans: 308 railings and 135 fences | Existing | Park 640-800; Parliament 980-1,100; Thames 1,120-1,640; bridge parapets; impound, film set, rail yard, Adrian's yard | Place per v004 plan; leave crossing breaks. |
| Street trees (plane trees) | Have, needs upgrade | v004 `street_tree_plane_a/b`: 228 / 148 tris each; 30 planned (12 park, 6 Parliament, 12 river) | 228 LOD0 works at speed; one hero tree 1,500-2,500 tris (estimate) | Park strip, Parliament Square, river | Proposal: hero tree for the park edge near the camera, v004 trees beyond 40 m. No `nature` sets exist in `CITY`; needs the props path. |
| Planters and outdoor restaurant furniture | Missing | None in web kit; repo `london_bar_props_set` is interior-only (16 pieces, 1,514 tris) | Chair <= 150, table <= 300, planter <= 250 LOD0 (estimate) | Outside Half Light and South Bank cafe frontage | 2-3 set clusters only on the benchmark street. No clutter on pavements elsewhere. |
| Yard and street-works clutter | Missing in web (own repo props exist) | Repo `assets/blender/exports/roblox/street_props/`: crate, pallet, builder's skip, traffic cone, works barrier, heras fence, streetlight (own work) | <= 250 tris each | Daniel's garage mews (L-04), impound (L-06), film set (Prologue), rail yard (L-02/L-05), Adrian's yard (L-08) | Re-export the 7 props as GLB v007 with LOD1. |

### 3.4 Commercial, interiors and signage

| Item | Status | What we have (measured) | Target budget | Story reason | Action |
| --- | --- | --- | --- | --- | --- |
| Lit shop interiors (cards behind glass) | Have | v005 4 types (cafe, bar, takeaway, newsagent): 110 / 14 tris each; `shop_interiors_atlas_1024.png` 1,024 x 1,024; emissive 1.8. README calc: 2.2 m panel at 30 m is about 76 x 60 px at 1,440 x 810, 70 deg FOV | Existing; 2 more cards at 110 / 14 tris | Half Light street shops, Westminster, South Bank, City newsagent, Camden | Runtime merge is committed (`src/london-shops.js`, `b389d47`; wired `c75ea3e`). Add one dining card and one off-licence/launderette card for loop variety. |
| Invented shop sign fascias | Have, needs upgrade | v005 3 names: THE COPPER MUG (warm white 1.9), RED KITE CAFE (red 1.35), NORTH STAR NEWS (cyan 1.35); `shop_signs_atlas_2048x256.png`; 62 / 14 tris each | 62 / 14 tris each; same or second 2,048 x 256 page | Neighbouring businesses only, never replaces the Half Light sign | Add 5-7 more invented names (barber, books, bakery, green grocer, pharmacy, wine) so no name repeats in one view over 42 chunks. |
| Awnings | Have | v005 oxblood/cream 232 / 120 (bulbs 2.6), green/cream 232 / 120, slate/cyan 64 / 32 (edge 1.7) | Existing | Half Light terrace (oxblood/cream); Westminster (green/cream); City (slate/cyan) | Place sparsely: about 30 % of lit bays in `planChunk`. No awnings on bridges, park railings or Parliament stone. |
| Warm pavement spill | Have | v005 3 x 1.5 m card, 2 / 2 tris; `shop_pavement_spill_512x256.png` 512 x 256; emissive 1.3 | Existing | Wet pavement under every lit window on the benchmark street | One spill per lit bay. Keep clear of drains, tactile panels and road paint. Runtime uses additive blending. |
| Doorways | Have | v005 single-lantern 96 / 62 tris, double-glazed 130 / 62 tris; glass 1.8 and 1.7 | Existing | Pub and shop doors; dark bays | Door bays are every third bay in `planChunk`. |
| Half Light pub interior (3D room) | Missing in web | v005 bar card only; repo has 16 bar props (1,514 tris) and `london_int_half_light_room_v001.glb` (Unreal only) | 3,000-6,000 tris, own 1,024 atlas (estimate) | The Half Light at d = 0 (L-01, Elias's workplace) | Build one real room for hero stills and cutscenes. Street driving keeps the bar card. |
| Office interiors through glass (City, Canary Wharf) | Missing | None; far skyline atlas has ~22-30 % lit windows painted in the texture | 2 lobby cards at 110 tris + lit floor/band mask in office facade atlas | City 1,770-2,200, Canary Wharf 2,630-2,830 (L-07) | Paint lit floor bands and blinds into the office facade data cells. Add 1-2 lit lobby glow cards near the L-07 service road entry. |
| Lit adverts and bus shelter panels | Missing (low priority) | None | 1 quad per shelter panel, 1,024 px atlas if used | Bus stops (12 planned) | Only a bus-shelter timetable/ad panel. No billboards or big adverts unless a Story Bible place asks. No real brand or logo. |
| 3D window displays | Missing (low priority) | None | Skip at street speed | Shop windows | The v005 cards read at 30 m. Do not model window displays until a review of the benchmark street asks for them. |

## 4. Inventory against existing kits (v001-v006)

| Kit | What is in it (measured) | Runtime state (2026-12-22) | Gaps |
| --- | --- | --- | --- |
| **Slice v001** | Half Light front 1,882 tris (1,284 + 598 glow), 2,048 colour + 1,024 data maps; terrace block 4,732 / 392 tris | Imported into pack `v001`, chunks 0-14 | Terrace 2-3 storeys only; one parade pattern; no explicit LOD2; Half Light has no LOD and no 3D interior |
| **Slice v002** | Victorian lamp 562 / 102; furniture: post box 398 / 78, bin 420 / 94, bollard 330 / 62, signal 292 / 104, bus flag 152 / 58, phone kiosk 400 / 44; pavement kit 1,700; paint 43; 6 signs 500; 4 texture sheets <= 1,024 px | Imported into pack `v001`, chunks 0-14 | No modern LED lamp, no shelter, no street-name plates, no beacon, pavement kit not placed |
| **Slice v003** | Elizabeth Tower 770 / 158 / 84; Parliament riverside 3,520 / 734 + bay 232 (LOD0 only); skyline 436 (9 towers, 1,024 atlas); ground tiles 38 / 28 | Imported into pack `v001` | Bay has no LOD1; Parliament has no LOD2; ground tiles not placed; skyline reads only beyond the rain fog |
| **Props v004** | 12 variants, 24 GLBs, 3,148 / 1,520 tris: 2 plane trees 228 / 148, railing 328 / 80, fence 388 / 80, bench 200 / 140, blank sign+awning 180 / 72, chimney 84 / 24, sill 48 / 12, cornice 120 / 24, 3 parked cars 448 / 264 | Runtime GLBs + README copied to `game/public/london/v004/` and committed on `overdrive` (`2c8448b`); **not placed** | No placement path in `CITY` (no instanced sets); trees simple; blank signs; cars low detail; headlights unlit |
| **Glow kit v005** | 13 variants, 26 GLBs, 1,382 / 496 tris: 4 interiors 110 / 14, 3 fascias 62 / 14, 3 awnings 232 / 120 and 64 / 32, spill 2, 2 doors 96 / 62 and 130 / 62; 3 atlases 1,024 x 1,024, 2,048 x 256, 512 x 256; emissive 1.3-2.6 | Runtime GLBs + atlases + README copied to `game/public/london/v005/` (`2c8448b`, `c2d3a07`). `shop-kit.json`, `src/london-shops.js` and `tools/strada/import-london-v005.mjs` were committed by another lane (`b389d47`) and wired into `city.js`/`main.js` in `c75ea3e` | Only 4 interior types and 3 sign names; flat cards, no 3D interior; shop draw count and London perf probe not measured yet |
| **Buildings v007** | 11 original variants, 22 GLBs, 37,218 / 4,382 tris: stucco bay x2 2,808 / 260; mansion brick 6,386 / 742; mansion stone 7,192 / 768; office stone 3,896 / 416; office glass 3,396 / 384; Canary glass 3,336 / 392; Canary lobby 3,460 / 416; warehouse 1,676 / 218; rail shed 1,220 / 334; yard shed 1,040 / 192. Source `.blend`, build/verify/render scripts, contact sheet and README in `assets/london/v007/` | Built and verified 2026-12-22 (`verify_glb.py` exit 0; materials all in importer table; LOD bounds within 0.15 m). **Not imported or placed**; nothing copied to `game/public` | Needs v007 `ASSETS` entries and a placement pass in the importer, LDN1 pack rebuild, then a budget/perf probe. LOD1 shares are 9-13 % except rail shed 27 % |
| **Free sources v006** | Staged sources, not a runtime pack. Poly Haven CC0: roller shutter 1,110 tris, asphalt 03 maps (2K), brick pavement 04 maps (2K), night HDRI 2,048 x 1,024 (reference only). Extra files added 2026-12-22: 14 Vinish GLBs (CC BY 4.0, 411-51,281 tris; see section 7) and 2 `3dmr` GLBs (ON HOLD, no licence statement) | Not imported. README corrected 2026-12-22 by Chat 7 per HEADMASTER ruling 4: Vinish CC BY 4.0 with credit line per piece, `3dmr` on hold | Vinish source pages to re-check before use; `3dmr` on hold; all need LDN1 atlas packing and LODs |
| **Repo own work (Unreal-era, not web)** | Landmarks (Big Ben, Tower Bridge, admiralty, Nelson, Buckingham, gantries), 24 street pieces, roof detail kit 15 pieces / 5,868 tris, bar props 16 pieces / 1,514 tris, interior rooms | Not in the web build | Re-export to GLB v007+ with LOD1 where needed; no new modelling for most of it |

## 5. Budgets and installation rules for new assets

1. **Naming and version.** New work goes in `assets/london/v007/` (or later). Do not edit v001-v005. Each asset has LOD0 and LOD1 at the same pivot. GLB 2.0, metres, +Y up.
2. **Merge target.** Buildings and props merge into `masonry`, `trim`, `glass`, `glow` per chunk. Shop pieces merge into `interiors`, `signs`, `flat`, `spill`. Nothing becomes a unique material at runtime.
3. **Per-chunk limits.** <= 80k LOD0 tris, <= 4 family draws per pass (hard 6), <= 5,000 records. Reserve headroom for shop channels: estimate +2-4 draws per chunk where shops are lit. Measure with `tools/budget.mjs` when the checkout is quiet.
4. **Atlas pages.** Reuse `masonry_atlas` + `data_atlas` (2,048 x 1,024 each) for facade tones. Reuse `trim_atlas` 1,024 x 1,024 for flat props. New pages need a licence row and a memory count: 2,048 x 2,048 RGBA with mips is about 22.4 MB decoded.
5. **Emissive rule.** Use `KHR_materials_emissive_strength`, strength 1.3-3.2 for warm windows/signs, <= 4.0 for signal red. Flag emissive parts no-shadow. No glow without a fixture (Art Bible).
6. **LOD rule.** LOD0 under 120 m; LOD1 120-350 m; LOD2 silhouette 350-900 m. Same pivot and bounds within 0.15 m on rooflines. No cross-fade on opaque facades.
7. **Prop placement.** Needs a new module or chunk packet import. v004 plan totals: 30 trees, 308 railings, 135 fences, 12 benches, 107 parked cars, about 120 chimneys, 480 sills, 150 cornices, 142 shop sets, 150 lamps, 12 signals, 12 bus stops, 42 bins, 84 bollards, 12 post boxes, 3 phone boxes, 24 sign groups, 220 paint strips. Chunks 0-14 already hold 57 props, 52 lamps and 73 paint strips, so reconcile before adding.
8. **Story keep-outs.** Daniel's garage mews (244-262 left), side-street mouth (404-416 right), impound gate (470-492 right), park strip (640-770 left), Parliament Square (985-1,100 left), tower forecourt (1,115-1,170 right), South Bank river edge (1,120-1,480 left), City tunnel (2,040-2,150), dock basin (2,520-2,610 left), return yards (2,750-2,820 left; 2,780-2,860 right). These gaps are in `src/maps/london.js`.
9. **Licence rule.** One row in `docs/knowledge/assets/licences.md` before a file enters the pack. No real brand, logo, operator name or slogan. No AI-generated shipped image.

## 6. Ranked missing asset families

1. **Building kit for chunks 15-41** - kit built in `assets/london/v007/` (2026-12-22). Next: import entries, placement pass for chunks 15-41, pack rebuild and perf probe. Without placement 27 of 42 chunks stay grey boxes.
2. **Prop placement path for v004** (new module, no edit to shared files) plus one modern LED lamp mesh and a hero plane tree.
3. **UK moving traffic LITE models** (black cab, double-decker, hatchback, van) and left-hand lane fit.
4. **More shop variety**: 5-7 invented fascia names, 2 more interior cards, and the 3D Half Light interior for hero shots.
5. **Kerb detail**: dropped kerbs, tactile panels, drains and manholes, Belisha beacon, street-name plates, bus shelter.
6. **Near landmarks**: Tower Bridge drivable span and London Eye silhouette with LOD chains.
7. **Outdoor seating and planters** on the benchmark street, then South Bank; yard clutter re-export for the story yards.
8. **Office floor glow** at City/Canary Wharf and a lit lobby at the L-07 service road entry.

## 7. Licence findings for v006 (2026-12-22)

- `assets/london/v006` was staged for Poly Haven CC0 items. On 2026-12-22 it also holds
  `models/vinish_london/` with 14 GLB files (added 12:19). Each embeds the credit line
  `"<Title>" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0`. Measured sizes:
  `city-black-cab` 596 tris, `double-decker-bus` 844, `red-phone-box` 1,504,
  `portland-stone-row` 411, `brick-warehouse-row` 537, `river-tour-boat` 175,
  `castle-keep` 2,372, `medieval-castle` 22,097, `gothic-clock-tower` 2,380,
  `gothic-riverside-palace` 19,582, `green-iron-bridge` 9,662, `twin-tower-bascule-bridge` 10,912,
  `london-tower-bridge` 51,281, `london-westminster-riverside` 44,985. CC BY 4.0 is allowed
  with a credit line; add licence rows and confirm each source page before use.
- Two files have no usable licence statement: `models/elizabeth_tower_3dmr117_r4.glb`
  (6,194 tris) and `models/tower_bridge_3dmr122_r4.glb` (9,184 tris). Their metadata says
  `SolidCraft 0.53.0 + textures ambientCG (CC0)`. That covers the textures, not the model.
  **On hold. Do not import until the source and licence are recorded.**
- `v006/README.md` was corrected on 2026-12-22 by Chat 7 per HEADMASTER ruling 4 (both the
  `assets/london/v006` source copy and the `game/public/london/v006` copy): 14 Vinish GLBs are
  CC BY 4.0 with the credit line per piece, and the two `3dmr` files are marked ON HOLD with
  no licence. Rows for Poly Haven, Vinish and the `3dmr` hold are in
  `docs/knowledge/assets/licences.md`.

## 8. Rulings and open points (updated 2026-12-22)

HEADMASTER rulings (this date):

1. **Mayfair.** Stays reserve only. Not on the loop, not in the Story Bible, not tracked as a
   district. No action.
2. **Ground.** Keep London ground family 4. Do not place the v002 pavement kit or the v003
   ground tiles.
3. **New modules.** Approved. Chat 13 owns `city.js` until the Half Light street work ends;
   this lane did not edit `city.js` or any shared file. Status: `src/london-signals.js` and
   `src/london-audio.js` were written as new files with tests in
   `tests/london-nightlife.test.js` (9 pass). `src/london-props.js` was already created by the
   v004 import lane (`tools/strada/import-london-v004.mjs`), so this lane did not write or
   touch it. Wiring lines are in the nightlife plan section 6.2.
4. **`3dmr` files.** Stay on hold. Chat 7 corrected the v006 README (section 7).
5. **Budget and probe runs.** Wait until Chat 13 ends. No quiet checkout was requested.
6. **Building kit v007.** Built for chunks 15-41 in `assets/london/v007/` (11 variants, 22 GLBs,
   37,218 / 4,382 tris). Original work, no landmarks, no new atlas pages. Runtime copy,
   kit manifest and 159-block placement on chunks 15-41 in `game/public/london/v007/`
   (`import-london-v007.mjs`, `plan-london-v007.mjs`; `london-buildings.js` swaps grey
   meshes, no `city.js` edit).
7. **Facade texture set v008 and runtime pages.** Own set in `assets/london/v008/` (pack
   `london-facade-v008`, 6 materials, 18 x 1,024 px seamless basecolor + normal + roughness,
   12,679,994 B), built procedurally by `src/make_facade_textures.py`. Re-applied to the 11
   v007 variants. Runtime GLBs are geometry-only after the strip pass: 22 GLBs, 3,097,732 B
   (was 19,706,444 B with 45 embedded basecolor PNGs), 0 images/textures/samplers, v008
   materials keep `baseColorFactor` + scalar `roughnessFactor`; tris 37,218 / 4,382, LOD
   bounds <= 0.15 m; full PBR graphs stay in `london_building_kit_v007.blend`. Runtime pages
   in `game/public/london/v008/` (own set, v001/v007 untouched): 3 pages 2048 x 1024 (albedo
   sRGB, normal linear, roughness linear), 4 x 2 cells of 512 px, content 496 px + 8 px wrap
   gutter, 4,767,312 B on disk, 33.55 MB decoded with mips; `manifest.json` schema v3, README,
   `HANDOFF.md`. GPU decode and kit look test pass in a scratch worktree with the handoff
   change (`assets/london/v008/review/`). Sampling change for chat 13: `tileCell` attribute
   (manifest cells, -1 legacy) + v008 loader + `textureGrad` content-rect recipe in
   `src/london-buildings.js` / `src/london-surface.js`; same 4 materials, 0 extra draws,
   glass uses cell 4. Budget estimate: 33.55 MB fits 64 MB alone, over with the v001 pack
   (94.65 MB); High 520 MB gate estimate 301.3-310.0 MB passes; probe not run.
8. **Street-level detail kit v009.** Own set in `assets/london/v009/` (14 variants, 28
   geometry-only GLBs, 965,668 B): 7 shop bays for 3.6 m and 2.4 m bays (framed glass, lit
   interior cards with shelf / counter / back wall / hanging lamp, fascia, recessed door,
   awning on some), 3 entrances (South Bank stone porch, Camden terrace, plain back street;
   step, surround, fanlight, wall lamp), 4 Docklands / Canary fronts (roller shutter, goods
   door, lit loading bay, plain pier band; high small lit windows). LOD0 9,395 / LOD1 1,206
   tris (12.84 %, worst 16.85 %), 0 images/textures/samplers, baseColorFactor + roughness
   only, all vertices on the 0.1 m grid, base y = 0, pivot on the wall plane. 48 LOD0 lit
   panes (99 tris) pass the shader glow hash. No new atlas page: masonry / glass use v008
   page cells 0-5, trim uses v001 trim cells, 7 `M_V009_*` names map to existing trim
   cells (`runtime_trim_from`). Runtime in `game/public/london/v009/` (`detail-kit.json`,
   manifest, 28 GLBs, README); importer `import-london-v009.mjs`; planner
   `plan-london-v009.mjs`: 25 chunks, 367 placed rows, 240 unplaced bays (wide 190, narrow
   34, entrance 16), added 230,440 LOD0 / 31,620 LOD1 tris, max addition 9,990 per chunk,
   max chunk after 48,994 (chunk 20, cap 80,000). Night preview in scratch worktree
   `game_buffy` in the private working tree with real `londonMaterial` + `LightRig` london + road-lamp
   pools: pass, 10 PNGs and log in `assets/london/v009/review/`, before/after chunk 16.
   `tests/london-details.test.js` 4 tests; full `npm test` 526 pass. No `src/` edit in this
   set; chat 13 still wires the 367 rows and skips v005 shop / door cards on placed bays.

9. **Shop interior rooms v009b.** Own folders `assets/london/v009b_interiors/` and
   `game/public/london/v009b_interiors/` (approved v009 untouched, no `src/` edit): 7 shallow
   rooms, one per v009 shop variant, behind the existing glass. Wide rooms 3.4 m deep
   (bay 3.6 m), narrow 3.0 m (bay 2.4 m); open box shell (back wall, two side walls,
   floor y 0.1, ceiling y 2.6, rim y -0.1), skirting, crown, beam, optional wainscot,
   counter, shelving unit, one hanging pendant (shade + glowing diffuser + bulb); back
   wall is a masonry border around a warm `M_GlassLit` lamp-wash trapezoid. Materials:
   4 v008 page tones + 8 v001 trim cells + `M_GlassLit`; 0 new materials, 0 new atlas
   page, 0 new textures (14 geometry-only GLBs, 0 images/textures/samplers). LOD0 1,456
   tris total, 198-228 per room (max 228 < 4,000; set < 28,000), LOD1 70 (10 per room,
   shell only, 4.81 %), 203,952 B, 49 LOD0 lit faces / 196 tris all pass the shader hash
   (worst 0.37), 0 off-grid vertices; `interiors-kit.json` 127,868 B. Deterministic plan
   `plan-london-v009b.mjs` + pure `london-interiors-model.mjs`: 16 chunks, 152 rooms on
   placed v009 shop bays, 175 unplaced shop-type bays, 31,466 placed LOD0 / 1,520 LOD1
   tris. Front rule (preview reference `tools/v009b_runtime_ref.js`; chat 13 wires it):
   room bay keeps the v009 front architecture (frame, mullions, awning, sign, riser,
   door, masonry, glass), drops the bay's v009 glow panes and flat silhouette trim
   triangles (all 3 vertices inside `frontCut.v009Silhouettes.boxes`, 18-49 boxes per
   variant), clips v007 front-wall geometry by polygon subtraction of
   `frontCut.v007WallOpening` (centroid drop is not enough for the big wall quads), draws
   room LOD0 <= 18 m / LOD1 <= 45 m; > 45 m drop the room and restore the full v009
   overlay. Rooms merge into masonry/trim/glow families: same 4 families per chunk, 0
   extra draws. Night preview in scratch worktree `game_buffy` at `ce16e77` (chunks
   15/16/38, real `londonMaterial` + `LightRig` london + road-lamp pools): pass, 12 PNGs
   and log in `assets/london/v009b_interiors/review/`; before/after pairs shelf 8.56/255
   mean diff (10.0 % pixels > 12), cafe at the v009 v3 camera 14.12 (14.2 %), mansion row
   at the v009 v1 camera 5.59 (6.0 %), bookshop close 9.14 (11.2 %); close views cover
   all 7 variants. `tests/london-interiors.test.js` 5 tests pass; full `npm test` 540
   pass, 0 fail. Weak: single shallow box per variant, emissive wash not a real light,
   narrow/double-window fronts read darker than the old cards, wiring and LOD1 visual not
   previewed. No push.

Still open:

- v007 importer `ASSETS` entries and a deterministic placement pass for chunks 15-41, then a
  pack rebuild, runtime copy to `game/public/london/v007/`, draw/tri budget check and London
  High perf probe. None of this was run while Chat 13 is on the shared checkout.
- Signal animation needs head anchors (or a split signal head mesh) in the manifest before the
  `london-signals.js` wiring line can point at real data.
- London audio wiring needs one line in `AudioDirector.update(s)` (nightlife plan section 6.2).
- Signal lens split mesh, Belisha beacon, UK LITE traffic, pedestrians, more fascia names and
  the 3D Half Light interior remain missing (section 6).

## 9. Method and limits

- Source read (read-only): `game/src/{city,london-pack,london-surface,london-shops,renderer,surface,light,optics,weather,climate,traffic,fleet,fidelity}.js`,
  `game/src/maps/london.js`, `game/tools/strada/import-london-v005.mjs` (head and tail).
- Asset facts: `assets/london/import/v001/manifest.json`, `assets/london/slice/README.md`,
  `slice/v002/README.md`, `slice/v003/README.md`, `v004/{README.md,stats.json}`, `v005/{README.md,stats.json}`,
  `v006` file listing and GLB header inspection with `v006/tools/glb_info.py` and a read-only
  Python header reader.
- No game code, importer, shader or map file was changed. No asset was imported. No Blender
  modelling was done this turn, so no Blender skill was used. Blender 5.3.1 conventions from
  [BLENDER-PIPELINE.md](BLENDER-PIPELINE.md) and the asset READMEs apply to future kits.
- Limits: no London perf probe was run from this lane (the checkout is not quiet; Chat 13
  owns the shared files). Shop draw counts in `london-shops.js` are read from code, not
  measured. Target polycounts for missing items are estimates.

## 10. District rollout of v009, v009b and v011 (2027-01-01)

Status: district expression pass. No new kit, asset file, texture, atlas page, material family
or licence row. The map, STRADA rendering, v004 parked cars, story gaps and existing function
are unchanged. The v009 detail rows and v009b room rows already cover the built v007 chunks
from `placements.json` (367 detail rows / 152 rooms planned; 352 / 144 live after the river and
bridge gap filter), and the v011 kit builds one merged vertex-colour LOD0/LOD1 mesh per built
street chunk (chunks 0-40, 80 meshes; City tunnel chunk 26 and loop seam chunk 41 stay clear).

All district choices below use only existing v009, v009b, v011, v004, v005, v007/v008 and v001
geometry. Placement mix and density live in `game/src/london-streetlife.js`; lamp spacing,
warm/cool fixture pools, Canary lobby and City office ground-floor panes live in
`game/src/london-districts.js`; sign and awning tone reuses existing trim materials in
`game/src/london-architecture.js`. No real brands, no neon, no invented story place and no
Mayfair set or sign are added.

| District | Canon range (built chunks) | Street furniture mix and density | Lamps and warm/cool balance | Signs, awnings, interiors and pavement read | Why |
| --- | --- | --- | --- | --- | --- |
| **North London / The Half Light** | d 0-550 (chunks 0-6) | Unchanged benchmark: legacy terrace cafes 38 % / double planters 36 %, K6 phone booths on even chunks 0/2/4/6, pillar boxes 1/4, bus stop 2, bollards every 14 m both sides. | Warm sodium v001 street lamps and warm v005/v009 interior glow unchanged. | Existing oxblood/cream/green signs, striped awnings, warm shopfronts and Half Light hero front unchanged. | Keeps the reference street and benchmark budget without moving any existing prop. New district rules start at the Westminster join. |
| **Westminster** | d 550-1100 (chunks 7-13) | Fewer pavement cafes (legacy terrace cafe chance 5 %, planter chance 63 %); three park-edge planters on the left park strip (664/704/744); no phone booths; pillar boxes 7/10/13; bus stops 7/10/13 (right side at 13 to clear Parliament gap); wider bollard spacing 20 m. | Existing v001 warm cream/white lamps; v007 fixtures do not cover this stretch. | Sign palette green/white/wood/slate, boards cream/green/gold/slate/white; awnings green/cream and slate/cream only, solids green/slate/wood. No oxblood or yellow. | Civic stone, park railings and Parliament frontage: lower clutter, more greenery, reliable bus transit and a green/cream/white direction. No awnings or planters invent a park/Parliament building addition; park planters sit on the existing pavement edge. |
| **South Bank** | d 1100-1650 (chunks 14-20) | Densest cafe/greenery mix: legacy terrace chunk 14 cafe 48 % / planter 40 %; v009 counter-cafe/bakery rows get cafe sets; florist 1, bookshop 2 and stone/Camden entrances 1 planter; extra planter on wide double-window and awning-shelf rows; phone booth story stop at 1476 on the building side; pillar boxes 16/18; bus stop 17 on the building side; bollards every 12 m. River-gap left side stays automatically clear. | Warm riverside fixtures every 7.4 m, colour 255/204/142, strength 1.04; warm halos and pavement spill. | White/green/slate shop paints with red accents; cream/white/green/slate boards; red/cream, green/cream and slate/cream striped awnings; no yellow/oxblood solid awnings; v009/v009b warm interiors and retained v005 South Bank shop overlay. | Open bright riverside commercial strip: cafes, outdoor seating and planters cluster where the existing shop bays and v005 overlay allow; all furniture steps back from the river and bridge gaps. |
| **Mayfair edge (restrained City-edge stone/stucco rows only)** | City rows on `mansion_block`/`stucco_bay` blocks in chunks 20-22/24 (about d 1649-1830) | No Mayfair set or sign. On those rows only: no cafe sets; one formal planter at florist/bookshop/stone entrance; no phone, pillar box or bus stop added. Other City rows keep the City profile. | Fixture group `mayfair`: 8.6 m spacing, cream 255/218/174, strength 1.02. | Dark/cream/green/slate paints and board colours with dark-gold/cream cards; awnings only green/cream or slate/cream; existing stone and stucco facades stay. | Follows the standing Mayfair note and HEADMASTER ruling: Mayfair stays reserve only at the canon City/Westminster edge, with quiet expensive frontage and no invented place name. The edge reads through restraint, not through a new kit. |
| **City of London** | d 1650-2150 (chunks 20-25; tunnel 26 clear) | No cafes, phone booths or entrance planters; bookshop rows only get one planter (2 in the built City rows); pillar box 22; bus stop 22; tight bollard line every 9.5 m. | Cool-white fixtures every 11.2 m, colour 206/224/255, strength 1.04; City office glass ground-floor lobby panes lit cool white (existing kit ground-floor glass rows only, no upper tower glow); warm v009 shop interiors remain as contrast. | Slate/dark/green/white paints; slate/white/dark/green boards; slate/cream and green/cream awnings only, solids slate/green. Cool office glass, stone grids and tight kerbside. | Tight corporate street with orderly kerbside furniture, cool LED/glass base and no pavement-cafe or red-kiosk clutter. Warm shop windows are kept so the street still has evening life without turning the whole district amber. |
| **Docklands** | d 2150-2630 and return yard 2830-2900 (chunks 27-32, 35-36) | Working street, sparse: no cafes, planters or phone booths; one pillar box at 30; bus stop 29; bollards every 26 m along the kerb (subject to dock basin/yard gaps). | Sparse dim warm fixtures every 13.0 m, colour 255/194/124, strength 1.16; existing warm amber warehouse wall washes, roll-door/service bay glazing and vertical slits stay. | Warehouse front families keep their existing signage/awning build (no shop palette); interiors are warm dim warehouse bays, never shop glow. | Film set, rail yard and dock basin read as a working industrial route: safety bollards, a single transit stop and one post box, with dark warm pools and heavy blank walls. |
| **Canary Wharf** | d 2630-2830 (chunks 32-35) | One formal planter at each `canary_wharf` lobby block front (9 built); bus stop 33; clean regular bollards every 15 m; no phone booths, pillar boxes, pavement cafes or shopfront furniture. | Cool-white fixtures every 10.4 m, colour 204/224/255, strength 1.08; Canary lobby panes and tall vertical slits shifted from warm to cool white (0.86/0.95/1.10); warm v009 loading-bay front variants remain as small service contrast. | Canary assets skip shop signs; glass tower bases, lit cool-white lobbies and clipped planter rhythm. No shop glow on tower walls beyond the existing ground-level lobby panes. | Corporate estate: crisp regular plaza rhythm, clipped greenery, cool white glass/lobbies, plainly cooler and cleaner than the amber dock warehouses next door. |
| **Camden return** | d 2900-3300 (chunks 36-40; seam 41 clear) | Dense warm shopfront life: cafes on bakery/counter-cafe rows; florist 1, bookshop 2, entrance 1 planter; extra planter on wide double-window and narrow lit-door rows; phone booths 36/38; pillar boxes 37/40; bus stops 36/39; bollards every 12.5 m. No legacy terrace rule beyond chunk 14. | Warm fixtures every 8.0 m, colour 255/194/126, strength 1.06. | Full warm oxblood/cream/red/green palette for paints, boards and awnings; v009b warm rooms behind shopfronts. | Warm residential/bohemian return with close shopfront life and more greenery than the City, but a different rhythm from South Bank and one fewer phone booth than before so no pair repeats across the seam. |

Coverage check: the v011 plan populates every built street chunk 0-40 except the City tunnel
chunk 26 (empty) and the 20 m seam chunk 41 (empty); the six kit pieces all stay in use and
still merge into one LOD0 and one LOD1 geometry per chunk. The district rollout changes no
mesh family, draw-call path or asset file.

Measured rollout budget (production preview, 1440x810, High, same probe seats before and
after; day/dusk/night, 16 street/facade views plus day drive): city triangles 2,679,253 ->
2,675,119, city drawables 665 -> 665, kit draws 225 -> 225, street-life meshes 80 -> 80,
street-life triangles 214,008 -> 209,308 (-2.2 %), detail rows 352 and rooms 144 unchanged.
Worst view median 2.6 ms (night Westminster street); every median is under the 3 ms limit.
Day drive FPS stayed at the baseline: 58.4 FPS final against 58.2-58.3 in the baseline runs
(58.0 FPS in the same-seat baseline refresh). No new licence rows: no new file or asset was
added.


## 11. District look pass: Mayfair edge, City and Canary Wharf (2027-01-02)

Status: look-only pass on the three weakest districts. No new kit, asset file, texture, atlas
page, material family, shop sign, brand, story location or licence row. The London map, STRADA
wet path and v004 parked cars are unchanged. No texture exists in the repo for bespoke Mayfair
stucco ornament or an interior lobby model, so those were skipped rather than invented.

All new geometry merges into the existing four LDN1 families; draw calls are unchanged
(665 city drawables, 225 kit draws, 80 street-life meshes; 0 draw-call delta in all 48
view/mode probe pairs). Per-vertex district code lives in the unused facade UV y channel
(`coord.y`): buildings 1 Mayfair edge, 2 City office, 3 Canary Wharf; ground 1/2/3 pavement
and 11/12/13 kerb (hill packets encode kerb-edge rows as 21/22/23). `districtSurfaceCode()`
in `game/src/london-buildings.js` mirrors `surfaceCodeForBlock()` in
`game/src/london-architecture.js`; `groundSurfaceCode()` in `game/src/maps/london.js` feeds
`game/src/road.js`. Code 0 keeps the old shader and packet path untouched.

| Area | Look changes using existing repo material | Files |
| --- | --- | --- |
| Mayfair edge (city mansion/stucco rows, chunks 20-22/24) | v008 Portland/Stucco masonry lifted and desaturated to warm cream (albedo x1.42 after sRGB decode); cream trim trims desaturated from atlas yellow while dark green doors and brass hardware stay saturated; red/oxblood trims remapped to dark green 25 and terracotta/wood to cream (including v009 Mayfair rows); v004 kerb railings (12 pieces in chunk 22), Mayfair kerbside planters, dark green doors, small brass plaques, all first-row balconettes; warm cream stone-flag pavement and warm kerb; quieter cream lamps (9.2 m spacing, 255/222/182, radius 6.8, strength 0.96); restrained dim warm ground-floor panes by day, warm lit windows at night. No Mayfair set or sign. | `london-surface.js`, `london-buildings.js`, `london-architecture.js`, `london-props.js`, `london-streetlife.js`, `london-districts.js`, `road.js`, `maps/london.js` |
| City of London | Cool grey v008 Portland masonry with normal/roughness depth; dark slate end walls; dark graphite slabs and lighter granite kerb; v009 rows on City office blocks keep room geometry while base detail is skipped visually; every City stone office block gets an `addCityLobby` overlay (stone plinth/head/piers, steel mullions/transom, cool glass panes, entrance canopy, brass pull bars) merged into the existing glass/glow families; cool lobby light visible by day and stronger at night; cool white spill cards via per-vertex spill tint (removes orange v005 spill texture); cool lamps 7.2 m; no infill shopfronts or signs on office blocks. | `london-surface.js`, `london-buildings.js`, `london-architecture.js`, `london-shops.js`, `london-districts.js`, `road.js` |
| Canary Wharf | Pale cool v008 Portland/Stucco ashlar and dark slate end walls; pale plaza slabs and pale kerb; cool ground-floor glass and lobby panes lit cool white in day and night; cool spill and pavement pools; more lit upper windows than City; cool lamps 7.4 m; existing planter rhythm. Distinct from City by its pale open plaza and modern slab-wall blocks, not by tint alone. | same as City |
| Material depth | v008 normal and roughness pages are sampled for code>0 (normal boost, rough remap, stone specular); trim metal spec boost; v008 GlassGrid tile 4 on office glass. Default code 0 sampling path is unchanged. | `london-surface.js` |
| `canary_facade` proof | Probe orbit azimuth changed from 1.25 to -1.05 so the camera sits on the right kerb; the v004 parked car at d 2698 stays and reads as a full car in mid-ground, with no grey roof corner in frame. | probe `canary_facade` seat |

Measured pass (production preview, 1440x810, High, same probe seats, day/dusk/night,
16 street/facade views plus day drive, 48 view/mode pairs): city triangles
2,675,119 -> 2,688,561 (+0.50 %), city drawables 665 -> 665, kit draws 225 -> 225,
kit LOD0 triangles 749,545 -> 712,753, street-life triangles 209,308 -> 218,236 (+4.3 %),
detail rows 352 and room rows 144 unchanged. Touched view triangles: Mayfair edge +5,146
per view, City +2,182 / +2,482, Canary Wharf -12,436 per view (base v009 detail skipped),
Docks street -1,496 and South Bank street +632 (Mayfair edge row in chunk 20). Draw-call
delta is 0 in every pair. In the cleanest full no-shot run all touched day/night views
stayed at or under 1.6 ms median; the worst touched pair was dusk Canary facade at 2.6 ms
median / 3.3 ms p95. The shared host was busy during later runs (other worktrees and
preview servers active), which pushed first-view medians on untouched districts up to
3.4 ms in that run and up to 5.4 ms during the screenshot capture; medians are noisy on
this host, while draw calls and triangle counts are exact. Day drive FPS measured 56.2
and 57.9 across final runs against 57.7 in the same-seat baseline. `npm test` passes
(86 files, 555 tests), `npm run build` passes, and `node scripts/check-relative-links.mjs`
passes (905 links in 104 Markdown files, 0 missing).
