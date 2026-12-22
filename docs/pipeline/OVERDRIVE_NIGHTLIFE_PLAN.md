# Project Overdrive — London lighting and nightlife plan (collision and life side)

Date: 2026-12-22. Author: Buffy (Chat 7 lane). Deliverable 7 of the standing directive.
Docs only. No game code edited. No London map rebuilt. Canon unchanged.

Read with: [OVERDRIVE_LONDON_ART_ASSETS.md](OVERDRIVE_LONDON_ART_ASSETS.md) (asset families and
gaps), [OVERDRIVE_LONDON_RENDERING.md](OVERDRIVE_LONDON_RENDERING.md) (rendering design),
[OVERDRIVE_ART_BIBLE.md](OVERDRIVE_ART_BIBLE.md) (look and light rules),
[OVERDRIVE_PERF_BASELINE.md](OVERDRIVE_PERF_BASELINE.md) (pass/fail gate),
[OVERDRIVE_LONDON_TRACK.md](OVERDRIVE_LONDON_TRACK.md) (loop and story places).

Source read (read-only, 2026-12-22; started at `2f4421c` with other lanes' working-tree edits,
which landed as `b389d47` and `c75ea3e` during the turn): `game/src/{renderer,city,london-shops,london-pack,london-surface,surface,light,optics,weather,climate,traffic,fleet,motor,glazing,lamp-field,lamp-glass,fidelity,contact,audio,sonic-traffic,sonic-weather,sonic-ambience,sonic-sites}.js`,
`game/src/maps/london.js`, `game/src/campaign/{standin,characters,stage}.js`.

Rules for numbers: **measured** = read from code or a test record. **(estimate)** = design
target, not a measurement. No London High perf probe was run from this lane; Chat 13 owns the
shared renderer files.

## 1. Feasibility summary

| System | Feasibility | What exists today | Added cost (draws / tris) | Needs new kit |
| --- | --- | --- | --- | --- |
| Moving traffic | Good, with UK fixes | `traffic.js` streams both ways; `renderer.updateTraffic` draws cars within +-278 m on `Motor` LITE data; up to 6 cars feed analytic road lights. Right-hand lane logic only. | 1-3 car meshes in view typically; 12-15k tris each (Art Bible target). 0 extra light draws. **(estimate)** | Black cab, bus, UK cars/vans |
| Parked vehicles | Good | v004 cars 448 / 264 tris (3 tones); no placement path in `CITY` yet | 0 extra draws if merged into chunk; 1-2 instanced draws if separate; +about 1.1k tris per chunk LOD0. **(estimate)** | One van, one hatchback (optional) |
| Pedestrians | Bounded (sparse only) | Campaign stand-ins and GLB loader only; no world crowd. Scratch test figure 65,194 tris (+0.8 to +2.4 ms in that test). | A 65k-tri figure in the street is too heavy. Target 600-1,200 tris LITE figures, 2-4 near the camera. **(estimate)** | 3-4 low-poly figures, umbrella, clips |
| Lit shop / restaurant interiors | Good | v005 four cards, 110 / 14 tris; `london-shops.js` merges per chunk into 4 channels (committed `b389d47`, wired `c75ea3e`) | Up to 4 extra mesh draws per chunk per active LOD; 1 halo mesh overall; no shadow draws. Geometry < 500 tris per shop bay. | 2 more interior cards |
| Animated traffic signals | Good, small | v002 signal 292 / 104 tris, red lens lit; merged into chunk geometry today | 1 instanced mesh for all signals: 1 draw LOD0 + 1 LOD1; about 600-1,200 tris total. **(estimate)** | Lens split mesh; beacon |
| Headlights | Good (already in engine) | `roadFrag` analytic head cone for player + 6 nearby cars; `motor.js` lens shader | 0 extra draws; fixed per-pixel loop over 6 cars | UK car lens materials |
| Taillights | Good (already in engine) | Analytic tail streak + red bloom mask in `optics.js`; brake input; `motor.js` tail lens | 0 extra draws | UK car tail lenses |
| Commercial signage | Good | v005 3 fascias, atlas 2,048 x 256, strengths 1.35-1.9; Half Light sign glow; post bloom threshold 1.4 | Part of the shop channel draws (0 extra beyond 4 channels per chunk) | 5-7 more invented names |
| Ambient audio | Good for synth beds | `AudioDirector` Web Audio graph; `sonic-traffic`, `sonic-weather`, `sonic-ambience`; valley site cues in `sonic-sites` | 0 draws, 0 tris; CPU audio only | London cue set, 3-5 CC0 one-shots |
| Rain | Good (keep as is) | `Rainfall` 17,736 instanced streak quads in one mesh; puddle rings in `roadFrag` | 1 draw, 35,472 tris (17,736 x 2) when rain is on (measured from code) | None |
| Wet reflections | Good (keep as is) | Planar road mirror, cube probe, London reflection smear and reflectivity floor in `roadFrag`; LOD1 in mirror, LOD2 in probe | Mirror re-renders near window: about 20-40 draws by design (estimate); gate <= 80 calls / 300k tris | Emissive fixtures and shop cards |

## 2. Engine facts that set the limits

- **No scene light objects on the road.** Light is analytic in shaders: sun key, bounce ambient, 8 street pools (`lampPositionRadius[8]`, `lampColourPower[8]`), 4 lamp shadow tiles (`lampShadowVP[4]`, 1,024 x 1,024 depth atlas, 512 px per tile), player lamps and up to 6 nearby cars (`cars[6]`), plus 7 lamp-health slots (`lamp-field.js`, `lampCount = 6`). Do not add `THREE.PointLight` or `SpotLight` per lamp on the street; the campaign stage uses its own three lights in a separate scene.
- **Render passes** (`renderer.draw`): main, sun shadow (ortho box 110 x 66 x 238 m, `SunCache`), road mirror (`mirror()`, target 720 x 405 base, mip-mapped, 4 degrees wider FOV), cube probe (`reflections()`, 256 base, High 320, full update every 10 m else one face), then post. Main camera sees layers 1-7 and 9. Mirror camera sees layers 0, 3, 4, 5, 8 (rain layer 2 is not in the mirror).
- **London passes** (`city.js` `visible`): main uses LOD bands 0/1/2 (<120, 120-350, 350-900 m); mirror uses LOD1 within +-267 m; probe uses LOD2 within 640 m ahead / 280 m behind; shadow uses LOD0 `masonry` and `trim` only. Skyline (layer 1) is in main and probe, never mirror or shadow. Shop extras are never in the shadow pass; in LOD2 only `shop_interiors` LOD1 stays on.
- **Lamp pools** (`renderer.collectLondonPools`): reads `manifest.lampPools.lamps` (within 92 m) and `manifest.fixtures` (within 34 m), takes the nearest 8, gives shadow tiles to the nearest 4 lamps. Shadow tiles refresh when the caster set changes or the car moves more than 5 m, at most 2 tiles per frame. Pools come from data, not from the lamp mesh. Today the manifest has 52 lamps and 4 Half Light fixtures (chunks 0-14 only). A full loop needs the full lamp list in the manifest or a runtime pool source.
- **London light style** (`light.js`): style `london` sets dusk 0.96; `climate.js` mode 2 gives rain 1, cover 0.974, damp 1. Then the London override sets `keyLight` (0.30, 0.34, 0.43), `bounce` (0.28, 0.31, 0.38), `mist` (0.052, 0.068, 0.105) and `rainCloud` 0.42. Rain and wetness stay at full value.
- **Road shader** (`surface.js`) under `LONDON_ROAD`: `londonStreetLights` adds pool light and stretched streaks to the road; `localLight` computes head and tail light; the mirror is sampled with a 5-tap vertical smear and a reflectivity floor (`max(reflectivity, .30*moisture + .52*puddle)`). No reflection is sampled during the mirror pass.
- **Shop shader** (`london-shops.js`): emissive cards use `base * vEmit * shopGain * (.86 + .14*lampsOn)`; spill is an additive transparent card; halos are one additive billboard mesh built from manifest lamps and fixtures only.
- **Budget gate** (`OVERDRIVE_PERF_BASELINE.md` section 4, High): median <= 16.7 ms, p95 <= 20 ms, p99 <= 25 ms, avg >= 58 fps, frames over 33 ms <= 1 %, 0 stalls, draw calls median/max <= 250/350, triangles <= 1.5M/2.0M, texture <= 520 MB, heap <= 350 MB. Measured Passo Sera reference at High: 60 fps, 177-213 draw calls, 1.0-1.7M tris, 436.6 MB texture (`4809ba9` tree). Design caps in the rendering doc: mirror <= 80 calls / 300k tris, probe <= 20 calls per face, shadow <= 40 calls / 400k tris.
- **Whole-loop memory**: `CityWorld` builds all 42 chunks in its constructor. The 15 real chunks hold 424,149 LOD0 tris in memory. At the same density, 42 chunks would hold about 1.19M LOD0 tris plus LOD1/LOD2 (estimate: 42/15 x 424k). That is geometry memory, not per-frame draws; only the visible window draws.

## 3. Systems in detail

### 3.1 Moving traffic

- **What exists.** `traffic.js` streams cars both ways (`ahead = 984 m`, `behind = 660 m`). Spacing is 334-569 m in the travel direction and 460-773 m oncoming. Speeds are 15.71-23.16 m/s (about 57-83 km/h). `renderer.updateTraffic` draws cars within +-278 m of the player (26 m behind in chase view, 146 m in cockpit/rear look, 278 m in orbit/rear look), using `Motor` with the LITE vehicle set (`fleet.js`: 3 traffic footprints + 3 local variants, Italian names such as Viaggio). Up to 6 nearby cars fill `u.cars[6]` for road lighting (`lampOutput[7]`).
- **Feasibility.** The system works and can run on the loop, because it uses the shared `route.js` API. Two gaps: (1) lane logic is right-hand. `plan()` puts lanes at `2.033 * direction` and overtakes on the right (offsets up to 2.792 m). UK driving on the left needs the lane side mirrored and checked against the London road half-width (PAVE 4.25, RAIL 4.68 in `maps/london.js`). Track task F-07 covers this. (2) Vehicles are Italian low-poly shapes. No black cab, bus or UK hatchback exists in the web build.
- **Cost.** Per visible car one LITE `Motor` draw set (Art Bible target 12-15k tris per LITE car; exact draw split not measured here). With 334-569 m spacing, 1-2 cars per view direction is typical, so 1-3 car meshes in view **(estimate)**. Road lighting is analytic and adds 0 draws; the 6-car loop in `roadFrag` costs the same at 0 or 6 cars. If the UK LITE car is 2,000-4,000 tris instead of 12-15k, the saving is large; decide with a measurement.
- **Cheapest coherent system.** Keep `traffic.js` + `Motor` LITE. Flip lane side for `CITY` (or a route flag). Add 4 UK LITE meshes sharing one 1,024 atlas: black cab (target 1,500-3,000 tris), double-decker bus (2,500-4,000 tris), hatchback and van (1,500-2,500 tris) **(estimates)**. Cap visible traffic to 4 in the benchmark view. Do not add far traffic beyond 278 m; rain fog (e-folding about 154 m at cover 0.974 per rendering doc; current tuning uses `rainCloud` 0.42) hides it.
- **Variation with art control.** Benchmark street (chunks 0-3): fixed scripted cars, for example one black cab passing the Half Light at d ~ 70 m, one bus only in Westminster, no bus in the narrow Half Light street. Outside the benchmark: seeded stream from `traffic.js`, 1 car per 330-570 m per direction, district fleet weights (cab and bus in Westminster/City, vans in Docklands). No real operator logo or route text.
- **Kit needs.** Black cab, double-decker, hatchback, van. The v006 Vinish cab (596 tris) and bus (844 tris) are blockout bases, not final LOD0.

### 3.2 Parked vehicles

- **What exists.** v004 three city car tones, 448 tris LOD0 / 264 LOD1, 24 GLBs now in `game/public/london/v004/exports/` (commit `2c8448b`). Placement plan: 107 cars over 42 chunks (usually 2-3 per 80 m, kerbside bays only). `CITY` has no instanced prop sets (`nature.sets = []`), so nothing is placed yet.
- **Feasibility.** Good. Static cars need no simulation, no lights and no animation.
- **Cost.** Two clean options:
  1. **Merge into chunk packets at import** (when chunks 15-41 are rebuilt): 0 extra draws because they join the chunk `trim` family; about 2.5 cars x 448 = 1,120 tris per chunk LOD0, 660 tris LOD1 **(estimate)**.
  2. **Separate instanced sets** now: one `InstancedMesh` per LOD with per-instance tone. 2 draws (LOD0 + LOD1) for all parked cars in the window, about 107 x 448 = 47,936 tris for the whole loop, only the visible window drawn **(estimate)**.
- **Cheapest coherent system.** Option 2 as a new `src/london-props.js` module (new file, one-line wiring from `city.js` later) while chunks 15-41 are still grey-box; migrate to chunk merge when the buildings land. 
- **Variation with art control.** Fixed kerbside bay list per chunk from the v004 plan, with keep-outs at junctions, crossings, the Half Light door, garage mews and yards. Tones rotate charcoal/grey/oxblood. Add one van and one hatchback variant for London character (about 450-700 tris each, estimate). Lamps stay unlit; a parked car never adds a light pool.
- **Kit needs.** v004 cars exist. One van/hatchback optional. No collision mesh: keep parked cars out of the racing line; if gameplay collision is needed, add a simple box list and reuse `contact.js` patterns (section 6).

### 3.3 Pedestrians

- **What exists.** No world pedestrian system. Campaign scenes use `src/campaign/standin.js` (procedural low-poly stand-in with clips `Idle_Loop`, `Walk_Loop`, `Idle_Talking_Loop`) and `characters.js` (GLB swap, clip retarget, `AnimationMixer`). The scratch M3 character test built Elias at 65,194 tris, 52 bones, 52 morphs, 5 clips; it added about 0.8 ms in the shot camera and 1.8-2.4 ms in gameplay camera on the uncapped headless test (not the London build, not the perf gate).
- **Feasibility.** Bounded. A skinned crowd at 65k tris each is not possible inside the gate. Sparse low-poly figures near lit fronts are possible.
- **Cost.** Target LITE pedestrian at 600-1,200 tris (one merged body with shared 1,024 atlas), 200 tris at LOD1 **(estimate)**. 4-8 figures on the benchmark street is 2,400-9,600 tris and 1 draw per figure if skinned, or 1 instanced draw if single-mesh with baked sway/walk. No extra light draws; pedestrians are not lit individually, they use `common` ambient/key plus nearby pools. **(estimate)**
- **Cheapest coherent system.** Do not build a crowd simulation. Build 3-4 low-poly generic citizens (coat, hood, umbrella variants; no story faces) with 3 short clips (idle, walk, talk) on one shared skeleton. Place 2-4 near the Half Light door and one at the Half Light bus stop; 1-2 at South Bank cafe frontage; none on the road. Keep them outside the racing line. Walkers move on the pavement line only and stop at ends.
- **Variation with art control.** Spawn anchors are authored per shopfront anchor from the placement table: 0-2 figures per lit bay, seeded choice of figure and idle offset, deterministic. Benchmark street uses a hand list (for example two figures outside the Half Light under the awning, one waiting at the bus stop). Story characters (Elias, Nathan) are campaign only; generic extras never use their faces.
- **Kit needs.** 3-4 low-poly citizen meshes, 1 shared atlas, 3 clips (own work or CC0 with licence row). None of this exists in the web build today.

### 3.4 Lit shop and restaurant interiors

- **What exists.** v005 four interior cards: cafe, bar, takeaway, newsagent, each 110 / 14 tris, one 1,024 x 1,024 atlas (`shop_interiors_atlas_1024.png`), emissive 1.8. README calc: a 2.2 m panel at 30 m is about 76 x 60 px at 1,440 x 810 and 70 deg FOV. The working tree has `src/london-shops.js` (`buildChunkShops`), which reads manifest block records and places cards, signs, awnings, doors and spills per terrace bay. It merges them per chunk into `interiors`, `signs`, `flat`, `spill` channels at LOD0 and LOD1.
- **Feasibility.** Good. Committed as `b389d47` and wired in `c75ea3e`. Needs a measured draw count.
- **Cost.** Geometry is tiny: per shop bay one interior card (110 tris) plus optional fascia (62), awning (64-232), door (96-130) and spill (2). Draws are the real cost: code shows up to 4 extra chunk draws per active LOD (interiors, signs, flat, spill), one halo mesh overall, and 0 shadow-pass draws. If 3 chunks are LOD0 and 6 chunks are LOD1 in view, the worst case is 12 + 24 = 36 extra draws plus 1 halo **(estimate from code)**. If the probe shows too many calls, drop `signs` and `flat` from LOD1 or merge channels.
- **Cheapest coherent system.** Keep 2D illustrated cards behind existing glazing. Do not build 3D rooms for street view. One 1,024 atlas for interiors, one 2,048 x 256 page for signs, 512 x 256 for spill, as today. All cards sit behind the glass line of v001/v002 terrace bays.
- **Variation with art control.** `planChunk` in `london-shops.js` already uses a fixed seed per block. For the benchmark street (chunks 0-3), add a hand override list: Half Light gets the bar card and a wide spill; its neighbour a cafe; opposite side a newsagent; no two duplicate sign names in one view. Outside the benchmark, seeded rules by district (Westminster: newsagent/cafe; City: newsagent with cyan sign; Docklands and yards: none).
- **Kit needs.** 2 more cards (dining room for South Bank, off-licence/launderette for Camden). The 3D Half Light pub interior is for hero stills only.

### 3.5 Animated traffic signals

- **Status 2026-12-22.** `game/src/london-signals.js` written by Chat 7 (new file, not wired, no shared edits). Exports the 24 s UK cycle (red 10 s, red+amber 2 s, green 9 s, amber 3 s), `signalStateAt`, `signalLit` with overrides, `signalOffset(d)` for a 334 m green wave, and `buildLondonSignals(anchors)` which builds one instanced backdrop plus 3 lens quads per head (14 tris per head, one or two lenses lit, never three). Tested in `tests/london-nightlife.test.js`. It cannot swap the baked red lens today and has no head anchors in the manifest, so it is not wired. Wiring, once anchors exist, is in section 6.2.
- **What exists.** v002 `traffic_light`: 292 / 104 tris, UK head on pole with backing board, push-button box; red lens lit (`M_Kit_SigRed`, 255,48,44 at 4.0, `signalRed` in the manifest), amber and green dark. 6 signals placed in chunks 0-14 at 3 kerb drops. Signals are merged into chunk `trim` and `glow` meshes, so individual lenses cannot swap today. No signal code runs.
- **Feasibility.** Good. This is a small, cheap system.
- **Cost.** Export the signal head as a separate small mesh (pole + hoods + 3 lens quads) and instance it: one `InstancedMesh` for all signals on the loop with a per-instance phase attribute, 1 draw LOD0 + 1 draw LOD1, about 200-300 tris for the trim part plus 6 tris of lenses per signal; 12 signals about 3,000 tris total **(estimate)**. Or bake signal state in a tiny shader (3 emissive colours) and keep 1 draw. No real light: do not take a pool slot from the 8-pool cap for a signal. Optional small halo quad on the lit lens only.
- **Cheapest coherent system.** One instanced signal mesh with a `phase` attribute and a single small material that picks red, red+amber, green or amber by phase. UK sequence: red, red+amber, green, amber, red. Fixed cycle (for example 24 s) with offset by `d` so cars at 50 km/h meet a green wave. Manual phase override for the Half Light crossing and the two benchmark junctions.
- **Variation with art control.** All signals share one cycle table. Benchmark street uses fixed states for the review shot (for example red at the Half Light crossing, green farther on). The existing red lens stays visible in all states as the dark lens material when not lit. One lit lens per head; never three.
- **Kit needs.** Split head mesh from v002 signal (3 lens quads separate), a Belisha beacon for zebra crossings (repo `london_street_beacon_v001` Unreal-only).

### 3.6 Headlights

- **What exists.** `roadFrag` `localLight()` draws a headlight cone and tail glow on the road for the player and up to 6 nearby cars (`u.cars[6]`). `motor.js` draws headlamp lenses with a state-driven shader lobe (`color += tint*(.48+1.69*lamps)*caustic`). `renderer.updateCar` sets `lampsOn`. Headlight colour is 255,241,214 (Art Bible).
- **Feasibility.** Good. Already part of the engine and unchanged by London.
- **Cost.** 0 extra draws. The road shader loops 6 car slots and 8 pools regardless of use; per-pixel cost is fixed and already in the London build. Car lenses are part of the car mesh.
- **Cheapest coherent system.** Reuse. Do not add spot lights or volumetric cones. The wet-road read comes from the analytic head cone plus the pool lighting and mirror. For UK LITE traffic, add an emissive lens face (2 tris each side) and feed the existing car slot; the LITE car does not need the full `motor.js` lens shader if a simple emissive quad plus analytic road cone is enough at distance.
- **Art control.** Benchmark still: one car with headlights on (photo/parked shot or approaching cab), all others off. Headlight beams stay warm white. Car lamps never count against the 8 street pools.

### 3.7 Taillights

- **What exists.** `localLight()` draws the red tail fall and streak on the road (`vec3(1,.049,.021)`); brake raises brightness (`.187 + .591*brake`). `optics.js` isolate plus scatter gives the red bloom mask. `motor.js` tail lens shader; `brakePower` from the car state; `lampOutput[7]` carries lamp health. Tail colour 255,48,44 (Art Bible).
- **Feasibility.** Good. Already in the engine.
- **Cost.** 0 extra draws; the post red mask runs in every frame already. Road tail light exists only for the player and the 6 `cars[6]` slots, which is more than enough at current traffic spacing.
- **Art control.** One braking car in a benchmark shot; red accent rule (never two big red lights competing with the Half Light oxblood). Brake raises brightness only, never shifts colour. Parked cars have tail lamps off.

### 3.8 Commercial signage

- **What exists.** v005 3 fascias: THE COPPER MUG (warm white 1.9), RED KITE CAFE (red 1.35), NORTH STAR NEWS (cyan 1.35), 62 / 14 tris each, atlas 2,048 x 256. Half Light sign and hanging sign glow (v001: 255,244,221 at 1.6). `london-shops.js` signs channel uses the same emissive shader path as interiors (`shopGain`, `lampsOn`), so bloom catches them above the 1.4 threshold. Halos are built only for manifest lamps and Half Light fixtures, not for shop fascias. v004 blank sign+awning 180 / 72 tris exists for custom names.
- **Feasibility.** Good.
- **Cost.** Part of the shop channel draws (0 extra beyond 3.4). Sign geometry is tiny (62 / 14 tris). Texture page 2,048 x 256 is about 2.8 MB decoded with mips **(estimate)**.
- **Cheapest coherent system.** Keep the v005 emissive fascia strip. Do not add real neon tubes or flickering. Invented names only. District zones: Half Light street warm white/red/oxblood; Westminster green/cream and warm white; City cyan and cool white; Docklands yards none; tunnel none.
- **Art control.** One accent per frame. No red and cyan signs in one view. No duplicate names within a view, so 3 names are not enough for 42 chunks: add 5-7 more invented names (barber, books, bakery, green grocer, pharmacy, wine, fish and chips). Sign strength stays 1.3-1.9.
- **Kit needs.** 5-7 more invented fascia strips on the sign atlas; optional blade signs (small projecting signs) at 30-60 tris each.

### 3.9 Ambient audio

- **Status 2026-12-22.** `game/src/london-audio.js` written by Chat 7 (new file, procedural Web Audio only, no sample files, 0 draws, 0 tris, not wired, no shared edits). It has three layers: district beds shaped by rain and `under` (traffic wash, City hum, Docklands dock water, tunnel hum), a Half Light pub murmur near d 0-30 m, and a deterministic one-shot clock (cab pass-by, distant siren, dock clank, air brake; kinds filtered by district). `londonAudio(audio,s,camera)` lazily builds the graph on the first running frame and is a no-op without an AudioContext. Wired with one line in `AudioDirector.update(s)` (section 6.2). Tested in `tests/london-nightlife.test.js`.
- **What exists.** `AudioDirector` (`audio.js`) builds the Web Audio graph (buses, limiter, reverb-like `Reflections`, motor worklet), plays two music tracks (`Afterglow`, `Highline`) and procedural sound modules: `sonic-traffic.js` (`trafficBank`, `Opponents`), `sonic-weather.js` (`rainBank`, `RainSynth`), `sonic-ambience.js` (`Ambience`), `sonic-cues.js`, `sonic-foley.js`, `sonic-sites.js` (`Roadside`, valley falls/bridge/funivia sites). `main.js` updates audio with drive state and rain.
- **Feasibility.** Good for synth beds; needs a London cue set. There is no London street bed, pub murmur, cab/bus pass-by or dock cue. Valley site cues (waterfall, funivia, creek) must not fire on the loop; `sonic-sites` is valley specific.
- **Cost.** 0 draws, 0 tris. CPU audio on the existing Web Audio graph. Each extra looping voice is cheap; keep voices under about 24 total with a simple priority list **(estimate)**.
- **Cheapest coherent system.** New `src/london-audio.js` (new file) with three layers: (1) district bed gains driven by chunk and `rain` (Westminster traffic wash, City office hum, Docklands dock water and gantry clank, tunnel hum under `under`); (2) one-shot triggers from a fixed anchor list (door open, shop bell, cab pass-by, distant siren every 40-90 s, bus air brake); (3) wain-length of Half Light pub murmur near d = 0-30 m. Reuse synth banks where possible; add 3-5 CC0 one-shots with licence rows (BigSoundBank and looneybits CC0 are named in the track doc).
- **Art control.** Anchor triggers only on the benchmark street (2-4 events per minute). Seeded timing outside. No loop under 8 s, low volume, no music ducking except cues. Mute in pause and menu as today.
- **Kit needs.** No meshes. Audio files or synth code; new module with Buffy approval.

### 3.10 Rain

- **What exists.** `weather.js` `Rainfall`: 17,736 instanced streak quads in a 32 x 16 x 32 m periodic cell, one `InstancedBufferGeometry` mesh, layer 2 (main camera only), alpha blend with `preserveTags`. Intensity comes from `rain`; in London `climate.js` mode 2 gives rain = 1. Streaks fade between about 2.4 m and 15.8 m from the eye. Capillary rings and ripple bumps run in `roadFrag` near the camera (under 24 m, in puddles). The London override sets `rainCloud` to 0.42 to thin the optical haze while rain and wetness stay at full value.
- **Feasibility.** Good. Keep as is. `canopy` is `u.forest`, which is 0 in London (no forests), so there is no thinning under trees or awnings yet. That is acceptable; do not edit the shader for it.
- **Cost.** 1 draw call, 35,472 triangles (17,736 quads x 2 tris) while `rain > 0.008`, measured from code (`capacity = 17736`, `quad()` 4 verts / 2 tris). Transparent pass, vertex-animated. GPU time not isolated; it is in every existing Passo Sera rain measurement (High rain 60.0 fps, 185/213 calls, 1,345k/1,645k tris at `4809ba9`).
- **Art control.** Rain never hides lane lines or the car silhouette (Art Bible). Benchmark street uses heavy Rain. No rain in the mirror pass (layer 2 is not in mirror layers), so mirror reflections stay clean.

### 3.11 Wet reflections

- **What exists.** Three reflection systems, all kept:
  1. **Planar road mirror** (`renderer.mirror`): reflected camera, 4 degrees wider FOV, target 720 x 405 base, mip-mapped, resized by preset `mirrorScale` (High 0.64, parked 0.712). Runs when `damp > 0.001` (always in London Rain). Cadence from `fidelity.reflectionSchedule` (High: every frame or every other frame by movement). In London `city.visible` pass 1 draws LOD1 buildings within +-267 m, shop extras at LOD1, halos, traffic within the mirror window, and hides the sky. `roadFrag` samples it with a roughness-driven LOD, puddle distortion and a London 5-tap vertical smear.
  2. **Cube probe** (`renderer.reflections`): 256 px base (High 320), full update when the car moved more than 10 m, else one face per 8-frame order. In London pass 2 draws LOD2 chunks (640 m ahead, 280 m behind) and the skyline. Used by car paint and glass (`motor.js`, `glazing.js`).
  3. **Analytic road lighting**: 8 pools, 4 lamp shadow tiles and car lamps in `roadFrag`; reflection-like highlights on wet ground come from specular plus pool light plus streaks.
- **Feasibility.** Good. Keep. Do not add screen-space reflections or per-wall planar mirrors; the road mirror plus analytic pools is the STRADA look.
- **Cost.** Mirror is a second scene draw of the near window: with LOD1 at up to 4 family draws per chunk over about 5 chunks, plus shop extras (up to 4 each, mostly interiors only in LOD2), traffic and halos. Design budget: <= 80 calls, <= 300k tris; the rendering doc estimates 25-40 calls **(estimate, not measured by this lane)**. Probe: <= 20 calls per face by design; typical one face per frame. The road shader pays for 8 pool iterations and 6 car slots per pixel.
- **Cheapest coherent system.** Keep LOD1-only buildings in the mirror, keep shop and sign cards on layer 0 so they appear in the wet road, keep `passId` gating so the mirror pass does not sample itself. For the benchmark still, make sure lamp glass, lit windows, shop fascia and the Half Light sign are in the mirror window (they are default layer 0).
- **Art control.** Puddles sit at road crown edges (shader water field), not on the driving line. No glow without a fixture. 8 pool cap and 4 shadow casters are hard (Art Bible). Benchmark checks from the rendering doc section 5 apply: warm pool around 255,196,120; window glow 255,214,170; no crushed black; 0 % clipped whites outside lamp cores and the sunless sky.

## 4. Benchmark street plan (The Half Light street, chunks 0-3, d 0-250 m)

This is the one street to prove first. It uses only assets that exist or are listed as the next small kits.

| Element | Placement and count | System |
| --- | --- | --- |
| Buildings | v001 terraces both sides (existing), Half Light front at d 0.00-6.22 m left, gap at garage mews 244-262 left | chunk packet |
| Lamps | 3 Victorian lamps outside Half Light (from manifest), modern lamps every 22 m alternating sides (v004 plan); pools auto-picked nearest 8; 4 shadow tiles | 8-pool uniform array |
| Lit shops | Bar card + wide spill at Half Light; 4-6 lit bays per chunk from `planChunk` with hand override; 1-2 awnings in view; warm white + red fascias only | v005 + `london-shops.js` |
| Doorways | Every third bay; single-lantern at pub side, double-glazed at one shop | v005 |
| Parked cars | 3 per chunk in bays (v004 plan), tones rotated, unlit | v004 props path |
| Traffic | 1 black cab passing at d ~ 70 m, 1 parked van; no bus in the narrow street; 6-car analytic slots | `traffic.js` + UK LITE kit |
| Signals | Static red at the Half Light crossing for the still; animated loop after kit split | signals module |
| Pedestrians | 2 idle under the Half Light awning, 1 at the bus stop (after LITE figures exist) | new low-poly figures |
| Rain | Full rain, 17,736 quads | `weather.js` |
| Audio | Rain bed, Half Light murmur, one distant siren, cab pass-by | `london-audio.js` |

Shots to judge it (same camera positions as the rendering doc section 5.1, 1,440 x 810, High, fresh page):
S1 street still at d ~ 40 m toward the tower (Half Light sign, 30 % windows, 2-3 pools, wet mirror);
S2 chase d 0-250 m; S3 overhead d 120 m; S4 rain night at d 60 m; S5 landmark at d 700 and 1,000 m.
Run `tools/strada/perf-probe.mjs` on each and record calls, tris, texture MB, heap, fps, p50/p95/p99 and >33 ms count against the gate.

## 5. Cost summary for the benchmark street

Per-frame cost of the systems above, in one place. All numbers are **estimates from code design** unless marked measured. No measured London total exists yet from this lane.

| Item | Draws added | Tris added | Basis |
| --- | ---: | ---: | --- |
| 8 lamp pools + 4 shadow tiles | 0 (uniforms) | 0 | Shadow tiles: up to 2 refreshes per frame, each a small depth redraw of `visible(pool.d, 28, 28)` |
| Rain | 1 | 35,472 | Measured from code: 17,736 quads x 2 |
| Shop extras (v005) | up to 4 per chunk per active LOD; 1 halo mesh | < 500 per shop bay | Read from `london-shops.js` and `city.js`; 3 LOD0 + 6 LOD1 chunks in view gives worst case 36 + 1 draws (estimate) |
| Parked cars | 0 merged / 2 instanced | about 1,120 per chunk LOD0 merged / 47,936 whole loop instanced | Estimate from 448 tris x counts |
| Moving traffic | 1-3 car draw sets | 2,000-4,000 per UK LITE car (target) | Estimate; road lights are analytic |
| Signals (animated) | 2 total (LOD0 + LOD1) | about 3,000 total | Estimate for 12 signals |
| Pedestrians | 1 per figure or 1 instanced | 2,400-9,600 for 4-8 LITE figures | Estimate |
| Audio | 0 | 0 | CPU only |
| Mirror pass | counted in gate (<= 80 calls) | <= 300k | Design cap |
| Probe pass | <= 20 calls per face | not capped in doc | Design cap |
| Main gate | median/max <= 250/350 calls | med/max <= 1.5M/2.0M | Measured Passo High reference 177-213 calls, 1.0-1.7M tris |

## 6. Coordination and collisions (file lanes and physical contact)

### 6.1 Shared files and owners

| Path | Owner / state on 2026-12-22 | Rule for this lane |
| --- | --- | --- |
| `game/src/city.js`, `london-surface.js`, `surface.js`, `light.js`, `optics.js`, `renderer.js`, `main.js` | Chat 13 (`b389d47`, `c75ea3e` landed; Passo Sera parity `2f4421c`) | Read only. Propose new modules and one-line wiring; Buffy approves shared changes. |
| `game/src/london-shops.js`, `game/tools/strada/import-london-v005.mjs`, `game/public/london/v005/shop-kit.json` | Committed by another lane (`b389d47`, wired `c75ea3e`) | Do not edit. My v005 GLBs and atlases are committed in `public/london/v005/{exports,textures}` (`2c8448b`). |
| `game/src/london-props.js`, `game/tools/strada/import-london-v004.mjs`, `game/public/london/v004/props-kit.json` | v004 import lane (untracked in the working tree on 2026-12-22) | Do not edit. This lane did not write or touch `london-props.js`; the v004 import lane got there first. |
| `game/src/london-signals.js`, `game/src/london-audio.js`, `game/tests/london-nightlife.test.js` | Chat 7 lane, written 2026-12-22 (new files, not wired) | Own files. One wiring line each, handed to Chat 13 / audio owner; do not edit shared files from here. |
| `game/public/london/v001/`, `game/tools/strada/import-london-kit.mjs`, `game/src/london-pack.js` | Importer lane (Chat 6 per brief; `LONDON_IMPORT.md` credits Chat 7 exporter) | Read only. Do not run the importer on the live checkout while other chats edit. Dry-run in scratch only. |
| `game/src/maps/london.js` (gaps, districts, skyline slots, lamps) | World / map pack | Read only; keep story gaps. |
| `assets/london/v001`-`v005`, `docs/pipeline/OVERDRIVE_LONDON_ART_ASSETS.md`, `OVERDRIVE_NIGHTLIFE_PLAN.md`, `game/public/london/v00{4,5}` runtime copies | This lane (Chat 7) | New work goes in `v007+`; no edits to v001-v005. |
| `docs/knowledge/assets/licences.md` | Any agent appends | Rows added 2026-12-22 for v004, v005 and v006 findings. |

### 6.2 New modules and wiring lines (status 2026-12-22, approved by HEADMASTER ruling 3)

1. `src/london-props.js` - **already written by the v004 import lane** (untracked, reads `props-kit.json` v004 kit). Chat 7 did not write or touch it. Its own wiring belongs to that lane and Chat 13.
2. `src/london-signals.js` - **written by Chat 7** (new file, tested, not wired). Exposes `buildLondonSignals(anchors)` returning `{group, update, count, triangles}`. Needs real head anchors (x, z, yaw, d) in the manifest or a split signal head mesh first. When anchors exist, the wiring in the `CITY` block of `renderer.prepare`, after `this.city = new CityWorld(...)`, is:
   `this.londonSignals = buildLondonSignals(activePack()?.manifest?.signalHeads || [])`
   and in `draw()`: `this.londonSignals?.update(time, cameraD)`. With the anchor list empty (`|| []`) the first line is a safe no-op, so it can go in now and light up when data lands. Import: `import {buildLondonSignals} from './london-signals.js'`.
3. `src/london-audio.js` - **written by Chat 7** (new file, tested, not wired). One wiring line in `AudioDirector.update(s)` (`game/src/audio.js`), directly after `const packet=state.sample(s,camera)`:
   `londonAudio(this,s,camera)`
   Import: `import {londonAudio} from './london-audio.js'`. It lazily builds the graph on the first running frame and no-ops without an AudioContext, muted, or asleep.
4. Tests: `tests/london-nightlife.test.js` added by Chat 7 (signals cycle, offsets, overrides, instancing, empty anchors; audio zones, beds, one-shot clock, no-op helper; 9 pass). `tests/london-props.test.js` belongs to the v004 import lane. Existing tests untouched.

### 6.3 Physical collision and race line

- Parked cars, bins, phone boxes, benches, trees, planters and railings are static scenery. Put them in kerbside bays and on pavements, outside the racing line and clear of junctions, crossings, the Half Light door, garage mews and yards (v004 placement plan rules).
- The London city meshes are visual only today. `chassis.js` / `contact.js` (`vehicleContact`, `barrierContact`) work from route barriers and traffic objects. Do not edit `motor.js`, `chassis.js` or `contact.js` from this lane. If gameplay needs parked-car collision, add a small static box list to the placement table and a cheap sphere/box test in a new module or the gameplay lane, never a mesh collider.
- Moving traffic already uses the existing traffic and contact code (`traffic.js`, `contact.js`). The UK left-lane change is a route flag or map profile value, not a new physics system.
- Pedestrian figures stay on pavements; no player-car collision with them (avoid gore, Art Bible).

### 6.4 Streaming and scalability

- All 42 chunks are built at load in `CityWorld`; geometry memory scales with chunk count. The 15 real chunks hold 424,149 LOD0 tris; a full loop at the same density is about 1.19M LOD0 tris in memory (estimate). Keep per-chunk LOD0 under 80k and merge props into chunk packets where possible.
- Follow the chunk stream for any new prop set: populate from the visible window, not from all 42 chunks every frame. `nature.populate` rebuilds only when the car moved 5.5 m or view changes; reuse that idea.
- Draw calls are the main risk, not triangles. Each extra channel per chunk multiplies across the 18-27 chunk window and 4 passes. Measure mirror and main separately.

## 7. Order of work and what I need from Buffy

1. Measure shop draw counts with `tools/budget.mjs` now that the v005 merge is committed (`b389d47`, `c75ea3e`).
2. Placement pass for all 42 chunks (v004 props + manifest lamps/props/paint) using a new `london-props.js`; no edits to city.js from this lane.
3. Building kit for chunks 15-41: stucco bay, 4-6 storey brick/stone block, City office, Canary Wharf base, Docklands warehouse/shed. This is the largest gap (see asset doc section 6).
4. UK traffic LITE models + left-hand lane fit; signal lens split; more invented fascia names.
5. Low-poly pedestrians and London audio as smaller follow-ups.
6. Re-run the London High perf probe on the benchmark street after each step, against the gate in section 2. Do not add a system that pushes the median over 16.7 ms or p99 over 25 ms.

HEADMASTER rulings received 2026-12-22: Mayfair stays reserve only; keep ground family 4 (no v002 pavement kit, no v003 ground tiles); the new modules and wiring lines are approved, with `city.js` left to Chat 13 until the Half Light street work ends; the two `3dmr` files stay on hold and Chat 7 corrected the v006 README; budget and probe runs wait until Chat 13 ends (no quiet checkout needed yet).

Status after the rulings: `src/london-signals.js` and `src/london-audio.js` are written and tested (not wired); `src/london-props.js` is owned by the v004 import lane; building kit v007 is built and verified but not imported (asset doc section 4 and section 8).

## 8. Method and limits

- Read the real source files listed at the top. Facts about passes, uniform arrays, pool caps, LOD rules, shop channels and traffic are read from that code.
- Asset counts come from `assets/london/import/v001/manifest.json` and the v004/v005 stats and READMEs.
- This document is a plan, not a test record. No code was edited, no screenshot was taken, no probe was run by Chat 7 this turn. All per-system costs marked estimate must be confirmed with `tools/budget.mjs` and `tools/strada/perf-probe.mjs` when the game checkout is quiet.

