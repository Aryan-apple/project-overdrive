# STRADA world build in Unreal 4.27.2 (hill town, terrain and race route)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Date: 2026-12-19. Status: first pass built and checked. London work is paused.
Owner: World / environment. London content was not touched. The STRADA source
clone was not edited.

## Licence

- Source: STRADA (Passo Sera), github.com/Leonxlnx/Strada, commit 49c6e86, MIT.
  Copyright (c) 2026 Leonxlnx and Strada contributors. Licence copy:
  `assets/blender/exports/unreal/strada/STRADA_LICENSE_MIT.txt`.
- No new downloads. No paid assets. All textures and meshes come from the repo.
- Brand names (STRADA, Passo Sera, car names, shop signs inside the atlas) are
  from the source game. Rename them before release (see audit, section 5).

## What was built

| Item | Where | Count |
| --- | --- | --- |
| Hill-town buildings (FBX) | `assets/blender/exports/unreal/strada/buildings/` | 21 meshes, 47,835 tris |
| Track meshes (FBX) | `assets/blender/exports/unreal/strada/track/` | 12 meshes (6 road, 6 terrain), 924,000 tris (144,000 road + 780,000 terrain) |
| Atlas texture | `assets/blender/textures/strada/strada_villages_atlas_3072.png` | 1 (from `public/surface/villages.webp`) |
| Unreal content | `UnrealProject/Content/Strada/` | 116 files (imported meshes, texture, materials) |
| Unreal map | `UnrealProject/Content/Maps/Strada/StradaTrack.umap` | 1 map |
| Building placements | `docs/pipeline/strada_building_placements.json` | 282 placements in 10 towns |
| Manifests | `docs/pipeline/strada_buildings_manifest.json`, `docs/pipeline/strada_track_manifest.json` | checks all passed |

### Buildings

- Exported from `scratch/strada/repo/art/Villages.blend` (read only) with
  `tools/blender/export_strada_buildings.py`. Near models only (`.far` LODs are
  not exported yet).
- Real scale in metres, pivot at the front entrance, FBX 1 unit = 1 m
  (Unreal imports as cm). Local axes: X along the facade, Y depth into the
  building, Z up. The foundation extends below Z = 0 so the building sits into
  the hillside, as in the browser game.
- UV0 `UVMap`: original `Surface UV` in tile units (1.0 = one tile repeat).
- UV1 `LightMapUV`: packed 0..1 layout from Smart UV Project (margin 0.02).
- UV2 `TileIndex`: u = (tile + 0.5) / 64, v = 0. Tile 0..63 is the cell in the
  8x8 atlas (col = tile % 8, row = tile // 8 from the top; cell 384 px, inner
  376 px, 4 px padding).
- Vertex colour `Col`: the original `_tint` colour (linear). Multiply the
  atlas sample by it.
- Collision: `UCX_SM_Strada_<Name>_01` box in each FBX. Unreal made 1 convex
  hull per building (checked on `SM_Strada_Castello`).
- Material slot: `Strada_Village_Atlas` (atlas PNG reference).

### Road and terrain

- `src/route.js` is deterministic (hard-coded elevation and heading tables plus
  a seeded generator). `tools/strada/dump_strada_world.mjs` runs the original
  `route.js` code with a small Vector3/MathUtils shim and dumps:
  - route samples every 1 m for d = 0..24,000 m (`scratch/strada/world/route.json`),
  - terrain grid from `terrainHeight()` every 4 m over 66 lateral offsets from
    -230 m to +210 m (`scratch/strada/world/terrain.json`),
  - building placements (`scratch/strada/world/buildings.json`).
- Route data: length 24,000 m, 6 sections of 4,000 m, altitude 11.4 m to
  355.1 m, 10 towns, 11 bridges, 10 tunnels. Road: half width 4.25 m, shoulder
  4.68 m, crown 0.045 m, surface sampled every 2 m.
- `tools/blender/build_strada_track.py` builds the road ribbon and the terrain
  grid in Blender from that data, in 6 sections of 4 km each.
  - Road: UV0 u across the road 0..1, v = d / 8 m; smooth shading.
  - Terrain: UV0 planar world (x/8, z/8); vertex colour `Col` = (altitude/400,
    slope 0..1, 0.5); smooth shading.
- Coordinate map: Blender (X, Y, Z) = Three world (x, -z, y). After the FBX
  import in Unreal: UE cm = (x_three, z_three, y_three) * 100. This was checked
  against the imported road and building bounds in Unreal 4.27.2.

### Buildings on the route

- Placement mirrors `src/villages.js` `roadside()` with the exact RNG call
  order (`random(0x5a4a1 + id*173)`), including the furniture/tree RNG draws
  that shift later plots. Furniture itself is not placed (belongs to props).
- 282 buildings: 276 row houses, 3 `Torre`, 2 `Cappella`, 1 `Porta`.
  Per type: Luna 16, Rosa 30, Sole 22, Cicli 21, Fiori 18, Alba 16, Gelato 13,
  Belvedere 14, Pane 15, Castello 23, DuePini 12, Albergo 10, Bottega 8,
  Libri 13, SanLuca 6, Pineta 16, Stella 14, Rocca 9, Torre 3, Cappella 2,
  Porta 1.
- Placement fields: `location_ue_cm` = (x_three, z_three, y_three) * 100,
  `yaw_ue_deg` = -yaw_three (calibrated against the Unreal import), `scale` =
  [lateral, depth, height]. Full list in
  `docs/pipeline/strada_building_placements.json`.

### Unreal map and materials

- Import + map scripts: `tools/strada/ue/import_strada_assets.py`,
  `build_strada_map.py`, `verify_strada_map.py` (copied to
  `UnrealProject/Script/strada/`).
- Because `UnrealProject/PROJECT_OVERDRIVE.uproject` was changed by
  another chat (module `PROJECT_OVERDRIVE` not compiled) the import ran in a
  separate clean project `scratch/StradaUE/StradaUE.uproject` (no modules,
  Python and Editor Scripting plugins on). Content was copied into
  `UnrealProject/Content/Strada/` and
  `UnrealProject/Content/Maps/Strada/`. No London asset was touched.
- Map `StradaTrack` (UE 4.27.2): 298 actors = 12 track static meshes + 282
  building actors + DirectionalLight + SkyLight + SkyAtmosphere + PlayerStart
  (`Strada_StartLine` at d = 12 m, 1.2 m above the road, facing down the route).
- Materials made by this pass under `/Game/Strada/Materials/`:
  - `M_Strada_Village`: reads UV0 (frac), UV2 tile index and vertex colour,
    samples `T_Strada_Villages_Atlas` (a Custom node computes the atlas cell
    UV), multiplies by vertex colour. Roughness 0.85.
  - `M_Strada_Road`: flat dark asphalt colour, roughness 0.62.
  - `M_Strada_Terrain`: flat olive colour, roughness 0.95.
  These are placeholders. Chat 13 owns the real shaders/materials. Note that
  other chats already added `M_Strada_Village_Atlas`, `M_Strada_Road_Asphalt`,
  `M_Strada_Terrain_Hillside`, `M_Strada_Sky` etc. under the same folder; our
  names do not overlap theirs.
- Verify log: map loads, 298 actors, 282 buildings, all 33 mesh assets,
  4 assets exist, Castello has 1 convex collision element.

## Review shots

Rendered in Blender Cycles (1280x720, 24 samples) from the exported FBX files
with the placements, driver eye height 1.3 m. Viewed with read_files.

- `assets/reviews/strada/strada_start_driver.png` - start line, lakeside
  straight at d = 18 m. No buildings here (first town starts at 2096 m).
- `assets/reviews/strada/strada_corner_driver.png` - corner into San Luca
  village (tight bend at d = 8145 m), houses and shutters.
- `assets/reviews/strada/strada_hill_driver.png` - hill view over San Luca
  on its hill above the lake.

Previews use a procedural sky in Blender, not the Unreal sky.

## Checks run

- Building export: 21/21 reimport checks passed (tris, 3 UV layers, colour,
  UCX, dimensions).
- Track export: 12/12 reimport checks passed (tris, Z range).
- Unreal import: 21 buildings + 12 track meshes imported, 33 mesh assets.
- Unreal map verify: passed (see above).
- Route consistency: placements generated from the original `route.js` code;
  terrain from the original `terrainHeight()`.

## Open items (next pass)

1. Terrain is bare and smooth in the preview: needs real ground material
   (grass/rock blend, detail normal), more lateral resolution near the road,
   camera/terrain tuning. Chat 13 for the shader.
2. Road needs lane lines, edge lines, kerbs, guardrails, pavement and town
   paving (from `src/road.js` and `villages.js` `paving()`).
3. Bridges (11), tunnels (10), viaducts and creek beds are not built yet
   (`Viaducts.blend`, `Tunnels.blend`; terrain already cuts for them).
4. Street furniture, lamps, cypress trees, cables, market stalls, signs are
   not placed (16 furniture pieces exist in `Villages.blend`; Chat 7 props).
5. `.far` LODs of the 21 buildings and UE LOD/lightmap setup are not done.
6. The 282 placements are a mirror of the browser code, not yet compared
   against a running browser instance (no WebGL run possible here).
7. The Unreal scene was not opened in the editor window for a visual look;
   only headless import and map verify ran. The `M_Strada_Village` material
   compiled, but its look in Unreal was not viewed. The user should open
   `Content/Maps/Strada/StradaTrack` and look.
8. Re-run the Unreal import scripts once the other chat's
   `PROJECT_OVERDRIVE` module compiles, or keep using `scratch/StradaUE`.

# Stage 2 - world dressing (2026-12-19)

Goal: dress `/Game/Maps/Strada/StradaTrack` at the real STADA positions so it
reads like Aryan's target look (wet dark road, white lines, steel guardrails
with reflectors, chevrons, dense forest, mossy banks, low warm sun, haze).

## What is in the map now (StradaTrack.umap)

Built by `tools/strada/ue/build_strada_map_dress.py` (report:
`docs/pipeline/strada_dress_map_report.json`).

| Item | Count | Source of positions |
|---|---|---|
| Track meshes (6 road + 6 terrain) | 12 | stage 1 |
| Dress meshes (4 km sections, 8 slots each, 350,818 tris) | 6 | `dress.json` + route |
| Buildings | 282 | stage 1 placements |
| Buildings with `.far` LOD1 | 21 assets | `Villages.blend` `<Name>.far` |
| Trees (Birch 1074, Maple 899, Fir 712, Oak 503) | 3188 | scatter on route/forests/altitude |
| Rocks / boulders (Schist 1..6) | 1540 | scatter on cutting banks |
| Undergrowth (Fern 1934, Bramble 686, Willowherb 478, Rushes 10) | 3108 | scatter on both banks |
| Steel guardrail runs / timber handrail runs | 51 / 2 (28,716 m both sides) | `src/rails.js` `railKind()` |
| Chevron bend signs + posts | 394 + 394 | `src/sign-sites.js` chevron pass |
| Delineator reflector bollards | 296 | `src/roadworks.js` verge items |
| Alpine depth poles (orange/white, in dress mesh) | 34 stations | `src/alpine.js` `markerSite()` |
| Town furniture | 1656 | `src/villages.js` `roadside()` RNG mirror |
| - StreetLamp 146, LanternPost 43, UtilityPole 123, Bench 103, Planter 150, Cypress 278 | | |
| - DrainFrame 294, LeafLitter 267, MarketStall 45, CafeSet 38, MenuBoard 83, Bicycle 40, HortusPlanter 31, Kiosk 3, Basin 4, MooringBollard 8 | | |
| Bridges (parapets, piers, abutments in dress mesh) | 11 | `route.json` bridges |
| Tunnels (tube shell + portal rings in dress mesh) | 10 | `route.json` tunnels |

Road paint: white edge lines at l = +/-3.95 m (0.12 m wide) and centre dashes
3 m / 9 m. Stone kerbs at l = +/-4.36..4.62 m, skipped on bridges/tunnels.
Creeks: the two timber handrail runs follow the creek side (`creekExtent`),
creek beds are in the stage 1 terrain.

Data: `tools/strada/dump_strada_dress.mjs` -> `scratch/strada/world/dress.json`.
Dress mesh: `tools/blender/build_strada_dress.py` ->
`assets/blender/exports/unreal/strada/dress/SM_Strada_Dress_S0..S5.fbx`,
manifest `docs/pipeline/strada_dress_manifest.json`.

## .far LODs of the 21 buildings

- Exported by `tools/blender/export_strada_far_buildings.py` from
  `scratch/strada/repo/art/Villages.blend` (`<Name>.far` objects): 21 FBX in
  `assets/blender/exports/unreal/strada/buildings_far/SM_Strada_<Name>_FAR.fbx`,
  6,146 tris total, same pivot/scale/UV0 tile UV/UV2 tile index/vertex colour.
  Manifest: `docs/pipeline/strada_buildings_manifest.json` -> `far_lods`.
- Imported to `/Game/Strada/Meshes/BuildingsFar/` and attached as LOD1 on every
  near building mesh with `EditorStaticMeshLibrary.set_lod_from_static_mesh(near,
  1, far, 0, True)`; 21 / 21 attached, `get_lod_count` = 2
  (`docs/pipeline/strada_far_lod_report.json`).

## Materials

Chat 13 instances used as they are (their files were not edited):
`MI_Strada_Road_Wet` (road Mesh), `MI_Strada_Terrain_Wet` (terrain),
`MI_Strada_Village_Atlas_Sunset` (buildings + far LODs), `MI_Strada_Sign_Chevron`
(chevron face slot), `MI_Strada_Sign_ReflectorRed` / `_White` (delineator
lenses), `M_Strada_Stone` (rocks), `MI_Strada_PostGrade_Afternoon` (post process
blendable, attached if the API call succeeds).

Temporary materials, all named `M_Strada_TMP_*` (59 in
`/Game/Strada/Materials/`): 8 dress slots (`M_Strada_TMP_Paint`, `_Guardrail`,
`_Timber`, `_Kerb`, `_Concrete`, `_Tunnel`, `_PoleOrange`, `_PoleWhite`) and one
per Chat 7 prop material (`M_Strada_TMP_Plant_*`, `_Rock_Gneiss`, `_Sign_*`,
`_Road_*`, `_Town_*`, `_Tree_LeafAtlas` = masked two-sided on
`T_Strada_botany`). Swap each to the final Chat 13 material by name.

## Credits and licences (trees and rocks: deviation from CC0)

- **Trees** `SM_Strada_Tree_{Birch,Maple,Fir,Oak,Cypress}` and leaf atlas
  `botany` / `T_Strada_botany`: mesh and UV from STRADA `art/Passo.blend`,
  `Villages.blend`; leaf card atlas from STRADA `public/surface/botany.webp`.
  Credit: "MIT, (c) 2026 Leonxlnx and Strada contributors,
  github.com/Leonxlnx/Strada (commit 49c6e86); procedurally generated by the
  repo art scripts, no photos". Source files:
  `scratch/strada/repo/art/{Passo,Villages}.blend`; licence text
  `assets/blender/exports/unreal/strada/STRADA_LICENSE_MIT.txt`.
- **Rocks** `SM_Strada_Rock_Schist_1..6`: mesh from STRADA `art/Passo.blend`,
  material stand-in `M_Strada_Stone` (Chat 13). Credit: same MIT line above.
- **Undergrowth** `Plant_Fern`, `Plant_Bramble`, `Plant_Willowherb`,
  `Bank_Rushes`: from STRADA `art/Sottobosco.blend`, `Argine.blend`. Credit:
  same MIT line above.
- **Props** (signs, delineators, town furniture): from STRADA
  `art/{Segnali,Stradali,Villages,Rami}.blend`; same MIT line above.
- **Dress meshes** (lines, guardrails, kerbs, bridges, tunnels, depth poles):
  original geometry from this project's scripts, no third-party assets.
- Deviation: the brief asked for trees and rocks from free CC0 sources only.
  These meshes are STRADA's own MIT-licensed art (the same art the WebGL game
  renders, so the look matches the target picture), not CC0. Swap in CC0
  meshes later if Aryan requires CC0 only. (The `T_Strada_CC0_*` textures in
  `Content/Strada/Textures` are another chat's imports, not used here.)

## Real project status (`UnrealProject`)

- `PROJECT_OVERDRIVE.uproject` module: **does not compile here / not built**.
  `Binaries/Win64` is empty; a `Build.bat PROJECT_OVERDRIVEEditor Win64
  Development` run started a full UnrealEngine source rebuild (2,358 actions)
  and failed with `c1xx error C3859/C1076` (paging file / heap, code 1455)
  because Aryan's open UE4Editor (15.5 GB) left under 1-2 GB commit free. I did
  not edit `Source/` or the other chat's module. The real-project commandlet
  log confirms: `Unable to load module 'PROJECT_OVERDRIVE' - 0 instances`.
  The module compile itself was not verified; it needs the editor closed or a
  bigger page file.
- Because of the missing module binary, UE commandlets ran on the clean helper
  project `scratch/StradaUE` (same engine, Chat 13 Materials/Instances/Textures
  copied in read-only for reference) and all content was copied to
  `UnrealProject/Content/Strada/` and `Content/Maps/Strada/StradaTrack.umap`.
  Stage 1 map backed up at `scratch/strada/backups/StradaTrack_stage1_1705.umap`.
- Load check in the real project could not run (module blocked, see above);
  the map loads in the helper project: 298 old actors cleared, new actor counts
  as in the table, PlayerStart at (16.2, -1199.8, 6356.3) yaw -87.58.
- `Content/Maps/London/London.umap` and all London assets untouched.

## Fixes after the first build (2026-12-20)

A black preview frame led to three geometry/placement bugs. All are fixed and
the map was rebuilt:

1. `tools/blender/build_strada_dress.py`: kerb, guardrail W-beam, timber
   handrail, bridge parapet and tunnel shell quads were transformed twice
   (`quad_pts(B.verts[...])` applies `tl()` a second time), so those pieces
   sat far below the road (up to 3,830 m). Added `quad_idx()` for stored
   vertex indices.
2. Same script: depth poles used `pole["z"]` as height and `pole["y"]` as
   forward, so all 34 poles were misplaced (S4 z -17,350 m). Now
   `(x, y_up + z, z_fwd + r*sin)`.
3. `verify()` now checks the re-imported bounds (metres, section range,
   altitude -150..420 m); all 6 sections pass (triangles 350,818).
4. `tools/strada/ue/build_strada_map_dress.py` and the preview: building
   placement `yaw_ue_deg` aims local X along the road tangent with the body
   (local -Y) toward the road, so all 282 buildings stood across the road
   (in the stage 1 map too). Spawn yaw is now `yaw_ue_deg + 180`; the body sits
   on its side of the road. `strada_building_placements.json` is not edited.

Rebuild chain (all passed): `build_strada_dress.py` -> `reimport_strada_dress.py`
(helper project, slots 6/6, 6/6, 5/5, 5/5, 7/7, 5/5) ->
`build_strada_map_dress.py` -> copy of 6 dress `.uasset` + map to
`UnrealProject/Content/`. Map md5 `28601af9fc89b37f09f0224c7daaf377`
(12,010,730 bytes, 01:03). Backups: `scratch/strada/backups/`
(`StradaTrack_stage2_pre_dressfix.umap`, `StradaTrack_stage2_fixed.umap`).

## Shots and what is still open

- Preview renderer: `tools/blender/render_strada_dress_previews.py` (temporary
  `P_TMP_*` preview materials; wet road with mirror puddles, mossy terrain,
  low warm sun, haze volume; `.far` meshes used beyond 170 m; buildings use
  `make_village_material()` with the Chat atlas tile lookup). Preview fixes:
  prop FBX import matrix is baked into the mesh (trees were 500-2,000 m tall),
  building placement uses UE cm to Blender metres.
- Final shots rendered in Blender Cycles 1280x720 (40 samples) and viewed:
  `assets/reviews/strada/strada_{start,corner,hill,bridge,tunnel}_driver.png`.
  - start: forest road, wet puddles, white edge line, guardrail with
    delineators, kerbs, cut slope. 0 buildings in 420 m (forest start).
  - corner: town street on the bend, houses both sides, church tower,
    lamps, cypresses, planters, wet road.
  - hill: elevated view over village roofs, lake, heavy warm haze.
  - bridge: bridge deck with parapets, guardrails, hazy hills.
  - tunnel: portal ring, dark tube, guardrails in the cutting.
  - Not shown in the shots: chevron faces are plain white boards in the
    preview (atlas mapping of `MI_Strada_Sign_Chevron` is not previewed), the
    preview road is wetter/more mirror-like than the UE material, the camera is
    a static driver view (no car).
- These are Blender previews of the same FBX meshes and placements. The map
  was not opened in the UE editor and no UE screenshot exists.
- Open: real-project module compile + open-map check; UE look of the
  M_Strada_TMP_* materials not viewed; trees are 3,188 individual
  StaticMeshActors (no HISM/LODs yet - merge or instance for frame rate);
  sign face atlas mapping not checked in UE; `task 4` moss/wet look relies on
  `MI_Strada_Terrain_Wet`; placement yaw bug also affects the stage 1 script
  `tools/strada/ue/build_strada_map.py` if it is run again.

## Stage 3 (2026-12-20): instancing, sign atlas, look v2 materials

All work ran in the helper project `scratch/StradaUE` (no engine or UBT build
started; Chat 10 is doing the shared engine rebuild in `UnrealEngine`). The
helper project was synced with Chat 13's look v2 assets from
`UnrealProject/Content/Strada/Materials` (+ `CarKit`, `Instances`,
`Textures`) as read-only copies. No Chat 13 asset was edited.

1. `tools/strada/ue/build_strada_map.py` (stage 1) now spawns buildings with
   `yaw_ue_deg + 180`, the same as the dress script, so a rerun is correct too.
2. **Instanced scatter** (`tools/strada/ue/build_strada_map_dress.py`): the
   separate prop actors are replaced by InstancedStaticMesh components
   (one actor per mesh type per 4 km section, host actor = StaticMeshActor with
   the ISM component as root component). Trees: 3,188 instances in 24 actors
   (was 3,188); rocks 1,540 in 36; undergrowth 3,108 in 20; chevron boards 394
   in 6; sign posts 394 in 6; delineators 296 in 6; town furniture 1,656 in 76.
   Total 10,576 instances in 174 ISM actors. Map actor count 480 (was about
   10,800): 12 track, 6 dress, 282 buildings, 174 ISM, 5 light/fog/post,
   1 PlayerStart.
3. **Sign atlas**: the sign props had the face UV in `SignUV` (UV2), but
   Chat 13's `M_Strada_Signs` samples UV0. `tools/blender/strada_sign_uv0.py`
   reorders the UV layers to `[SignUV, UVMap, LightmapUV]` and re-exports the
   6 sign boards (`SM_Strada_Sign_Foot` has no face UV; backup
   `assets/blender/exports/unreal/strada/sign_backup_v2/`, bounds unchanged).
   Slot 0 of each board now uses `MI_Strada_Sign_Chevron/_Warning/_Speed/
   _Tunnel/_Distance/_Direction` (parent `M_Strada_Signs`, texture
   `T_Strada_SignAtlas`, `Tile` 0..5).
4. **Look v2 materials** (`tools/strada/ue/apply_strada_lookv2.py`, report
   `docs/pipeline/strada_look_apply_report.json`): 145 of 167 mesh slots switched
   to Chat 13 instances. Road `MI_Strada_Road_WetV2_Evening`, terrain
   `MI_Strada_Terrain_Wet`, guardrails `MI_Strada_Steel_Galvanized`, steel parts
   `MI_Strada_Steel_Post/_Dark`, reflectors `MI_Strada_Lamp_ReflectorRed/
   _White`, kerbs `M_Strada_Stone`, rocks `MI_Strada_MossRock`, broadleaf bark
   `MI_Strada_Bark_Broadleaf`, birch bark `MI_Strada_Bark_Birch`, tree canopy
   `MI_Strada_LeafAtlas_Botany`, all other Chat 7 prop palette materials
   `MI_Strada_Pal_<name>` (65 palette instances, parent `M_Strada_Palette`),
   far LODs `MI_Strada_Village_Atlas_Sunset`. 22 slots stay temporary because
   Chat 13 has no match: dress `Paint` (6), `Concrete` (6), `Tunnel` (6),
   `Timber` (2), `PoleOrange` (1), `PoleWhite` (1). Near buildings keep their
   stage 1 `M_Strada_Village` atlas material (it matches the near mesh UV layout).
   Note: the Chat 13 card foliage masters (`M_Strada_Foliage_*`, card planes)
   do not fit the whole-tree prop meshes; the trees use the botany leaf atlas
   instance instead.
5. **Map light/fog/post** set to the look v2 values from
   `STRADA_LOOK_HANDOVER.md` section 5: sun pitch -8.5 yaw -163 intensity 12
   colour (255,198,128), light shaft bloom on; skylight 1.35 (255,242,226),
   real-time capture; fog density 0.004, height falloff 0.06, max opacity 0.86,
   start 300, volumetric fog on; unbound post process with manual exposure 1.0,
   bloom 1.1, SSR 100/100 max roughness 0.6, AO 0.65 radius 140, film curve and
   blendable `MI_Strada_PostGrade_ForestEvening` weight 1.0.
6. **Checks**: `tools/strada/ue/verify_strada_stage3.py` reopened the map in the
   helper project: loaded, 480 actors, 174 ISM actors, 10,576 instances, all
   chosen material instances resolve to a live parent, PlayerStart unchanged
   (16.2, -1199.8, 6356.3). Report `docs/pipeline/strada_map_verify_stage3.json`,
   map report `docs/pipeline/strada_dress_map_report.json`.
7. **Delivery**: map md5 `d1aa45066eba09f1f44e370f952fc999` (1,223,245 bytes)
   copied to `UnrealProject/Content/Maps/Strada/StradaTrack.umap`;
   updated `Content/Strada/Meshes/{Props,Dress,Track,BuildingsFar}` (51 + 6 +
   12 + 21 assets). Backup of the old real map:
   `scratch/strada/backups/StradaTrack_stage2_delivered_real.umap`.
   `London.umap` untouched (Dec 19 15:27).

Still open after stage 3: real-project map open check (module
`PROJECT_OVERDRIVE` still has no binary while Chat 10 rebuilds the engine; the
real-project commandlet log again shows `Unable to load module
'PROJECT_OVERDRIVE' - 0 instances of that module name found` on 12:33, 12:37
and 12:39, while `UnrealBuildTool` + `cl.exe` from the shared engine rebuild were
still running); the UE
look was not viewed in the editor (no viewport/SceneCapture shot in this pass);
`M_Strada_TMP_Paint/Concrete/Tunnel/Timber/PoleOrange/PoleWhite` still temporary;
no ground/terrain material change was made for the map beyond
`MI_Strada_Terrain_Wet`; mountain ring and sky dome from the test map are not
placed on the 22 km route.

## Stage 4 (2026-12-20): backdrop, dress materials, whole-tree material check

Helper project `scratch/StradaUE` only; no build in `UnrealEngine`. Chat 13
assets were only read. `London.umap` untouched (Dec 19 15:27).

1. **Sky dome and mountain ring** (`tools/strada/ue/build_strada_map_dress.py`):
   both use `/Engine/BasicShapes` meshes, cast shadow off, centred on the route
   middle (UE 0, 1,150,000 cm, 30,000 cm):
   - `Strada_SkyDome`: Sphere, scale 90000 (radius 45 km), material
     `MI_Strada_Sky_ForestEvening` (`M_Strada_Sky`, is_sky, unlit).
   - `Strada_MountainRing`: Cylinder, scale (40000, 40000, 1200) = radius
     20 km, height 1200 m, base z -300 m, material
     `MI_Strada_MountainRing_Sunset` (`M_Strada_MountainRing`, unlit masked,
     `T_Strada_aretes`). The route ends are 8.5 km inside the ring.
2. **Dress materials** (`tools/strada/ue/build_strada_dress_mats.py`, report
   `docs/pipeline/strada_dress_mats_report.json`): 6 new proper materials in
   `/Game/Strada/Materials/StradaDress/` (our own folder, not Chat 13 files),
   world-projected UV, PBR, using only existing textures:
   `M_Strada_Dress_Paint` (worn off-white road paint, `T_Strada_weather` +
   `T_Strada_chip` wear), `_Concrete` (grey damp bridge concrete,
   `T_Strada_CC0_MossRock` + streaks), `_Tunnel` (dark damp lining), `_Timber`
   (dark weathered handrail, `T_Strada_CC0_BarkBrown`), `_PoleOrange` and
   `_PoleWhite` (plastic poles with grime). All 22 remaining temp slots on the
   6 dress sections now use these; the other 12 dress slots stay
   `MI_Strada_Steel_Galvanized` (6) and `M_Strada_Stone` (6).
   `apply_strada_lookv2.py` has the same mapping for a rerun. No mesh in
   `Props`, `Dress`, `Track`, `BuildingsFar`, `Buildings` points at a
   `M_Strada_TMP_*` material any more (verify report `tmp_material_refs: {}`).
   The old `M_Strada_TMP_*` assets stay in `Content/Strada/Materials/` but are
   unused.
3. **Whole-tree material check** (`verify_strada_stage3.py` report
   `docs/pipeline/strada_map_verify_stage3.json`): trees use
   `MI_Strada_LeafAtlas_Botany` (parent `/Game/Strada/Materials/CarKit/
   M_Strada_LeafAtlas`: masked, two-sided, opacity mask from
   `T_Strada_BotanyLeafAtlas` 2048x2048, base colour = texture x Tint 1,1,1,
   Brightness 1.15) and `MI_Strada_Bark_Broadleaf` / `MI_Strada_Bark_Birch`.
   The tree mesh UV0 is the source botany atlas UV, so the whole-tree look
   works with this instance. Remaining look gaps:
   - Tree canopy uses default-lit shading, not the two-sided foliage model.
     Chat 13's `M_Strada_Foliage_*` masters need separate card planes and a
     `CardIndex` cell, so they cannot go on the whole-tree botany meshes.
   - No wind or leaf motion; canopies are 4.6-5.5k tri meshes (3,188 instances).
   - Undergrowth and cypress are opaque palette instances
     (`MI_Strada_Pal_Plant_*`), not foliage-shaded; the look v2 fern/bush card
     materials are not used on the route.
   - Dress paint quads sit on the road mesh, which already paints lines in
     `M_Strada_Road_WetV2`; check for double lines in the editor.
   - None of the new materials or the backdrop was viewed in the UE editor.
4. **Checks** (`verify_strada_stage3.py`, helper project): map loads, 482
   actors (476 StaticMeshActor = 12 track + 6 dress + 282 buildings + 174 ISM +
   sky dome + mountain ring, plus sun, skylight, atmosphere, fog, post process,
   PlayerStart). Instances 10,576 in 174 ISM actors, PlayerStart unchanged.
   Map report `docs/pipeline/strada_dress_map_report.json` has `sky_dome: 1`,
   `mountain_ring: 1`.
5. **Delivery**: map md5 `96c20d6d4abb5ea66c4e9eaabb3496cc` (1,226,130 bytes)
   copied to `UnrealProject/Content/Maps/Strada/StradaTrack.umap`;
   `Content/Strada/Materials/StradaDress/` 6 assets and
   `Content/Strada/Meshes/Dress/` 6 assets copied. Backup of the old real map:
   `scratch/strada/backups/StradaTrack_stage3_delivered_real.umap`.
6. **Real-project open check**: not run. `UnrealProject/Binaries/Win64`
   was still empty when the map was delivered; `UnrealBuildTool.exe` from the
   shared engine rebuild was still running. Run
   `UnrealProject/Script/strada/verify_strada_stage3.py` in the real
   project after Chat 10's build finishes.

Still open after stage 4: real-project map open check (needs the module
binary); UE viewport look check for road, signs, trees, dress materials, sky
dome and mountain ring (Blender previews are the only images so far; the
mountain ring is new and never shown in any image); foliage shading/wind gap on
whole-tree meshes; unused `M_Strada_TMP_*` assets left in content.

## Stage 5 (2026-12-20): real-project open check and first UE look review

The `PROJECT_OVERDRIVE` module now builds (Chat 10 engine rebuild done,
13:37 DLL). London map and London assets untouched. No engine build was run.

### Real-project check (verify_strada_stage3.py, real project)

`/Game/Maps/Strada/StradaTrack` opens with the module loaded: **482 actors**
(476 StaticMeshActor = 12 track + 6 dress + 282 buildings + 174 ISM + sky dome
+ mountain ring; plus sun, skylight, atmosphere, fog, post process, PlayerStart).
174 ISM actors, 10,576 instances, `tmp_material_refs: {}`, 6 `M_Strada_Dress_*`
slots on the dress sections, sky dome and mountain ring present. PlayerStart
unchanged (16.2, -1199.8, 6356.3). Report:
`docs/pipeline/strada_map_verify_stage3.json`.

### Real UE screenshots

`tools/strada/make_strada_shot_jobs.py` + `tools/strada/ue/shots_strada_real.py`
(SceneCapture2D, 1600x900, transient render target, map not saved). Run in the
live editor: `UE4Editor.exe <project> -ExecutePythonScript=... -nosplash`.
Note: a commandlet (`-run=pythonscript -AllowCommandletRendering`) crashes in
`spawn_actor_from_class(SceneCapture2D)` (no level viewport), so a live editor
run is needed. Files: `assets/reviews/strada/ue_{start,corner,hill,bridge,tunnel,sky,overview}_driver.png`.

### Bugs found on screen and fixed

1. **Terrain faces pointed down** (all 65,000 quads per section). Unreal culls
   backfaces, so the hillside was invisible from above and showed only as a
   beige "cloth" from below. `tools/blender/build_strada_track.py` now winds
   terrain quads `(a, f, e, b)`; 6 terrain FBX re-exported (924,000 tris, verify
   passed), re-imported with `tools/strada/ue/reimport_strada_terrain.py`
   (`MI_Strada_Terrain_Wet` on slot 0).
2. **Sky dome and mountain ring were centred at UE Y +11,500 m** but the route
   runs Y 0 .. -22,750 m (mid -11,375 m). Both moved to UE (0, -1,150,000,
   30,000) cm in `build_strada_map_dress.py`.
3. **Terrain material**: switched from `MI_Strada_Terrain_Wet` (rendered flat
   cream) to Chat 13's look-v2 `MI_Strada_Ground_Forest` (mossy ground).
4. **Mountain ring material**: Chat 13's `M_Strada_MountainRing` fails to
   compile in the real project (`T_Strada_aretes` is TC_Masks, the material
   samples it as Color -> default material). Chat 13's file was not edited;
   own material `M_Strada_Dress_MountainRing` + instance
   `MI_Strada_Dress_MountainRing` in `/Game/Strada/Materials/StradaDress/`
   (unlit, masked, two-sided, `T_Strada_aretes` sampled as Masks) is used on
   the ring actor.
5. **Dress material UV scale**: world-projected UVs in `M_Strada_Dress_*` used
   cm values with per-metre scales (100x too dense -> flat colours). Fixed
   (`*0.01`), so concrete, tunnel lining, timber, poles and paint now show
   surface detail.
6. **Tunnel portal ring and tube winding**: the portal arch quads had mixed
   winding (132 outward / 48 inward in the S4 ring), which gave a checkerboard
   of lit/dark quads on the arch. `build_strada_dress.py` now winds portal
   faces along the road-out direction and extrusion/tube faces toward the
   opening/axis (`quad_pts_facing`). 6 dress FBX re-exported (350,818 tris,
   verify passed), re-imported in the helper, map rebuilt.

### Delivered (real project)

- `Content/Maps/Strada/StradaTrack.umap` md5 `774ae04fb024967f51529eb86f6a4399`
  (1,226,130 bytes, 14:56). Backups in `scratch/strada/backups/`:
  `StradaTrack_stage4_delivered_real.umap`, `StradaTrack_stage5_delivered_real.umap`,
  `SM_Strada_Terrain_S*_stage4_real.uasset`,
  `StradaDress_stage4_real/`, `SM_Strada_Dress_S4_pre_portal.fbx`.
- `Content/Strada/Meshes/Track/SM_Strada_Terrain_S0..S5`,
  `Content/Strada/Meshes/Dress/SM_Strada_Dress_S0..S5`,
  `Content/Strada/Materials/StradaDress/` (7 materials + 1 instance).

### What the shots showed (14:27 map, before item 6)

- start: wet dark road with white edge/centre lines, guardrail and delineators,
  trees both sides, hillside with ground material, warm dusk sky with clouds.
- corner: village street with houses, church tower, terracotta roofs, wet road.
- hill: view over the village roofs on the hillside.
- bridge: bridge deck with road, kerbs, hazy valley and distant ridge.
- tunnel: portal and hillside (portal arch checker solved by item 6, not re-shot).
- sky / overview: sky dome gradient and route overview.

### Still open

- **Not re-shot after item 6**: the GPU adapter was busy at 15:00 (another
  look session and a failed D3D11 start); the tunnel portal fix and the fixed
  dress UVs have no final screenshot yet. Re-run `shots_strada_real.py` when the
  editor is free.
- Chat 13 masters `M_Strada_MountainRing` (compile error above), and the
  `bUsedWithInstancedStaticMeshes` usage flag warnings on `M_Strada_LeafAtlas`,
  `M_Strada_Bark_*`, `M_Strada_MossRock`, `M_Strada_Palette`, `M_Strada_Signs`,
  `M_Strada_Steel`, `M_Strada_Lamp` (materials not saved by us; needed for
  cooked builds, not for editor look).
- Whole-tree meshes still use default-lit `MI_Strada_LeafAtlas_Botany` (blocky
  canopies, no wind); `M_Strada_Foliage_*` card materials need separate cards.
- Kerb `M_Strada_Stone` renders a bright warm strip; check with Chat 13.
- Unused `M_Strada_TMP_*` and `M_Strada_Dress_TestRed` (helper only) assets.
- Model: buildings use near meshes only; far LODs stay attached as LOD1.
