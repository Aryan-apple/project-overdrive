# STRADA Web Architecture (Stages 1 and 6, read-only review)

Review date: 2026-12-21.
Scope: read-only investigation of the open-source STRADA racing game
(https://github.com/Leonxlnx/Strada, MIT, "STRADA · Passo Sera", version 1.0.0).
The source was copied read-only to `scratch/c_tmp/strada_web_chat10`.
No file in STRADA, `UnrealProject` (Unreal), the London map or any other chat's
files was changed. Nothing was installed, built or deployed during this review.

Owner of this doc: Chat 10 (Stages 1 and 6). Other chats own the web run copy
(Chat 6), rendering/shaders (Chat 13) and vehicles/cockpit/assets (Chat 7).

---

## 1. Project architecture

### 1.1 Repo layout

| Path | Contents |
| --- | --- |
| `index.html` | Single-page entry: `#world` canvas, `#hud`, `#overlay`, loading screen; loads `src/boot.js` as a module. |
| `src/` | 169 runtime JS modules, about 32,500 lines. All game code is plain ES modules. |
| `src/style.css`, `src/controls.css` | HUD, menu and touch-control CSS. |
| `public/models/` | 32 MB of custom binary models: `.car` / `-lite.car` car meshes, `.bin` landmark and world meshes, `contact.bin` puddle mask, `funivia.bin` lift survey + path. |
| `public/surface/` | 48 MB of surface textures (WebP/PNG atlases) plus `bosco.bin` and `onda.bin` data tables. |
| `public/sound/` | Two music tracks, `Afterglow.mp3` and `Highline.mp3` (3.3 MB each). No engine samples: engine sound is synthesized at run time. |
| `public/plates/` | Nine loading/Photo-mode images (`1.webp`..`9.webp`). |
| `art/` | 68 files: editable Blender scenes (`.blend`) and Python generators (cars, cockpit, scenery, textures, `score.py` music). Blender 5.2 files; not needed to play or build from the shipped assets. |
| `tests/` | 63 Node test files (`node --test`), mostly pure-math checks of simulation, damage, routing, audio DSP, UI models. |
| `tools/` | 82 Node/Python/PowerShell tools: build helpers, browser checks, film capture, model/terrain tables, portable packing. |
| `server/` | Optional private-drive relay: Cloudflare Worker (`index.js`) plus D1 SQL schema (`drizzle/0000_private_drive.sql`). Solo play does not use it. |
| `package.json`, `package-lock.json` | Build/test dependencies. |
| `README.md`, `LICENSE`, `THREE-LICENSE.txt`, `QR-LICENSE.txt`, `FILMS.md` | Docs, MIT licence and third-party notices. |

`src/` has no build-time framework (no React/Vue). UI is plain DOM with template
strings, canvas 2D for instruments and the route map, and WebGL via Three.js.

### 1.2 Build tooling and entry points

- Runtime: Vite 7.3.8, ES modules, Node.js 22.22+ (README).
- `npm ci` installs dependencies; `npm run dev` runs Vite on `127.0.0.1`.
- `npm run build` writes the static site to `dist/`.
- `npm run portable` runs the Vite build then `tools/portable.mjs`, which packs
  `plates/`, `models/`, `surface/`, `sound/`, the CSS, the JS bundle and licence
  text into one self-contained `play/Strada.html` (base64 payloads, models/JS gzip).
  `src/asset.js` resolves paths through `globalThis.__stradaFiles` when that map exists.
- `npm test` runs 63 Node tests; also `verify:route` (`tools/survey.mjs`),
  `verify:portable` (`tools/portable-check.mjs`), `verify:shaders` (`tools/glsl.mjs`,
  needs `glslangValidator`). Optional browser checks use installed Chrome + Playwright.
- Hosted edition only: `tools/site-static.mjs` packs models into byte-range groups
  (`src/asset.js` `packedModels`); the standard `dist/` does not need it.
- Entry chain: `index.html` -> `src/boot.js` -> `launch()` in `src/main.js` ->
  `new Strada()` -> `prepare()` loads renderer/assets/audio, then
  `requestAnimationFrame(this.frame)` starts the loop.

### 1.3 Module map

| Group | Main modules | Role |
| --- | --- | --- |
| Orchestrator | `main.js` (`class Strada`) | Owns prefs/save, drive state, renderer, HUD, menu, audio, input, trial, sectors, journey, duo; runs the frame loop. |
| Core simulation | `drive.js` (`Drive`), `chassis.js`, `ride.js`, `casing.js`, `thermals.js`, `aero.js`, `flex.js`, `wishbone.js`, `contact.js`, `incident.js` | Road-space vehicle model, tyres, suspension, brakes, damage, collisions. |
| World math | `route.js` | Single source of truth for the 24 km road: arc-length tables, heading/grade/curve/bank/altitude, `terrainHeight`, bridges/tunnels/towns/forests/creeks, `roadPoint`, `blend`, `noise`. |
| Traffic and racing | `traffic.js`, `race.js`, `classification.js`, `trial.js`, `sectors.js`, `journey.js`, `duo.js` | Kinematic traffic, five AI opponents, race order/points, ghost recorder/line, sector records, free-drive bookmark, private two-car session. |
| Input and feedback | `input.js`, `touch.js`, `feedback.js`, `orbit.js`, `glance.js` | Keyboard/gamepad/touch maps, dead zone, rumble, mirror glance and photo orbit. |
| Presentation | `renderer.js`, `light.js`, `optics.js`, `surface.js`, `surface-images.js`, `fidelity.js`, `driving-resolution.js`, `pacing.js`, `reconstruct.js`, `warmup.js` | Scene build, lighting, post, resolution/quality plan, frame pacing, shader warm-up. |
| Scenery builders | `road.js`, `road-pair.js`, `road-bands.js`, `rail-repair.js`, `scatter.js`, `soil.js`, `soil-view.js`, `nature.js`, `vegetation.js`, `scatter-worker.js`, plus landmark modules (`argine.js`, `basin.js`, `bridges.js`, `cascata.js`, `crinale.js`, `forte.js`, `funivia.js`, `ivy.js`, `osservatorio.js`, `porto.js`, `riva.js`, `sprigs.js`, `stella.js`, `sottobosco.js`, `tunnels.js`, `villages.js`, `wings.js`) | Stream 80 m road/terrain chunks, vegetation, rock, villages, bridges, tunnels, waterfall, lift, fortress, lighthouse. |
| Vehicles | `motor.js`, `livery.js`, `rim.js`, `calipers.js`, `rolling.js`, `glazing.js`, `cockpit.js`, `cockpit-dials.js`, `cockpit-weather.js`, `cockpit-hands.js`, `instruments.js`, `instrument-type.js`, `gauge-*`/dial modules, `fleet.js`, `rival.js` | Car mesh loader, paint/design shader, wheels, glass, cockpit, instruments, AI/traffic car pool. |
| Damage | `damage.js`, `damage-core.js`, `damage-worker.js`, `damage-channel.js`, `damage-components.js`, `damage-glass.js`, `damage-lenses.js`, `damage-trim.js`, `crash-fx.js`, `crash-*.js`, `debris.js` | Panel dents via `DentSolver`, glass cracks, lamps, wear maps, impact FX; worker offloads mesh math. |
| Audio | `audio.js` (`AudioDirector`), `engine.js`, `sonic-state.js`, `sonic-power.js`, `sonic-road.js`, `sonic-traffic.js`, `sonic-weather.js`, `sonic-ambience.js`, `sonic-sites.js`, `sonic-cues.js`, `sonic-foley.js` | Engine/tyre/traffic/weather/ambience WebAudio synth, 111-float state packet, 3D cues, music decks. |
| UI | `hud.js`, `hud-*`, `menu.js`, `settings.js`, `chart.js`, `navigation.js`, `icons.js`, `photo-views.js`, `lens.js`, `plates.js` | HUD DOM/canvas, menu pages, settings model, loading gallery. |
| Data helpers | `asset.js`, `plates.js`, `climate.js`, `patina.js`, `leaves.js`, `weather.js`, `contact-trails.js` | Asset URL resolution, climate/weather zones, wetness film, rain, tyre trails. |
| Private drive | `private-link.js`, `duo.js`, `invite-qr.js`, `server/index.js` | Invite/QR, WebRTC data channel, same-origin relay, 2-car sync. Optional. |
| Debug/tools | `inspection.html`, `tools/*` | Film capture, budget probe, browser checks, model generators. |

### 1.4 How modules communicate

- `Strada` (`main.js`) is the hub. It constructs `Drive`, `Trial`, `SectorBook`,
  `Journey`, `AudioDirector`, `Input`, `Menu`, `HUD`, `Renderer`, `Duo`.
- `Drive` owns the simulation `State` (the `Drive` instance itself) and emits events
  through a callback passed in the constructor: `start`, `shift`, `shiftLimit`,
  `split`, `finish`, `impact`, `recover`, `pilot`, `blowout`, `shift`.
  `main.js::event(type,data)` fans events out to audio cues, HUD toasts, crash FX,
  cockpit impact, vibration and game-flow (finish menu, best time save).
- `Drive` does not import renderer, audio or DOM. It imports pure math/physics modules
  and `route.js`. This is why most of it is testable in Node.
- `Renderer.draw(s, time, orbit, still)` pulls from `s`: it does not drive simulation.
  It reads `s.d`, `s.yaw`, `s.rails`, `s.nearby`, `s.crashes`, etc.
- `AudioDirector.update(s)` reads the `Drive` state, builds the 111-float packet
  through `SonicState.sample(s, camera)`, posts it to the AudioWorklet (or buffer
  fallback), and reads the packet's shading values for reflections and cues.
- `Input` pushes key/pointer/gamepad state into `app.state` only indirectly:
  `main.js::frame` calls `input.read()` to get `{throttle, brake, turn, hand, look, back}`
  and passes it to `s.tick(input)`. Menu keys call `app.menu.key(code)` directly.
- `Menu` and `HUD` are DOM views. `Menu` calls `app.action(name)`, `app.restart()`,
  `app.select(id)`, `app.setPaint()`, `app.applyPrefs()`, `app.save()`,
  `app.audio.cue(...)`, `app.photo()`. `HUD` only reads state and calls `onAction`
  for touch buttons (recover, sound, camera, pause, etc.).
- `Trial` (ghost + rival line), `SectorBook` and `Journey` are followers of `State`;
  `main.js` calls `trial.tick(s)` inside the fixed-step loop and `sector`/`journey`
  on events. `Trial` uses `localStorage` for the best ghost; `SectorBook` uses
  `localStorage` key `strada-passo-sera-sectors-1`.
- Workers: `Landscape` owns one `scatter-worker.js?worker&inline` worker and posts
  one job at a time (`road`/`grove`/`soil`, 80 m chunks), transferring `ArrayBuffer`s.
  Damage uses `damage-worker.js?worker&inline`; the main thread owns GPU buffers and
  receives committed snapshots. Audio uses an inline `AudioWorklet` (`engine.js`
  builds the worklet source string from `PowerUnit`/`RoadNoise` classes) with a
  `BufferMotor` fallback when worklets are blocked.

---

## 2. Game loop and fixed-step simulation

`Strada.frame(now)` in `src/main.js`:

1. Skip when tab hidden, WebGL context lost or a photo is saving.
2. `seconds = (now - last)/1000`; `input = input.read()`.
3. Update look/mirror glance (`g.look.update`), decide `still` (menu open, parked and
   dry, or duo locked).
4. If not still: accumulate `this.step += clamp(seconds, 0, 0.1)`.
   While `step >= TICK && !finished`:
   - `budget = TICK / impactRate(s)`; `step -= budget`; `s.tick(input)`.
   - `input.feedback.sample(s, TICK)`; if racing, `trial.tick(s)`; if wrecked past
     `wreckDuration`, `s.recover()`.
   So simulation runs at a fixed `TICK = 1/120 s` (`src/drive.js`). Free-drive crash
   slow motion changes the wall-clock spacing (`impactRate` in `incident.js`), not the
   physics step: the contact solver always advances in uniform 120 Hz steps.
5. `s.tick` itself subdivides fast-contact steps: `subdivisions(s, dt)` in `drive.js`
   computes 1..8 sub-steps when two hulls could touch (about 20 cm max travel per
   contact test), then each sub-step runs `stepChassis`, `updateTraffic`, vehicle and
   barrier contacts, `suspension`, and `scoreRace` when competing.
6. Fixed steps are followed by checkpoints (`journey.checkpoint`), rumble flush, HUD
   rival update, and a skip check for parked/idle frames.
7. Presentation pacing: `FramePacer.present(now, frameRate, dirty)` optionally limits
   *draws* to 60/30 FPS (`pacing.js`); simulation and input still run every callback.
8. `audio.update(s)`, `hud.update(s, now, fps)`, then `g.draw(s, s.time, orbit, still)`.
9. When still (menu/photo/parked): no simulation; menus can trigger progressive
   still refinement (`g.refine` up to `stillSamples`) and the renderer reuses cached
   shadow/reflection targets. Photo mode freezes simulation and can export a PNG.

Other loop facts:
- `Drive.reset(distance, mode)` sets modes `'drive'`, `'trial'`, `'race'` (plus
  `'pair'` for private drive), resets chassis/traffic/gears and timing.
- Frame loop tolerates long frames by capping `seconds` at 0.1 s and letting the
  accumulator catch up; `tick(dt)` also splits any `dt > TICK` into equal substeps.
- Quality/resolution adaptation runs inside the frame loop from frame statistics
  (`measure`), never inside physics.

---

## 3. Gameplay systems

### 3.1 Driving model (`drive.js`, `chassis.js`, `ride.js`, `casing.js`, `thermals.js`)

- Road-space state: distance `d` along the centreline (0..24000 m), lateral offset
  `l`, heading `yaw`, speed `vel`, lateral speed `sideVel`, yaw rate `rot`, plus 3D
  body `heave/pitch/roll`, wheel loads, wheel travel, slip angles, etc.
- `chassis.js`: 3 cars with per-car setup (`setup[]`: wheelbase, wheel radius, weight
  split, inertia, drive split, redline, 5-7 gear ratios, cornering stiffness, aero,
  turbo delivery, spring scale, brakes, lock, boost).
  `setRatio` selects gears (automatic or manual paddles; reverse hold logic), shift
  cut length differs per car. `powertrain` handles throttle/brake/reverse, engine
  braking, gear shift torque cut, idle vibration and engine damage. `axle`/`tire`
  solve combined-slip tyre forces with load transfer and assists (`tour` vs `sport`).
  `stepChassis` integrates in the road frame using route heading/curve/grade/bank.
- `suspension(s, dt)` is a separate spring/damper pass over body heave/pitch/roll and
  wheel positions, plus bump stops and aero/wing loads.
- `ride.js` samples road roughness, joints, puddles, coatings and wing motion;
  `casing.js` models tyre pressure, heat, wear, leaks and blowouts; `thermals.js`
  models brakes (fade, rotor heat), engine temperature and aero; `aero.js`, `flex.js`,
  `wishbone.js` are visual/mechanical extras for aero surfaces, flex and suspension.
- Weather/climate: `climate.js` maps weather preset (0..3) and route distance to
  `rain`, `wetness`, `cover`, used by grip, visuals and audio.

### 3.2 Collisions (`contact.js`)

- Custom 2D rigid-body contact solver in road space, not a physics library.
- Each car has a convex 8-point hull (chamfered corners from `setup` and `lineup` edge).
- Vehicle-vehicle: separating-axis test on rotated polygons, impulse resolution with
  mass/inertia, restitution/friction, contact point and normal, delta-V; both bodies
  receive damage via `mechanicalDamage`. Critical delta-V `WRECK_DELTA_V = 15 m/s`
  wrecks the player car.
- Barrier contact: rail/road width from `route.js`, `RailHistory` (rail bend, paint,
  detach/repair) and lateral clipping; railway wear/repair in `rail-repair.js`.
- Contacts feed `Drive.notifyContact` -> `impact` event, hit cooldown history,
  `bodyWear`, `alignment`, penalties in time trial/race, crash FX, glass cracks,
  audio impact cues and rumble.
- `incident.js`: free-drive critical impact triggers a 4.8 s slow-motion crash
  camera (`captureImpact`, `impactView`) and `timeToRepair`.

### 3.3 Timing, sectors, time trial and ghost

- `route.js`: `LENGTH = 24000`, `STAGE = 4000`, `CHUNK = 80`, six sections
  (`Lago di Sera`, `Bosco Verde`, `San Luca`, `Val di Rocca`, `Passo delle Aquile`,
  `Costa d'Oro`), finish `Punta Stella`.
- `Drive.tick` splits at each 4 km stage boundary: records `sectorTimes`,
  `sectorPeaks`, `lastGate`; at 24 km sets `finished` and emits `finish`.
  The clock starts on throttle or when rolling (`start` event). Free-drive `recover`
  has no penalty; timed modes add 1 s / 3 s / 8 s for impacts or recovery as defined
  in `drive.js`/`contact.js`.
- `trial.js`: `Recorder` captures a ghost at 12 Hz (32768 samples, 16-byte little-endian
  samples, header 16 bytes, magic `SRAS1`), stored as base64 in `localStorage`.
  `GhostLine` decodes, samples and interpolates; `Trial` manages the rival line
  (`Auto` = best ghost, `Pace car` = reference car, `Off`), ghost playback, split
  notices and validation (`valid`: clean time trial from the start).
- `sectors.js`: `SectorBook` keeps best sector times (six) in `localStorage`, builds
  the outcome table with per-sector deltas against the active rival/best line, and
  the six-sector "ideal" time.
- `journey.js`: free-drive bookmark, saved on `pagehide` / checkpoint timer and shown
  on the route map; `valid` check.
- HUD: `hud.js` shows position/field in race, section name, next section, remaining
  distance, progress bar, discipline, chrono, rival delta, penalty, speed/gear,
  assists, damage/repair warnings, toasts, instruments (canvas dials) and route chart.

### 3.4 Race (`race.js`, `classification.js`)

- Six cars: five `Opponent` AI cars and the player, starting in a grid on the road
  (`raceGrid` entries with driver name, car model, tint, grid distance).
- `Opponent` uses the same `Drive`/`setup` chassis simulation as the player
  (`stepChassis`), with AI inputs from `plan`/`pace`/`navigate`: target speed from
  route curvature, wetness and grip; braking margins; lane choice/overtaking;
  reactive start delay; difficulty 0..1 scales power/reaction/grip/braking.
- Race state `s.race` holds `order`, player row, `difficulty`, `total`, `place`,
  gaps ahead/behind, elapsed time, `nextPlan`. `standings` sorts by finish time if
  present else distance; `scoreRace` checks finish-line crossing with sub-step
  interpolation (`crossing`) and records finish times.
- `classification.js` renders the grid/standings/finish table: finished times,
  gaps to leader, "left" distance labels; no fake times for cars still running.
- Finish: `main.js::event('finish')` shows the finish page (race result or drive
  completion), stores best valid trial time, refreshes sector book and ghost.
- Traffic is disabled in race and trial (`updateTraffic` clears it when racing/
  competing); AI race cars use `s.traffic` list as opponents (race uses `nearby`).

### 3.5 Traffic and cruise (`traffic.js`)

- Light kinematic traffic, independent of full chassis simulation: cars spawn in
  streams ahead/behind (`stream`), with `id` 0..2 (three body models), `variant`
  (local commuter variants 3..5 chosen by `variantAt`), speed, lane, tint.
- `createCar` initializes `throttle = .16`; `moveCar` steers to target lane,
  follows/brakes for cars ahead, passes slower cars, reacts to player/traffic
  contacts via `vehicleContactPlayerTraffic` / `barrierContactTraffic`, damage and
  wreck states.
- `cruiseControls(s, dt)` is the free-drive cruise autopilot: lane keeping and speed
  target, returns `Input`. Toggle with `V`; cruise switches off when the player
  touches controls or in race/trial/private drive.
- `nearby` is a sorted list of traffic (or race cars) within 462 m; used by contact,
  renderer pool, audio traffic voices and HUD warnings.

### 3.6 Garage, customisation, save and menus

- `motor.js`: `lineup` (Corsa 6S, Falco R, Strale 82) and eight paint colours;
  `.car` binary loader builds `Motor` meshes and paint/design shaders; `livery.js`
  defines liveries/finishes/rims/race numbers and `designFor`/`gridDesign`/counter.
- `menu.js` pages: loading/entry, pause, garage (choose car + paint swatches),
  workshop (paint, livery, finish, rims, restore original), race (grid table,
  start race, difficulty), trial (start trial, rival), standings, splits, route
  map with elevation profile and bookmark, lookouts/viewpoint (free-drive teleport
  to landmarks), controls, settings (Video/Driving/View/Audio/Touch tabs from
  `settings.js` groups), photo mode (camera presets, orbit, aperture, focus, export),
  finish (race result / drive complete / trial result), restart, endRace/endTrial,
  travel, bookmark, duo/private-drive pages.
- `settings.js`: groups and rows with labels/help, `lockReason` (e.g. traffic/cinematic
  locked in race/trial, host-locked weather in private drive), `preferenceRows`,
  volume adjust, tabs.
- Persistence: `localStorage` key `strada-passo-sera-1` holds all prefs (quality,
  frame limit, controls, audio, camera, assists, paints[3], designs[3][3], best time,
  track). `settings()` clamps loaded values by caps and type-checks booleans/numbers;
  `strada-passo-sera-sectors-1` holds six best sector times; trial ghost has its own
  save key in `trial.js`; journey bookmark its own key. `?test=1` staging mode skips
  saves and fixes defaults.
- Controls: `input.js` keyboard map (W/Up throttle, S/Down brake/reverse, A/D/Left/Right
  steer, Space handbrake, Z/X paddles, C camera, Q/E/B look, R recover, V cruise,
  M/N sound/music, H/F HUD/fullscreen, P photo, Esc pause), gamepad standard mapping
  with dead zone `.098`, touch deck (`touch.js`: slider or buttons, travel, size,
  contrast, left pedals), vibration via `feedback.js`. Photo mode also supports
  wheel zoom, drag orbit, F/G aperture/focus.

---

## 4. Audio system (`audio.js`, `engine.js`, `sonic-*.js`)

- **Engine sound is fully procedural**, not sample playback. `engine.js` contains
  `engineBank(sampleRate)` (impulse responses / tables) and `MotorSynth` which runs
  the same DSP classes in the main thread fallback and in an `AudioWorklet`
  (`registerProcessor("verona", ...)`), with `BufferMotor` scheduling ahead on
  non-secure hosts. Engine model is built from `PowerUnit` (`sonic-power.js`):
  firing pulses, exhaust/runner resonances, turbo, load and RPM mapping per car.
  `RoadNoise` (`sonic-road.js`) handles tyre/road rolling, slip, surface roughness,
  puddles and wind; `Opponents`/`sonic-traffic.js` combines up to five traffic
  voices; `RainSynth` (`sonic-weather.js`) and `Ambience` (`sonic-ambience.js`)
  cover rain, wipers, wind and environment.
- **State packet**: `SonicState` (`sonic-state.js`) builds a fixed 111-float
  `Float32Array` each frame for the audio thread without serialization or allocation.
  Slots cover engine/throttle/load/speed/slip/wetness/scrape/curb/position, wreck,
  body wear, ABS/TCS, reverse, camera/listener gains, bridge/tunnel/forest/village
  shading, rock cut L/R, spray, basins, wiper, route sites, traffic voices, driveline,
  tyre contact, aero, damage and wheel rates. `Roadside` (`sonic-sites.js`) adds
  stream/waterfall, lake/coast, pass wind, bridge stays, lift pylons/cabins;
  `sonic-cues.js` (`AcousticCues`) adds discrete events: impacts, scrapes, rail hits,
  tyres, wipers, bridge joints, village bells, birds, lift rollers, rival cars,
  horn/start cues. `sonic-foley.js` provides extra foley sources.
- **Mix graph** (`AudioDirector`): master `mix` -> soft-limiter waveshaper
  (`ceiling`) -> destination; buses `fx` (world), `menu`, `duck`, `score` (music);
  engine goes through peaking `body` filter and high-shelf `glass` filter; a stereo
  `Reflections` network of short delays/feedback/filters driven by tunnel, village,
  forest, bridge, rock cut and rain values in the packet; perspective switches
  between exterior and cockpit (camera 4) with filter gains.
- **Music**: two tracks built as `<audio>` elements routed through
  `createMediaElementSource` into `score` bus; crossfade switching tracks
  (`switchTrack`), next track on `ended`, N cycles track, M toggles all sound.
  Tracks are generated by `art/score.py` ("Afterglow", "Highline") and shipped as
  MP3. `FILMS.md` credits two *separate* film tracks (Nihilore, Scott Buckley, CC BY
  4.0) that are not bundled; in-game tracks are part of the repo.
- **Cues and ducking**: `cue(action, data)` handles UI clicks, impacts, recover,
  shift limit, pilot; critical impacts duck the score bus briefly (`duck.gain`).
- **Lifecycle**: audio context created on first trusted gesture (`unlock`);
  `sleep(hidden)` suspends context and app suspends/hides; `paused(value)` drops world
  FX and cues when a menu is open while keeping score audible; `apply()` maps
  `sfx`, `music`, `muted` prefs; motor activation is synced to state (`syncMotor`).
- Volume defaults: sfx `.8`, music `.38`, master `.804`; buses menu `.691`.

---

## 5. Assets and performance

### 5.1 Asset loading and formats

- `asset.js`: `asset(path)` returns either a normal relative URL or a Blob/data URL
  injected by the portable build (`globalThis.__stradaFiles`). `binary(path)` handles
  hosted packed groups (`#strada-packs` JSON index, byte ranges into gzip bundles)
  or falls back to `fetch`. `SurfaceImages` (`surface-images.js`) loads textures
  via `ImageLoader`; on handhelds it uses `createImageBitmap` resizing for a compact
  set of distant sky/architecture atlases, keeping road markings/signs/car textures
  at full size; it can swap small/large sets when the quality preset changes.
- Models are custom binary formats parsed in JS, not glTF:
  - `.car` (`vehicleData` in `motor.js`): magic `STRT` (`0x31525453`), header with
    wheelbase/radii/overhangs, groups of quantized Int16 positions/normals plus
    UInt32 indices, surface/finish attributes, paint/livery data; `-lite.car` are
    lower-detail traffic/opponent cars. Car parts are wired to `Motor`, wheels,
    aero, flex, wishbone, cockpit.
  - `.bin` landmark/world models: each landmark has its own loader module
    (`loadCascata`, `loadFunivia`, `loadStella`, ...) reading a small JSON survey
    header plus typed arrays (some gzip-compressed inside the file, e.g. funivia).
    `contact.bin` is the 128x128x3 contact mask for puddles/audio; `bosco.bin` and
    `onda.bin` are vegetation/wind tables in `public/surface/`.
- Textures: `public/surface/*.webp|png`; `fetchMaps` (`light.js`) loads weather,
  chip, fields, beads, bark, schist, slate, groves, treeline, luce, tramonto,
  aretes; `surface.js` builds procedural material shaders using them; sky panoramas
  (luce/tramonto/aretes) are sampled by `light.js`/`makeSky`.
- Loading: `Renderer.prepare` starts `Landscape.warm(0)` and fetches maps, car 0,
  habitat, fleet lite cars, terrain tables in parallel with a progress callback;
  `warmup.js` pre-compiles shader programs in small batches (up to 5 per submission,
  `compileAsync`) and uploads textures before gameplay; `plates.js` plays the
  loading image gallery behind the loader until first frame.
- Runtime streaming: `Landscape` streams 80 m chunks (`CHUNK=80`) by distance:
  `road` (road mesh strips), `grove` (vegetation scatter), `soil` (ground tile
  splat/coverage) generated in one worker (`scatter-worker.js`). Chunk window is
  preset-driven (`view.road`, `view.forest`, `view.rear`). Renderer `stream(d)`
  adds/removes chunk groups and `visible(d, back, ahead)` culls by road distance.
  Landmark modules update by distance window (`funivia`, `cascata`, villages,
  bridges, tunnels, etc.) and hide far objects.

### 5.2 Performance management

- **Fidelity presets** (`fidelity.js`): six presets (Auto, Low, Medium, High, X-High,
  Ultra) define world-space budgets: render scale/pixel caps (Auto 2.1 MP, Low
  1.63 MP, Medium 2.35 MP, High 4.02 MP; handheld Auto/Low capped at 1.28/0.96 MP),
  mirror scale, reflection probe size, air/detail scale, shadow atlas (1280..3840),
  vegetation density, view distances ahead/back/forest, crown/limb/stone/verge.
  World-space view does not change with frame time; only pixel density adapts.
- **Adaptive resolution** (`driving-resolution.js`, `main.js::measure`): `resolutionPlan`
  sets initial scale from pixel area, DPR and target frame rate; `nextScale` uses
  frame time and optional `EXT_disjoint_timer_query_webgl2` GPU time (`WorkTimer`),
  with cooldowns and hysteresis; adjusts internal render scale and budgets for
  mirrors/reflections/shadow atlas. `reconstruct.js` upsamples/reconstructs display
  output across frames.
- **Frame pacing** (`pacing.js`): optional 60/30 FPS presentation gate; physics still
  ticks every callback. FPS shown uses presented frames during motion.
- **Render targets and passes** (`renderer.js`, `optics.js`, `light.js`): main scene
  rendered into an offscreen `mainTarget` at adaptive resolution, then `Optics`
  solves exposure/tonemap/post and resolves to the canvas; passes include sun shadow
  atlas (`SunCache`, multi-frame cadence and amortized updates), road mirror
  reflection, body reflection probe (`cubeTarget`, scheduled every few frames via
  `reflectionSchedule`), glass/refraction, puddle projection. Shadow/reflection
  targets are refreshed on distance/heading/quality change, not every frame.
- **LOD and instancing**:
  - Cars: traffic/opponents use lightweight `-lite.car` pool (`trafficPool` /
    `standby`, max nearby 278 m, culling by distance and `nearby`); player car uses
    full `.car`; `coach-lod.js` has a generated triangle-range chase LOD for the
    player car's rear views (prism proof in `tools/coach-lod.mjs`).
  - Scenery: single worker-generated chunks; instanced meshes for repeated items
    (`nature.js` sets, vegetation, leaves, grass, trees, rocks; `InstancedMesh` /
    instanced attributes with per-instance coat/tint); `scatter.js` handles
    deterministic placement; `soil-view.js` ground detail; `lamp-field.js` collects
    lamps into uniform arrays (up to max lamp field) for shader lighting.
  - Landmarks use distance-based visibility/LOD (e.g. funivia batches near/middle/
    far; village/tunnel modules cull by range).
- **Shader/material budget**: about 46 modules create `ShaderMaterial`/
  `RawShaderMaterial` or patch shaders via `onBeforeCompile`; shared uniforms in
  `LightRig` (`light.js`); `surface.js` builds material variants; `warmup.js`
  precompiles programs in batches to avoid first-drive hitches; `tools/budget.mjs`
  is an in-page draw-call/triangle budget probe (grouped by name, run with arguments
  such as `0,.88` and `330,.88`).
- **Mobile**: `handheld()` detection (coarse pointer, min viewport <= 960), pixel
  caps, small texture set, reduced shadow/quality presets, touch controls; photo
  export allows 2073600 (coarse) / 3686400 pixels independent of gameplay caps.
- **Memory**: chunk maps drop chunks outside the window; texture swap frees/discards
  old textures? (`SurfaceImages.refresh` swaps; renderer pools reuse cars/geometries;
  `release` disposes owned geometry); worker transfers buffers instead of cloning.

---

## 6. Dependencies, licences and reuse

### 6.1 Runtime and build dependencies (from `package.json` and `package-lock.json`)

| Package | Version | Licence | Use |
| --- | --- | --- | --- |
| `three` | 0.180.0 | MIT (see `THREE-LICENSE.txt`) | WebGL 2 renderer, scene graph, math, render targets, materials, instancing. |
| `qrcode-generator` | 2.0.4 | MIT (see `QR-LICENSE.txt`) | Private-drive invitation QR codes only. Optional for solo game. |
| `vite` (dev) | 7.3.8 | MIT | Dev server and production build. |
| `esbuild` (dev, via Vite) | 0.28.2 | MIT | Bundling/minifying. |
| `rollup` (dev, via Vite) | 4.70.2 | MIT | Production bundler. |
| `postcss` (dev) | 8.5.35 | MIT | CSS processing. |
| `playwright` / `playwright-core` (dev) | 1.66.0 | Apache-2.0 | Optional browser verification/film capture. |
| `linkedom` (dev) | 0.18.15 | ISC | DOM emulation for Node tests. |

Transitive dev-only packages in the lockfile are MIT, ISC, BSD-2-Clause, BSD-3-Clause
or Apache-2.0 (e.g. `esbuild` platform binaries MIT, `rollup` platform binaries MIT,
`css-select`/`css-what`/`domelementtype`/`domhandler`/`domutils`/`entities`/`dom-serializer`/
`domhandler` BSD-2-Clause, `source-map-js` BSD-3-Clause, `uhyphen` ISC, `postcss`/
`nanoid`/`picomatch`/etc. MIT). None are copyleft. Notices for Three.js and
QR Code Generator are bundled in the portable build (`tools/portable.mjs`).

Vendored/no-npm items: STRADA game code, assets, Blender scenes and generators are
MIT (`LICENSE`, "Copyright (c) 2026 Leonxlnx and Strada contributors"). Film music
(Section "Films" in `FILMS.md`: Nihilore CC BY 4.0, Scott Buckley CC BY 4.0) is
separate from the game and not included in the repo. In-game music (`Afterglow`,
`Highline`) is generated by `art/score.py` and shipped in `public/sound/`; legal
should confirm the MIT scope of those MP3s before a paid release even though the
repo states all original assets are MIT. No fonts are bundled as files (HUD uses
system fonts such as Bahnschrift/Arial with fallbacks in CSS/instruments). No stock
footage; loading plates are the owner's own photos (README says "owner's nine Photo
mode pictures") — check that these plates are covered by the MIT grant if we ship
them in a paid game; they may be safer to replace with our own images.

### 6.2 What can be reused directly

Direct reuse with little or no change (pure ES modules, no DOM/Three dependency for
most simulation):
- `route.js` (24 km road tables, terrain height, bridges/tunnels/towns/forests/
  creeks, `roadPoint`, `blend`, `noise`, `timeStr`) — the core world definition.
- `drive.js`, `chassis.js`, `ride.js`, `casing.js`, `thermals.js`, `contact.js`,
  `incident.js`, `climate.js` — deterministic vehicle physics and collision.
- `traffic.js`, `race.js`, `trial.js`, `sectors.js`, `journey.js`, `classification.js`.
- `sonic-state.js`, `sonic-power.js`, `sonic-road.js`, `sonic-traffic.js`,
  `sonic-weather.js`, `sonic-ambience.js`, `sonic-sites.js`, `sonic-cues.js`,
  `sonic-foley.js`, `engine.js` — audio DSP and packet logic (needs WebAudio/Worklet
  host, but algorithm is portable to browsers; the packet also works as a plain
  state contract).
- `damage-core.js`, `damage-worker.js`, `damage-channel.js`, `damage-components.js`,
  `crash-skin.js` — dent/glass/lamp math; the worker setup is optional.
- `fidelity.js`, `driving-resolution.js`, `pacing.js`, `warmup.js` — quality and
  frame-pacing logic, easy to keep as-is or tune.
- Many tests in `tests/` are pure Node checks and can be kept as regression suite.

### 6.3 What needs adaptation

- **Rendering and shaders**: tightly coupled to Three.js and the STRADA world tables;
  Chat 13 owns rendering/shaders. `renderer.js`, `light.js`, `optics.js`, `surface.js`
  and the landmark modules assume the exact `.bin`/`.car`/surface texture set and
  uniforms. Any change of world, cars or post pipeline needs shader and asset work.
- **Assets and formats**: `.car` and `.bin` are custom parsers. Reuse is fine for
  "faithful STRADA" foundation, but new cars/landmarks require extracting the
  binary format and/or re-exporting from Blender via `art/*.py`. Chat 7 owns
  vehicles/cockpit/assets. `public/plates/` images and music should be checked
  for paid distribution (see 6.1).
- **UI**: DOM + CSS HUD/menu, not a component framework. It is readable and easy to
  restyle, but if Overdrive needs different screens/branding, `hud.js`, `menu.js`,
  `settings.js` and CSS need adaptation. Keyboard/touch/gamepad input works on
  desktop and mobile; gamepad mapping is standard.
- **Private drive**: WebRTC + Cloudflare Worker + D1 + QR invitation is optional and
  carries operational/security/account cost. For a paid single-player release it can
  be dropped; if kept, it needs its own hosting and privacy review (STUN reveals
  addresses; server stores snapshots/credentials).
- **Build hosting**: portable single HTML (`tools/portable.mjs`) is convenient for
  offline distribution, but paid distribution should serve static `dist/` with
  licence notices or use the portable bundle including notices; verify the Vite
  base path and asset URLs for the target host.
- **Node/browser requirements**: WebGL 2, gzip decompression (`DecompressionStream`),
  modern browser; `AudioWorklet` fallback exists; `EXT_disjoint_timer_query_webgl2`
  optional. Low-end phones rely on adaptive resolution and touch settings.

---

## 7. Technical problems, risks and opportunities (Stage 6)

### 7.1 Physics: custom, not a library

- All vehicle physics is custom JavaScript in `src/chassis.js` + `src/contact.js`:
  road-space arc-length state, analytical tyre/axle model, spring/damper suspension,
  powertrain/gearbox, 2D convex hull SAT vehicle collisions, barrier contact, thermal
  and damage models. No physics engine package is in `package.json` or imported
  anywhere. `three` is rendering only.
- Advantages: deterministic (needed for ghost recording and race fairness), cheap
  at 120 Hz with sub-stepping, no WASM download or async init, full control of arcade
  handling, easy Node testing.
- Limits: only 2.5D road-space motion; no 3D rigid-body rollover, no soft-body
  debris, tumbling or ragdolls; vehicle collisions use fixed 2D hulls; barrier and
  scenery collisions are geometric approximations; no general scene physics for
  props. Expanding beyond the road corridor would need new code or a physics engine.

### 7.2 Would Rapier fit?

Rapier (`@dimforge/rapier3d` / `rapier3d-compat`, Apache-2.0, Rust compiled to WASM,
free) is a general-purpose 2D/3D rigid-body physics engine. Assessment:

- **Not a drop-in replacement for the car model.** STRADA's handling comes from its
  own tyre/axle/aero math integrated on the road spline, not from generic rigid
  bodies. Replacing `chassis.js` with Rapier would lose the tuned feel, gear/turbo/
  assist logic, tyre thermal/casing coupling, and would break the ghost/race
  determinism guarantees unless carefully locked to fixed steps and seed-stable
  solver settings. Rapier 3D also works in world XYZ, while the game's state,
  traffic, recovery, HUD and audio all depend on `(d, l)` road coordinates; a full
  switch would require rewriting collisions, barrier contact, recovery search and
  placement.
- **Reasonable for secondary objects only.** If Overdrive later wants loose props,
  debris pieces, breakable scenery or 3D crashes off the road corridor, Rapier 3D
  could handle those as a separate layer while the custom car model stays. Cost:
  WASM payload (~1-2 MB compressed depending on build), async initialisation,
  extra step time and memory, plus a bridge between road coordinates and XYZ.
  `rapier2d` would be smaller but still duplicates the existing 2D `contact.js`
  hull solver with no clear gain.
- **Recommendation:** keep the custom deterministic vehicle model as the core
  (faithful STRADA reproduction and paid-game performance). Revisit Rapier only if
  a future feature needs general 3D rigid bodies (debris/ragdoll/props) and treat
  it as an optional add-on, not a replacement. No Rapier install or test was done
  in this read-only review; the fit judgement is based on code inspection and the
  known scope/licence of Rapier (Apache-2.0).

### 7.3 Technical risks

1. **Monolithic renderer**: `renderer.js` is 670 lines and orchestrates ~50
   sub-systems (`prepare`, `updateCar`, `updateTraffic`, `shadow`, `reflections`,
   `mirror`, `draw`). Tight coupling makes partial reuse hard; changes to one system
   can affect others and the shader warm-up list.
2. **Large custom binary assets and shader set**: 32 MB models + 48 MB textures +
   46 shader-heavy modules. Startup does heavy upload/compilation (`warmup.js`);
   low-end GPUs and mobile memory are the main performance risk. Unknown
   first-load time on target hardware until measured (Chat 6 run + `tools/measure.mjs`/
   `budget.mjs`).
3. **Texture budget on handhelds**: `SurfaceImages` half-resolves a compact texture
   set at load but keeps originals in memory for quality switching; `public/surface`
   has 48 MB of source files (some PNGs). Needs measurement of GPU memory and
   decode time; consider pre-resized WebP/AVIF variants for release.
4. **WebGL2 feature dependence**: WebGL2, `DecompressionStream`, `AudioWorklet`
   (fallback exists), `createImageBitmap`, `EXT_disjoint_timer_query_webgl2`
   (optional). Old browsers/phones may fail or run slower; context loss handling
   exists (`webglcontextlost` -> pause overlay, restore rebuilds targets).
5. **Audio complexity**: engine DSP runs in an AudioWorklet built from stringified
   classes; non-secure contexts fallback to buffer scheduling. Browser autoplay policy
   requires a user gesture. Lots of cues (`AcousticCues`) and `sonic-foley.js` add
   surface area; testing audio in CI is hard (browser checks only).
6. **State/persistence**: `localStorage` is per-origin and can be disabled; no
   schema version field beyond key names (`strada-passo-sera-1`); data loss or
   cross-device sync is not handled. Trial ghost and sectors use separate keys.
   Settings clamps exist but migration on future changes is manual.
7. **Licence/provenance checks for paid release**: game code and original assets
   are MIT; in-game MP3s are generated by `art/score.py` but should be confirmed as
   MIT-covered in writing; loading plates are the owner's photos (README) — verify
   permission or replace; film music is separate (not bundled, CC BY 4.0 credits in
   `FILMS.md`). Three.js and QR notices must ship with the build.
8. **Private-drive service**: Worker + D1 + WebRTC/QR adds deployment, abuse and
   privacy considerations; not needed for solo paid game. Dropping it reduces risk.
9. **Code comments and constants**: many magic numbers are hand-tuned and validated
   by tests (`tests/` 63 files) and tools; changing them without re-running checks
   can break handling, timing or audio. The test suite is mostly pure algorithms,
   not visual/GPU regression; visual changes need browser checks.
10. **Refactor hazard**: `route.js` tables are duplicated in other modules only
    through imports; some landmark `.bin` surveys embed distances (e.g. `funivia`
    origin 17242, lift supports) that must stay in sync with route/geometry.
    Changing the road requires regenerating tables with `tools/crinale.mjs`,
    `tools/riva.mjs`, `tools/relief.mjs` and re-checking props/bridges.

### 7.4 Opportunities

- Keep the pure simulation/audio/damage modules and their tests as the shared core;
  build any new UI/HUD/menu layer on the `State` and event contract without touching
  physics.
- Use the existing `fidelity.js`/`driving-resolution.js` budgets as a ready quality
  ladder; tune presets for target devices rather than inventing a new system.
- The 111-float SonicState packet is a clean contract: it could be recorded/replayed
  or tested headlessly, and could drive new audio backends or visual effects.
- Procedural terrain/vegetation streamer and single-file portable build are strong
  for distribution; if Overdrive adds new roads/regions, reuse `route.js` + worker
  chunking pattern and the `.bin` survey approach.
- The Node test suite (`npm test`) gives fast regression coverage for core logic
  and is a good gate before any refactor.
- The DOM UI is simple to restyle/brand for Overdrive or to port to another
  framework if needed; the settings/menu model is already data-driven (`settings.js`,
  `classification.js`, `livery.js`).
- Budget tools (`tools/budget.mjs`, `measure.mjs`, `check-*.mjs`) can be reused to
  measure draw calls, frame time and browser behaviour on target devices.

### 7.5 Open questions for Aryan / next steps

- Confirm the target browser/device floor (desktop only vs mobile Safari/Chrome)
  and whether the 48 MB texture set / 32 MB models are acceptable download size or
  must be reduced/replaced for Overdrive.
- Confirm whether in-game music (`Afterglow`, `Highline`) and `public/plates/`
  images are licensed for paid distribution or should be replaced.
- Confirm whether "faithful STRADA" means shipping the Passo Sera road, cars,
  HUD/menu look and audio as the baseline, and where Overdrive content replaces it.
- Confirm whether private drive / online features are in scope for the paid game
  (if not, drop `private-link.js`, `duo.js`, `invite-qr.js`, `server/` and
  `qrcode-generator` to reduce surface and licence/ops work).
- Decide acceptance tests for Stage 2+ (route + drive, audio, damage, UI) based on
  this map; Chat 6 owns the running copy, Chat 13 rendering/shaders, Chat 7
  vehicles/cockpit/assets.

---

*Investigation only. No code was changed and no build was run in STRADA. All paths
above are relative to the STRADA repo root unless absolute scratch paths are named.*
