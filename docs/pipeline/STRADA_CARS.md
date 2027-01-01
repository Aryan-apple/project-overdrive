# STRADA cars and props in Unreal — handover (Chat 7 → Chat 10)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Status: converted, verified in Blender. **Not imported into Unreal.** Date 2026-12-19.
Job: recreate STRADA in Unreal 4.27.2. This pass covers the vehicles (hero cars,
traffic, cockpits, lamp glass) and the separate road and town props. Buildings,
terrain, route, game code, shaders and materials belong to other chats.

Source: `scratch/strada/repo` (github.com/Leonxlnx/Strada, commit 49c6e86). The
clone was not edited. `docs/pipeline/STRADA_CPP_PORT_REPORT.md` (named in the brief)
does not exist in the repo; this pass used `STRADA_FEASIBILITY_AUDIT.md` and the
source `art/*.blend` files. No rename list existed, so the list below is new.

## 1. Licence and credit (MIT)

- All source art is MIT, Copyright (c) 2026 **Leonxlnx and Strada contributors**.
- Credit line for the game credits: *"Vehicles, cockpits and props converted from
  Strada by Leonxlnx and Strada contributors, MIT licence."*
- Keep the MIT text (`scratch/strada/repo/LICENSE`) with the shipped game.
- No Strada brand, logo, car name or real brand is used. Cars renamed (section 2).
- Textures: only two, both Strada originals (MIT): the unmodified source copies
  `botany.webp` and `villages.webp` sit in `assets/blender/textures/unreal/strada/`
  beside the Unreal-ready PNG copies `botany.png` (2048, RGBA, leaf cards use
  alpha; used by the 5 trees, boughs and the botany-card plants) and `villages.png`
  (3072, RGBA; village building atlas for Chat 6 / Chat 13, not used by props).
  UE 4.27 and Blender 5.3 do not read Strada's lossless webp, so the PNG copies
  (pixel-identical, alpha kept) are the ones to import. Every other material is
  colour values only.

## 2. Names

| Source car | New name | Source material tag | Paint |
| --- | --- | --- | --- |
| Corsa 6S | `FulmineGT` | `MeteorGrey` | `M_Strada_Paint_MeteorGrey` |
| Falco R | `GrifoneR` | `Vermilion` | `M_Strada_Paint_Vermilion` |
| Strale 82 | `Vortice82` | `LagoonGreen` | `M_Strada_Paint_LagoonGreen` |
| Livia Turismo (traffic) | `Paese` | `Ivory` | `M_Strada_TrafficPaint_Ivory` |
| Rocca Q4 (traffic) | `PietraQ4` | `SlateBlue` | `M_Strada_TrafficPaint_SlateBlue` |
| Borgo Furgone (traffic) | `MercatoVan` | `BoneWhite` | `M_Strada_TrafficPaint_BoneWhite` |

## 3. Files

| What | Path |
| --- | --- |
| FBX, all vehicles (57) | `assets/blender/exports/unreal/strada/cars/` |
| FBX, all props (51) | `assets/blender/exports/unreal/strada/props/` |
| Manifest (names, tris, pivots, cameras, materials, checks) | `docs/pipeline/strada_cars_manifest.json` |
| Copied textures (2) | `assets/blender/textures/unreal/strada/` |
| Build scripts | `tools/blender/strada_build_vehicles.py`, `tools/blender/strada_build_props.py` |
| Verify script (re-import + manifest) | `tools/blender/strada_verify.py` |
| Preview render script | `tools/blender/strada_render_preview.py` |
| Review shots (studio) | `assets/reviews/strada/` |
| Build reports | `assets/blender/exports/unreal/strada/strada_{vehicles,props}_build_report.json` |

## 4. What was converted

**Hero cars (3).** Each = body + 4 spinning wheels + 4 knuckle parts (front:
steer, rear: hub). Source parts (500+ objects, modifiers, odd scales) were joined
and baked. Triangles per car (body + wheels + knuckles), exact match to the game:

| Car | Body | Total | L × W × H (m) | Wheelbase |
| --- | ---: | ---: | --- | ---: |

Totals are the STRADA figures (154,428 / 163,142 / 161,096) minus the removed
embossed source name badges: 966 / 582 / 828 tris of tail lettering ("VERONA",
"CORSA 6S", "Falco R", "Strale 82") were left out so the renamed cars carry no
old name. Geometry and silhouette are otherwise unchanged; the plain panel
under the old letters stays.
| FulmineGT | 111,894 | 153,462 | 4.52 × 2.20 × 1.21 | 2.54 |
| GrifoneR | 120,720 | 162,560 | 4.69 × 2.25 × 1.20 | 2.77 |
| Vortice82 | 119,468 | 160,268 | 4.48 × 2.14 × 1.17 | 2.49 |

**Traffic cars (3).** Body + 4 wheels each: Paese 14,832 tris (body 11,992),
PietraQ4 15,248 (12,352), MercatoVan 14,748 (11,844). L × W × H: 4.50 × 2.23 ×
1.37, 4.66 × 2.32 × 1.51, 4.41 × 2.12 × 1.57 m.

**Cockpits (3).** Per car: `Cockpit_<Car>` (cabin + instruments), `_Glass`,
`_SteeringWheel` (own pivot), `_Gloves` (optional hands). Person sits on the left.
Tris: 122,767 / 123,212 / 124,760 (exact match to the game). Cockpit frame = car
frame (origin at car ground centre). Gauge legend curves and font objects (not
mesh) were not exported. Dials are meshes with enamel colours on the
`M_Strada_Dial_*` palette.

**Lamp glass (3).** `SM_Strada_LampGlass_<Car>`: head and tail lamp covers, same
origin as the car body, 5,200 / 6,144 / 5,024 tris, transparent polycarbonate.

**Props (51, 57,158 tris total):**

| Kind | Count | Pieces |
| --- | ---: | --- |
| Sign faces and mounts | 8 | Chevron, Warning, Speed, Distance, Tunnel, Direction, Foot, Post |
| Road furniture | 7 | Delineator, ReflectorClamp, SteelTerminal, IpeStanchion, TimberFerrule, DrainGrate, GlassBead |
| Trees (Passo.blend) | 5 | Fir, Oak, Maple, Birch, Cypress (1.2k–5.5k tris, 15–22 m) |
| Schist rocks | 6 | Rock_Schist_1..6 (2 m) |
| Roadside plants | 3 | Fern, Bramble, Willowherb |
| Bank pieces | 3 | Rushes, FallenTimber, MicaScree |
| Boughs | 2 | Bough_Maple, Branch_Fir |
| Race structure | 1 | TimingGantry (12,918 tris, 11.3 × 8.7 × 5.9 m) |
| Town furniture (Villages.blend) | 16 | Basin, Bench, Bicycle, CafeSet, Cypress, DrainFrame, HortusPlanter, Kiosk, StreetLamp, LanternPost, LeafLitter, MarketStall, MenuBoard, MooringBollard, Planter, UtilityPole |

Each prop: origin at base centre on the ground (sign faces: origin at the centre
of the face, mount height z = 1.0 m on the post). Buildings, landmarks, bridges,
tunnels and terrain from the other blends are Chat 6 scope, not in this pass.
The timing gantry source has no materials; it uses one dark steel material.

## 5. Axes, UVs, materials, collision

- **Axes.** UE local frame: **+X forward, +Y right, +Z up**; origin at the
  wheelbase centre on the ground (z = 0). FBX exported with `axis_forward=-Y,
  axis_up=Z, bake_space_transform=True` (same rule as the London road kit).
  All pivots, camera points and collision boxes in the manifest are in the UE frame.
- **UVs.** UV0 `UVMap`: source atlas where one exists (tree leaf crowns and the
  botany card plants / boughs), else box projection (1 UV = 1 m — no texture
  dependency, ready for paint/livery/dirt masks). UV1 `LightmapUV`: Smart UV
  Project, 0..1, non-overlapping.
- **Normals.** Source custom split normals (bevel + weighted normal) kept;
  re-import check shows 0 degenerate triangles and no zero normals.
- **Materials.** 82 clean slots from a short palette: hero paint ×3, traffic paint
  ×3, glass smoked, satin black, ceramic, billet, chrome, rubber, red lens, stop /
  tail / running lamps (emissive), plate enamel, cobalt, amber, carbon weave,
  forged graphite, calliper red, silencer, accent; cockpit leathers / fabric /
  alloy / dial enamel colours; sign, road and plant palettes; 16 town furniture
  palette colours (one per prop, see section 9). Base colour, metallic and
  roughness for every slot are in the manifest `materials` list.
  FBX carries slot names only (no embedded textures). Paint needs clear coat
  (UE 4.27 has no clear coat pin: low-roughness gloss layer or a second specular).
- **Collision (cars).** Manifest gives 2 boxes per hero car in UE frame: body hull
  + cabin. No collision mesh is embedded in the FBX.

## 6. Wheel pivots and cockpit camera (UE frame, metres)

Wheel spin axis = local **Y**. Front knuckle steering axis = local **Z**.
`Steer_FL/FR` hold the brake disc, caliper and upright; they steer, they do not
spin. `Hub_RL/RR` are fixed. All pieces share the body origin, so every piece
sits at the same actor location.

| Car | FL | FR | RL | RR |
| --- | --- | --- | --- | --- |
| FulmineGT | (1.202, -0.842, 0.340) | (1.202, 0.842, 0.340) | (-1.338, -0.842, 0.352) | (-1.338, 0.842, 0.352) |
| GrifoneR | (1.317, -0.885, 0.352) | (1.317, 0.885, 0.352) | (-1.453, -0.885, 0.364) | (-1.453, 0.885, 0.364) |
| Vortice82 | (1.177, -0.823, 0.322) | (1.177, 0.823, 0.322) | (-1.313, -0.823, 0.334) | (-1.313, 0.823, 0.334) |
| Paese | (1.202, -0.842, 0.340) | (1.202, 0.842, 0.340) | (-1.338, -0.842, 0.352) | (-1.338, 0.842, 0.352) |
| PietraQ4 | (1.317, -0.885, 0.352) | (1.317, 0.885, 0.352) | (-1.453, -0.885, 0.364) | (-1.453, 0.885, 0.364) |
| MercatoVan | (1.177, -0.823, 0.322) | (1.177, 0.823, 0.322) | (-1.313, -0.823, 0.334) | (-1.313, 0.823, 0.334) |

Cockpit camera points (same for all 3 cars, in the car frame):

- Driver eye (cockpit view): **(-0.18, -0.345, 1.105)**, FOV 64°, tilt down 3.1°.
- Detail camera: FulmineGT (-0.177, -0.339, 1.076), GrifoneR (-0.195, -0.339, 1.053),
  Vortice82 (-0.150, -0.342, 1.051).
- Steering wheel pivot: (0.306, -0.345, 0.813) / (0.296, -0.345, 0.805) /
  (0.318, -0.345, 0.803); spin axis per car in the manifest.

## 7. Checks done

- `strada_build_vehicles.py`: 57 vehicle FBX. `strada_build_props.py`: 51 prop FBX.
- `strada_verify.py`: re-imported all **108/108 FBX: OK**. Triangle count and bounds
  match the build report, UVMap + LightmapUV present, material slots present,
  degenerate triangles under 0.5 %, no NaN, no zero normals, metric scale in range.
  Manifest written: `docs/pipeline/strada_cars_manifest.json`.
- Tri counts: cockpits 122,767 / 123,212 / 124,760 and traffic bodies 11,992 /
  12,352 / 11,844 match the STRADA figures exactly. Hero totals are 966 / 582 /
  828 tris below the source (153,462 / 162,560 / 160,268) because the embossed
  source car-name badges were removed.
- Not checked: Unreal import and in-engine look (Chat 10).

## 8. For Chat 10 (Unreal import)

1. Import `strada/cars/*.fbx` to `/Game/Strada/Cars`, `strada/props/*.fbx` to
   `/Game/Strada/Props`. Same FBX settings as the London kit: no unit change,
   combine meshes off (one mesh per file), import UV0 + lightmap UV1, custom normals.
2. Hero car Blueprint: body root; front `Steer_FL/FR` at `hub_pivots_ue` (steer
   about Z), each `Wheel_*` child of its knuckle at `wheel_pivots_ue` (spin about
   Y); rear `Hub_RL/RR` fixed. Traffic: body + 4 wheels. All pieces share origin.
3. Collision: set the 2 simple boxes from `collision_boxes_ue` (or import them as
   UBX boxes). LODs are a follow-up: bodies are 112–121k tris.
4. Cockpit: attach the cockpit pieces to the car at the same origin; driver camera
   at `driver_eye_ue` (FOV 64, pitch -3.1°). Move/rotate `SteeringWheel` about its
   pivot and axis. `Gloves` can be hidden.
5. Materials: build UE materials from `materials` in the manifest (base colour,
   metallic, roughness; notes for paint, glass, lamps). Import `botany.png` (alpha
   clip leaf cards) into `/Game/Strada/Textures`; tree leaf materials use it on
   UVMap. `villages.png` is the village building atlas for the Chat 6 / Chat 13
   building shader, not a prop texture.
6. Signs: face origin is the face centre; mount on `Sign_Post` top (z = 1.0 m) or
   the clamp rail. 7. Props sit on ground z = 0 at their base centre.

## 9. Open items

- `STRADA_CPP_PORT_REPORT.md` was named in the brief but is not in the repo.
- No LODs yet for cars, cockpits or traffic (single LOD, source detail).
- Town furniture (16 props): the source mesh has one material and no UVs; the
  browser game colours it inside its bespoke village atlas shader (per-vertex
  palette "info" + tiles in src/villages.js). That shader was not ported here.
  Each prop gets one clean colour palette material in its natural colour (stone,
  timber, iron, terracotta, stucco, foliage, canvas...), so they read clean but
  single-tone. Multi-material / textured town props are a follow-up.
- Sign faces are blank boards in the source `.blend` (one retroreflective foil
  material, no UVs). The browser game paints the symbols (chevron, speed ring,
  warning triangle, place names) on a canvas in src/signage.js. That artwork is
  not exported; signs need face textures drawn from src/signage.js (Chat 13).
- Hero bodies lost the embossed source name badges (deliberate, see section 4).
  Racing numbers / new liveries are material or decal work for Chat 13.
- Cockpit gauge legends (curves and text) are not exported; live dials are UMG /
  material work for Chat 10 / Chat 13.
- In-engine look is not checked. The studio shots use simple colour materials;
  the final AA look needs the shader/material pass (paint clear coat, glass,
  lamp emissive, wet weather from Chat 13).
- The London lane kit job was paused at Aryan's direction; only its texture
  generator and 15 texture sets exist so far (`assets/blender/textures/unreal/lanes/`).
- Strada's leaf and town textures ship as `.webp` in the source. PNG copies were made
  by headless Edge (canvas screenshot with alpha); no pixel change expected but not
  diffed numerically. The `.webp` originals stay as backup.
- The hero tail panels keep the plain recess where the old name badges sat, and the
  small "R" trim mark (GrifoneR) / front crest emblems stay (generic shapes, not a
  real brand). The plates keep fictional registration numbers.

## 10. v2: Unreal import, car-kit materials, map, LODs, sign faces, town atlas, gauge legends

Date 2026-12-19/20. The stale "Not imported into Unreal" status at the top refers to
the v1 pass only. Sections 1-9 are v1 and stay valid; this section records the
changes made in v2.

### 10.1 Source changes (Blender, all re-verified 108/108 OK)

- **LODs** (`tools/blender/strada_lods.py` -> `cars/lods/`): 12 FBX. Hero cars LOD1
  Decimate to about 0.34 of tris, LOD2 to about 0.11; traffic LOD1 0.45, LOD2 0.18.
  Report `strada_lods_report.json`. Attached in Unreal with
  `EditorStaticMeshLibrary.import_lod` (all 12 true).
- **Sign faces** (`tools/blender/strada_sign_face_uv.py`): 6 signs with a face slot
  get a planar 0..1 `SignUV` layer (UV channel 2) and the slot is renamed
  `M_Strada_SignFace_<Kind>`; `Sign_Foot` has no foil slot and is unchanged.
  Backup `sign_backup_v1/`.
- **Town props** (`tools/blender/strada_town_atlas.py`): the 16 town props are matched
  to the SER1 kit in `public/models/villages.bin` (max error <= 2.2 mm, Planter yaw
  270). UV1 `VillageAtlasUV` holds the final atlas cell UV and vertex colour `Tint`
  holds the palette tint, both read from `src/villages.js`; one material
  `M_Strada_Town_Atlas`. UV2 `LightmapUV` is added (Smart UV Project) so the atlas
  stays on channel 1. Backup `props_backup_v1/`.
- **Cockpit gauge legends** (`tools/blender/strada_build_vehicles.py`, `cockpits`
  mode): the `FONT` objects in `Instruments | <car>` and the `CURVE` objects in
  `Officina | <car>` are now tessellated into the cockpit body mesh with their dial
  enamel material. Legends added: FulmineGT 98, GrifoneR 70, Vortice82 124. Cockpit
  tris: body 142,813 / 123,218 / 142,550 (totals in manifest). Backup
  `cockpit_backup_v1/`. Live needles and readouts are still a game-code task.

### 10.2 Unreal import (`tools/strada/ue_import_cars.py`)

- New textures: `/Game/Strada/Textures/T_Strada_BotanyLeafAtlas`,
  `T_Strada_VillagePropAtlas`. New masters in `/Game/Strada/Materials/CarKit`:
  `M_Strada_Palette`, `M_Strada_SignFace`, `M_Strada_TownAtlas`,
  `M_Strada_LeafAtlas`; instances in `/Game/Strada/Materials/Instances`.
- Chat 13 assets are reused, never edited: `MI_Strada_Car_Paint_*`, `M_Strada_CarGlass`,
  `MI_Strada_Trim_*`, `MI_Strada_Lamp_*`, `T_Strada_SignAtlas`.
- Paint map: `M_Strada_Paint_MeteorGrey` (FulmineGT body) uses
  `MI_Strada_Car_Paint_OliveGrey` to match the target picture; the other paints
  (`Vermilion`, `LagoonGreen`, `Cobalt`, `Ivory`, `SlateBlue`, `BoneWhite`) use
  their same-name Chat 13 instances.
- Imported 57 car pieces into `/Game/Strada/Cars` and 51 props into
  `/Game/Strada/Props`; all slots assigned, 0 unknown. Per-mesh results:
  `docs/pipeline/strada_cars_ue_import.json`.

### 10.3 Map `/Game/Maps/Strada/StradaCars` (`tools/strada/ue_build_strada_cars_map.py`)

Own map only. Sky dome `MI_Strada_Sky_Sunset`, sun, realtime sky light, fog, unbound
post process (`MI_Strada_PostGrade_Sunset` + screen space reflections), 180 m ground
plane, 3 x 5 wet road planes (`MI_Strada_Road_WetV2_Evening`), reflection capture.
3 hero cars at (-900, -840 / 0 / 840, 1) with body, wheels, steer knuckles, rear hubs,
lamp glass and red glow lights; traffic `Paese` at (-150, -840, 1); cockpit car
(FulmineGT + cockpit pieces) at (700, 0, 1) with `Camera_Cockpit` at the driver eye
(682, -34.5, 111.5, pitch -3.1, FOV 64); 6 signs on posts at y = -1220; 15 town props
at y = +1280; 10 trees, 6 rocks, 2 plants, rushes. Other maps and London are not
touched.

### 10.4 Scripts added in v2

- `tools/strada/ue_import_cars.py`, `ue_reimport_changed.py`, `ue_build_strada_cars_map.py`,
  `ue_strada_cars_shots.py`, `ue_verify_strada_cars.py`.
- `tools/blender/strada_town_atlas.py`, `strada_sign_face_uv.py`, `strada_lods.py`,
  `strada_inspect_cockpit_text.py`, `strada_inspect_cockpit_cols.py`,
  `strada_probe_cockpit_text.py`.

### 10.5 Status at end of v2 pass (done 20/12 14:40 UTC)

- Blender side is complete and verified (108/108 OK): LODs, sign faces, town
  atlas + lightmap UV, cockpit gauge legends.
- Unreal side done in the live `PROJECT_OVERDRIVE` editor (after Chat 10's engine
  rebuild linked `UE4Editor-PROJECT_OVERDRIVE.dll`):
  - `ue_reimport_changed.py`: 3 cockpit bodies + 16 town props re-imported
    (new), 12 LODs re-imported, 108 meshes total, 0 unknown material slots,
    OliveGrey paint remap applied (`M_Strada_Paint_MeteorGrey` ->
    `MI_Strada_Car_Paint_OliveGrey`). Signs report 3 UV channels.
  - `ue_build_strada_cars_map.py`: `/Game/Maps/Strada/StradaCars` rebuilt and
    saved (122 actors). Fixes this pass: the map now clears its actors when it
    is already open (new_level kept them and duplicated every actor); light
    colours use keyword args (unreal.Color is B,G,R,A); cockpit car has no
    exterior body / lamp glass (the smoked glass blocked the driver view) and
    has a soft cabin fill light; glow lights moved back and lowered.
  - `ue_strada_cars_shots.py`: 9 shots written to
    `assets/reviews/strada/cars_v2_*.png` (hero_FulmineGT_rear,
    hero_GrifoneR_rear, hero_Vortice82_rear, traffic_Paese_rear,
    cockpit_FulmineGT, props_signs_a, props_signs_b, props_town, overview).
    The cockpit shot hides `CockpitCar_Cockpit_Glass` (opaque trim shell) for
    the capture only.
  - `ue_verify_strada_cars.py`: `docs/pipeline/strada_cars_ue_check.json`:
    problems [], wheel + hub pivot error 0.0 cm on all 3 heroes and Paese,
    cockpit camera at the driver eye (682, -34.5, 111.5), pitch -3.1, FOV 64
    (error 0.0 cm), FulmineGT body 220.2 x 452.0 x 121.4 cm, 45 props.
- CarKit additions (own assets, Chat 13 assets are not changed):
  `M_Strada_CarKit_LampLens` (translucent lamp cover) and instances
  `MI_Strada_CarKit_LampLens`, `MI_Strada_CarKit_TailBar`,
  `MI_Strada_CarKit_Stop`, `MI_Strada_CarKit_Running` (parent `M_Strada_Lamp`).
  Chat 13's `MI_Strada_Lamp_TailBar` (strength 28) clips to white at the map
  exposure and its opaque grey lamp-glass covered the lamp; with strength 3-4
  the lenses read red.
- The lamp-glass lenses now show the red tail bar on all cars.
- Still open: live dial needles / readouts are game-code work; the cockpit
  review car has no exterior body shell (only the cockpit shell + wheels);
  rocks (`SM_Strada_Rock_Schist_*`) render pale cream in this lighting.

### 10.6 v3 pass: target look, cockpit body, track fit (done 20/12 15:30 UTC)

- Paint sheen: own wet gloss paint `MI_Strada_CarKit_Paint_OliveGreyWet`
  (parent Chat 13 `M_Strada_CarPaint`, not changed): BaseColor (0.13, 0.14, 0.10),
  Flop (0.040, 0.045, 0.032), Metallic 0.60, Roughness 0.11, Specular 0.85.
  Chat 13 `MI_Strada_Car_Paint_OliveGrey` has Roughness 0.72 (satin look).
  `M_Strada_Paint_MeteorGrey` now maps to the wet instance in `ue_import_cars.py`.
- Rear detail: own badge "F U L M I N E" (chrome, 0.90 x 0.028 m, 296 tris) built in
  `tools/blender/strada_build_vehicles.py` (`add_rear_badge`) on the tail panel
  under the bar, export-frame y=2.236 z=0.665. Source name badges stay off
  (BODY_EXCLUDE). FulmineGT body is now 112,190 tris. `strada_verify.py` 108/108 OK,
  manifest refreshed. Backups of the old FBX/manifest/report in `%TEMP%` (`*_backup_v2`).
- Cockpit review car: the map spawns the exterior body + lamp glass again
  (124 actors in `StradaCars`); the cockpit shot hides only `CockpitCar_Cockpit_Glass`
  (opaque trim shell). Driver view stays clear with the body on.
- Track fit check (READ ONLY, never saved): `tools/strada/ue_probe_track_lanes.py`
  run as commandlet on `/Game/Maps/Strada/StradaTrack` -> `docs/pipeline/strada_cars_track_fit.json`.
  Loaded 482 actors, 6 road actors `Strada_Road_S0..5` on `SM_Strada_Road_S*` with
  `MI_Strada_Road_WetV2_Evening` (parent `M_Strada_Road_WetV2`), 6 terrain, 6 dress
  actors. 296 delineator instances, all at 4.854 m from the route centreline.
  Road geometry the map uses (track mesh builder, dress builder, road material):
  asphalt 8.50 m wide (half 4.25), shoulder to 4.68, centre line at 0 (10 cm,
  4.5 m dash / 4.5 m gap), edge lines at 3.937 m -> lane width 3.94 m, 2 lanes;
  granite kerb 4.36-4.62 m from the centreline, 0.165 m high; guardrail at 4.68 m.
  Fit: every car fits one lane with about 0.81-0.91 m free on each side
  (FulmineGT 2.20 m wide: 0.87 m to the edge line, 1.08 m to the kerb inner face;
  widest is PietraQ4 2.32 m: 0.81 m / 1.02 m). Two cars side by side always fit
  on the 8.50 m asphalt (3.86-4.26 m left over). Lengths 4.48-4.69 m.
- Shots v3 (assets/reviews/strada/cars_v3_*.png): hero_FulmineGT_rear,
  hero_FulmineGT_direct_rear (target angle), hero_FulmineGT_tail_close,
  hero_GrifoneR_rear, hero_Vortice82_rear, traffic_Paese_rear,
  cockpit_FulmineGT, cockpit_car_exterior, props_signs_a, props_signs_b,
  props_town, overview.
- Machine note: the AMD GPU driver hung at 14:40 UTC (DXGI_ERROR_DEVICE_HUNG) and
  Windows disabled the GPU (code 31); the elevation to restart the device was
  denied. The editor was run with `-AllowSoftwareRendering` (Microsoft Basic
  Render Driver) to build the map and take the shots. The headless commandlet
  (`-run=pythonscript -nullrhi`) can import/save assets but cannot spawn actors
  (it crashes in the viewport placement code), so the map build needs the editor.
  Helpers: `tools/strada/ue_cmd_reimport_filmgte.py`, `ue_cmd_build_cars_map.py`.
- Still wrong / open: rocks render pale cream (Chat 13 material, not mine);
  the hero 3/4 rear shot of FulmineGT is on the shaded side (low sun is at the
  front-right), so the left flank reads dark; Vortice82 carries a source "TURBO"
  side badge; live dial needles are game-code work.
