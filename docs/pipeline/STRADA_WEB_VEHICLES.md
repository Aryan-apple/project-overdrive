# STRADA web: vehicles, gameplay and Blender assets (read-only audit)

Date: 2026-12-21. Author: Chat 7 (vehicles / props).
Status: investigation only. No feature code written. Unreal work stopped at Aryan's
direction; `UnrealProject` was not touched.
Source: `github.com/Leonxlnx/Strada`, commit `49c6e86` ("Resume private drives at
the current tab's last parked position", 2026-12-15). Read-only clone for this
audit: `scratch/c_tmp/strada_web_chat7` (289 MB, 470 files).
The repo's own scratch copy `scratch/strada/repo` was not edited.

Licence: MIT, Copyright (c) 2026 Leonxlnx and Strada contributors (`LICENSE`).
It covers the game code, meshes, procedural generators, textures and Blender
scenes. Three.js 0.180.0 (MIT) and qrcode-generator 2.0.4 (MIT) keep their own
notices (`THREE-LICENSE.txt`, `QR-LICENSE.txt`). Everything is free; nothing was
bought. Exceptions are listed in section 6.4.

Stack: plain ES modules + Three.js 0.180.0, Vite 7.3.8, Node 22+ (Node 26.15 here).
172 files in `src/` (32,468 lines), 63 test files in `tests/`, 70 tools in
`tools/`. Tests run with `npm test` (`node --test tests/*.test.js`).

---

## 1. Vehicle simulation

**It is custom code, written for this game. There is no physics library.**
No cannon-es, no ammo, no rapier, no oimo in `package.json` (only `three` and
`qrcode-generator`). Three.js is used for rendering; the vehicle maths is plain
JavaScript in `src/*.js`.

### 1.1 Loop and state (`src/drive.js`)

- Fixed step `TICK = 1/120` s. `Drive.tick(control, dt)` splits larger `dt` into
  1/120 steps. Inside one step the sub-solver repeats 1..8 times when two hulls
  are about to touch (`subdivisions()`, about 20 cm per contact test).
- Car state lives in the road frame, not in world x/z: `d` = distance along the
  24 km route, `l` = lateral offset from the centre line (metres, + right), plus
  `vel` (forward), `sideVel`, `rot` (yaw rate), `yaw` (relative to the road
  tangent), `steer`, `rpm`, `gear`, `pitch/roll/heave`, damage values.
- World pose is derived: `roadPoint(d, l)` in `src/route.js` gives position,
  `heading(d)`, `grade(d)` and `bank(d)` give the road frame (banked curves).
  The route is deterministic (tables + seeded generator), length 24,000 m,
  6 sections of 4,000 m.
- One tick: `stepChassis` -> `updateTraffic` -> vehicle contacts -> barrier
  contact -> `suspension` -> (race score) -> climate/coat. Events (`start`,
  `shift`, `impact`, `split`, `finish`, ...) go out through `event()`.
- Modes: `drive` (free drive), `trial` (time trial, `racing` getter), `race`
  (`competing`), `pair` (private two-player). `carId` 0..2 selects the car.

### 1.2 Chassis and tyres (`src/chassis.js`, `src/ride.js`)

- Units: metres, kg, seconds. Coordinates forward and right; +yaw turns right.
- Per-car constants in `setup[]`: wheelbase, wheel radius, front static weight
  share, centre-of-mass height, yaw inertia per kg, drive split (`drive`: 0.34
  rear-biased for car 0, 0 = rear-drive for cars 1 and 2), nose/tail overhang,
  redline, 7/7/5 gear top speeds, cornering stiffness, aero coefficient, turbo
  lag `delivery`, spring scale, brake bias, steering lock, boost.
- **Tyre model**: one contact per wheel. Slip angle from wheel-forward speed
  (`frontSlip`, `rearSlip`). Lateral force `Fy = tanh(flex * slip) * slide`,
  limited by a **friction circle** `sqrt(grip^2 - Fx^2)` so a saturated tyre
  cannot borrow cornering force (`tire()`). Grip capacity = surface coefficient
  x load x wheel grip. Wetness, road paint, standing water (`film`), aquaplaning
  (`skim`), shoulder edges and studs lower the grip (`sampleRide` in
  `ride.js`). Each axle (`axle()`) shares torque between the two wheels; at
  saturation it moves share to the loaded wheel. ABS (`modulation`), TCS,
  engine braking and handbrake (`lock`) modify the forces.
- **Weight transfer**: `transfer` from `s.ax` and aero drag moment, plus
  lateral transfer in `ride.js` (`left` load split). Downforce adds load
  (`cfg.aero * speed^2`); the wing adds downforce and drag at a lever arm
  (`stepAero` in `thermals.js`: rear-wing pressure sets `ride.wingDownN` and `wingDragN`; `aero.js` poses the moving wing meshes).
- **Running gear** (`ride.js`): per-wheel travel, road relief noise, bridge
  joints (`bays.js` seam pulse), tyre casing pressure/leak/fold (`casing.js`),
  damaged tyres (`tyreDamage[]`, gradual leak or blow-out), rack kick from
  wheel-arch hits, impact spring response (`impactRide`), vibration and curb.
- **Powertrain** (`powertrain`, `setRatio`): automatic or paddle gearbox,
  rpm from wheel speed and gear, turbo lag `driveLoad`, torque curve
  (`(.735+.465*sin(...))*boost`), power from `lineup[].power` (hp) converted to
  W/kg, drag `power/vmax^3 * v^2 * .89`, rolling resistance, scrub from rail
  contact/grinding, bent-panel drag, engine damage, reverse hold (brake held at
  a stop). Shifts cut torque for 0.09-0.24 s.
- **Aero, brakes, suspension**: `stepAero` and `stepBrakes` in `thermals.js`
  (rotor temperature, brake fade, wing). Suspension pose in `suspension()`:
  exact underdamped spring response for pitch/roll/heave; camera shake,
  `camYaw`, `camRoll`.
- **Steering assist**: the player's steering input is blended with an aim
  assist (`rFeed - straighten*headingError`) whose strength depends on mode
  and assist level (Tour = .889, Sport = .436 in free drive; much smaller in a
  timed trial); yaw stability control and a spin limiter (`arrest`) cap the
  yaw rate. Below 7 m/s the model blends to a kinematic bicycle (`tan(steer)`).
- **Handling feel**: the three cars differ in `lineup` (`motor.js`): Corsa 6S
  518 hp / 1510 kg / grip 1.08 / 305 km/h; Falco R 702 hp / 1430 kg / 1.16 /
  335 km/h; Strale 82 362 hp / 1150 kg / 0.98 / 278 km/h. Mass (`lineup[].weight`) sets
  power-to-weight in the powertrain and brake demands, and appears in the
  contact solver; yaw inertia (`setup[].inertia` x mass) scales yaw response.

### 1.3 Contact and damage (`src/contact.js`, `src/damage*.js`)

- **Hull solver**: each car has an 8-point chamfered 2D footprint (`hulls`, body
  width minus mirrors). Car-to-car contact uses SAT on the two convex polygons
  (`faceContact`), contact patch from the overlapping support edges, then a
  coupled normal + Coulomb friction impulse with lever arms and yaw inertia
  (`solve`), restitution e = 0.168 (car) / 0.21 (rail), mu = 0.367 / 0.265.
  Equal and opposite impulses on both bodies; momentum conserving.
- **Barrier**: `barrierContact` compares the footprint against the lane width
  from `roadWidth(d, side, rails)` (guardrail, pavement on bridges, tunnel
  walls, rails offset). Arcs on bends tighten the outside.
- **Damage**: `mechanicalDamage` (tyre damage near a struck arch, engine
  damage by zone), `impactRide` (sprung mass kick), `notifyContact` in
  `drive.js` (wear, steering pull `alignment`, 1/3/8 s trial penalties, wreck at
  deltaV >= 15 m/s). Visual damage: `damage.js`, `damage-core.js` (panel
  deformation), `damage-glass.js`, `damage-lenses.js`, `damage-trim.js`,
  `dent-lamps.js`, `crash-*.js` (body geometry, wear, road marks). `patina.js`
  (`stepCoat`) adds dirt/rain coating; `climate.js` sets wetness per distance.

### 1.4 Adding Rapier: what it would take

Rapier (dimforge, JS/WASM; free, open source, Apache-2.0 — confirm the licence
at integration time) is a general rigid-body engine. STRADA's car is not a
rigid body with wheel joints; it is a 2D road-frame model with analytic tyre
forces, a scripted steering assist and a 2D polygon impulse solver. So:

- **Drop-in replacement: no.** Rapier would not improve the handling; the feel
  comes from the tyre/assist code, not from the contact solver.
- **Rapier as a side layer (small job, medium risk):** keep `stepChassis` and
  the road frame, and mirror the car (and traffic) as Rapier kinematic bodies
  only for world collisions. Problem: all STRADA state is in `(d, l)`, so every
  contact has to be converted back to `d, l, yaw`, which is what
  `contact.js` already does in 2D. Little gain.
- **Rapier as the core (large job, big risk):** move the car to world x/z with
  a rigid chassis, wheel raycasts and forces from the existing `tire()` maths,
  redo the barrier as colliders along the road mesh, redo damage events, the
  ghost, the race AI (`stepChassis` is shared by all AI), the road-frame camera
  and the tests (`tests/dynamics.test.js`, `race.test.js`, `contact-drive.mjs`).
  Expect weeks, and the handling must be re-tuned to match the current feel.
- **When Rapier would help:** free-roam 3D driving off the road, non-car
  objects, or multi-body crashes. For a road-corridor racer like STRADA/Project
  Overdrive, the existing solver is enough and is cheaper (two bodies per test).
- **Recommendation:** do not add Rapier for the road game. Keep the custom
  model and port it as it is (section 7).

---

## 2. Vehicle models and cockpits

### 2.1 Format

- Models are packed binary buffers in `public/models/`, loaded by `binary()` in
  `src/asset.js` (plain fetch on a website; the hosted build slices/gunzips a
  bundle made by `tools/site-packs.mjs`; the offline build embeds them as Blob
  URLs). Loader for cars: `vehicleData()` in `src/motor.js`.
- `.car` file: magic `STR1` (0x31525453); 6 header floats (mirror offset, rear
  wheel radius, front wheel radius, rear axle z, front axle z, tail z, metres);
  one body group and one wheel group. Each group: vertex + index counts, then
  per vertex Int16 position /12000 m, Int16 normals, 2-byte **finish tag**
  (material palette index + occlusion), Uint32 indices.
- No textures, no glTF, no material files. The car shader in `src/motor.js`
  colours every vertex from its finish tag (21 palette entries: paint, glass,
  trims, chrome, rubber, lenses, lamps, plate, carbon, rim, ...). Paint, livery,
  clear coat, rain beads, dirt and lamp glow are shader parameters
  (`liveryShader`, `rolling.js`, `glazing.js`).
- Everything else is a `.bin` with its own 4-byte magic and its own parser in
  `src/*.js` (9 files are gzip).

### 2.2 Vehicle meshes (parsed from the files)

| File | Source car | Role | Body tris | Wheel tris (x4) | Total tris | Bytes |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| `0.car` | Verona Corsa 6S | player, full detail | 114,140 | 10,072 | 124,212 | 3,005,596 |
| `1.car` | Verona Falco R | player, full detail | 122,582 | 10,140 | 132,722 | 3,291,092 |
| `2.car` | Verona Strale 82 | player, full detail | 121,576 | 9,880 | 131,456 | 2,977,324 |
| `0-lite.car` | Corsa 6S | lite (second player copy / pooled) | 7,310 | 346 | 7,656 | 189,356 |
| `1-lite.car` | Falco R | lite | 7,961 | 358 | 8,319 | 203,664 |
| `2-lite.car` | Strale 82 | lite | 8,906 | 346 | 9,252 | 225,916 |
| `3-lite.car` | Livia Turismo | traffic | 11,992 | 710 | 12,702 | 362,276 |
| `4-lite.car` | Rocca Q4 | traffic | 12,352 | 724 | 13,076 | 382,508 |
| `5-lite.car` | Borgo Furgone | traffic | 11,844 | 726 | 12,570 | 351,748 |

- Source: `art/coachwork.py` from `art/Verona.blend` (player cars) and
  `art/viaggio.py` from `art/Viaggio.blend` (traffic). One wheel mesh is
  instanced 4 times per car.
- Body counts include the brake calipers (split out at runtime by
  `src/calipers.js`). Wheel meshes are `0.68-0.73 m` diameter.
- Runtime deformation (dents) uses the full body mesh; the chase/wide cameras
  switch to a compact index buffer (`src/coach-lod.js`).

### 2.3 Cockpit interiors (`cockpit.bin`) and lamp glass (`lampglass.bin`)

`cockpit.bin` (gzip; magic `CKP3`; 6.1 MB unpacked). Three cars, each with
steering column data and 4 meshes: cabin (dash, console, door cards, seats,
instrument legends), steering wheel, glass, driver gloves. Source
`art/cockpit.py` + `cockpit-hands/trim/lower/studio/layout.py` from
`art/Cockpits.blend`; `tools/cockpit-layout.mjs` exports the instrument layout
first. Live dial needles are drawn by `src/cockpit-dials.js`.

| Car | Cabin | Wheel | Glass | Gloves | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Corsa 6S | 73,424 | 18,002 | 876 | 15,756 | 108,058 |
| Falco R | 74,236 | 18,506 | 876 | 15,756 | 109,374 |
| Strale 82 | 76,050 | 16,609 | 876 | 15,500 | 109,035 |

`lampglass.bin` (magic `VLG1`, 235 KB): clear lamp covers per car — Corsa 6S
5,200 tris (front 3,168 / rear 2,032), Falco R 6,144 (4,112 / 2,032), Strale 82
5,024 (2,000 / 3,024). Source `art/lampglass.py`, `art/Lampglass.blend`.
(These live web meshes differ from the Unreal FBX pass: no cockpit extras in
the body, no LODs needed.)

### 2.4 Other model files (all parsed, end offsets checked)

| File | Tris | Contents | Source |
| --- | ---: | --- | --- |
| `villages.bin` | 61,594 | 21 buildings near (47,835 tris) + 21 far LODs + 16 town props near/far | `art/villages.py` |
| `bridges.bin` | 368,446 | 11 viaducts, 39 blocks | `art/bridges.py` |
| `tunnels.bin` | 342,536 | 10 tunnels, 40 blocks | `art/tunnels.py` |
| `lago.bin` | 219,056 | 54 far-shore tiles, islands, boats | `art/lago.py` |
| `promontorio.bin` | 66,734 | San Lupo promontory tile | `art/promontorio.py` |
| `stella.bin` | 39,713 | Punta Stella belvedere, lighthouse | `art/stella.py` |
| `pass.bin` | 24,116 | 5 trees + 6 growth card sets | `art/wayside.py` |
| `forte.bin` | 20,980 | island fortress, 3 LODs | `art/forte.py` |
| `cascata.bin` | 20,250 | waterfall + water curtain | `art/cascata.py` |
| `funivia.bin` | 18,618 | gondola line | `art/funivia.py` |
| `cronometro.bin` | 12,918 | 2 timing gantries | `art/cronometro.py` |
| `osservatorio.bin` | 12,265 | observatory + belvedere | `art/osservatorio.py` |
| `porto.bin` | 11,475 | Porto di San Luca | `art/porto.py` |
| `falesia.bin` | 10,978 | 6 cliff outcrops | `art/falesia.py` |
| `ivy.bin` | 10,569 | ivy/stonecrop on 4 boulders | `art/ivy.py` |
| `ali.bin` | 1,660 | gull + eagle birds | `art/ali.py` |
| `sottobosco.bin` | 1,012 | 3 roadside plants | `art/sottobosco.py` |
| `pietra.bin` | 902 | 4 rock bed pieces | `art/pietra.py` |
| `argine.bin` | 446 | 3 bank pieces | `art/argine.py` |
| `rami.bin` | 352 | 2 boughs | `art/rami.py` |
| `riva.bin`, `crinale.bin`, `contact.bin`, `pace.bin` | - | data tables (scatter, ridge, tyre contact mask, pace ghost) | `tools/riva.mjs`, `crinale.mjs`, `art/contacts.py`, `tools/pace.mjs` |

Textures in `public/surface/` (22 files, 48 MB): all generated by repo scripts
(`art/surfaces.py`, `slate.py`, `canopy.py`, `botany.py`, `atmosphere.py`,
`range.py`, `treeline.py`, `bosco.py`, `onda.py`, `bridges.py`, `tunnels.py`,
`villages.py`, `stella.py`, `forte.py`, `tools/relief.mjs`). No photographs.
`bark.png` has no generator named in the repo (same generated data family).

### 2.5 Licence

All meshes, cockpits, textures and model files are original STRADA assets, MIT
(see section 6.4 for the three exceptions). Source brand and car names are
baked into the meshes and atlases and must be renamed (as the Unreal pass did:
FulmineGT, GrifoneR, Vortice82, Paese, PietraQ4, MercatoVan).

---

## 3. AI opponents and traffic

### 3.1 Traffic (`src/traffic.js`, civilian AI)

- **Kinematic scripted drivers**, not the full chassis model. They live in the
  same road frame (`d`, `l`, `speed`, `yaw`, `sideVel`) and collide through the
  same `vehicleContact` / `barrierContact` solver as the player.
- Stream: `ahead = 984 m`, `behind = 660 m`; two directions (`sign = +1` forward
  in the right lane, `-1` oncoming in the left lane). Cars are created from a
  seeded RNG (`random(4631 + start/40)`), spacing 334-569 m north / 460-773 m
  south, speed 15.7-23.2 m/s, one of the 3 traffic models (with a variant per
  direction). Inactive cars are removed and new ones added ahead; a trailing car
  joins behind the player on the move.
- **Planner** (`plan()`, 10 times per second): target speed = desired speed +
  small sine variation, limited by bend curvature (`sqrt(6.78 / radius)`), town
  limit 16.9 m/s vs 26.7 m/s open road; lane wobble ±0.10 m around ±2.03 m.
  If a car ahead in the same lane is within 82 m, follow it (`follow()` keeps a
  safe gap `7.6 + 0.72*v`); if an oncoming car is close, move to lane 2.79 m.
  They yield to the player: if the player is behind in the same lane, move to
  2.72 m and match speed; if the player is faster from behind, keep the lane
  clear. When the player uses cruise (autopilot) and passes, the lead car takes
  the outside and eases off.
- **Motion** (`moveCar`, every sub-step): acceleration toward target speed
  (±3.94 / -9.6 m/s² with engine damage), yaw rate from curvature plus lane
  error; steering, roll, pitch derived. A hit sets `delay` (brake, spin) and
  a deltaV >= 15 m/s wrecks the car. Wrecked or waiting cars keep momentum in
  world space while they rotate. Overtaking a forward car 1.88 m off its line
  counts as a pass (`s.passes`).
- **Cruise (autopilot)** (`cruisePlan`, `cruiseControls`): the player can hand
  control to the same kind of planner (free drive only): lane 1.886, lane change
  to -1.881 to pass, looks 143 m ahead for bends, plans a full pass (out, pass,
  back) only when the oncoming lane is clear for the whole manoeuvre
  (`passCandidate`).
- Private drive: traffic is off; the other player is `s.pair.peer` and is
  stepped through `pair.step(s, dt)` with the host deciding contacts
  (`src/duo.js`, `src/private-link.js`).

### 3.2 Race opponents (`src/race.js`)

- 5 named AI drivers plus the player (player starts 6th). Grid:
  `d = (2 - (i >> 1)) * 17.5 m`, alternate sides ±1.67 m. First across
  `d = 24,000` wins. Two difficulty levels: Club and Pro.
- **They run the SAME `stepChassis` physics** (same tyres, gearbox, brakes,
  aero, suspension, damage) and stay fully simulated off camera (visible within
  462 m). No rubber-banding: pace depends only on driver, road, surface and car.
- Each driver: reaction delay, launch power, grip (7.15-7.48), braking
  (5.11-5.47 m/s²), top speed (46.5-50.1 m/s), style phase. Pro: reaction x0.52
  (Club x0.71), power +0.217, top speed +12.6 m/s, pace grip +2.18, brake +2.12.
- **Pace**: speed limit from curvature look-ahead 246 m (step 6 m) with braking
  distance `2 * decel * (i - margin)`, `margin = 9.7 + 0.247*u`.
- **Overtake planner** every 0.078 s: commit 2.42 s ahead, lane choice ±1.87 m
  when alongside, checks the target lane is free (`openSide`), racing line from
  curvature (`apex = curve(d+9)*144 - curve(d+69)*78`, clamped ±2.87 m), follow
  gap model, creep from rest when the lane clears. A wrecked AI repairs in
  place after 5 s, then drives on. A finished AI coasts 68 m past the line.
- Results: `src/classification.js` (`raceTable`, `raceResult`: Victory, 2nd..6th).
  Tests: Pro rivals finish 24 km on their own clocks (winner 570-675 s).
- The time trial has one ghost ("rival"): the personal best ghost or the
  reference pace car (`public/models/pace.bin`), drawn by `src/rival.js` as a
  translucent silver clone that fades in at 3-192 m; no collision (`src/trial.js`).

---

## 4. Camera systems

All cameras are custom code on one `THREE.PerspectiveCamera` (near 0.222 m,
far 6600 m) in `src/renderer.js`. No Three.js OrbitControls (`src/orbit.js` has
its own orbit camera and drag/pinch gestures).

### 4.1 Driving views

Key **C** cycles `Chase -> Wide -> Hood -> Bumper -> Cockpit` (`prefs.camera`
0..4). Gamepad Y and a HUD button do the same.

| View | Behind z | Height y | Tilt (rad) | FOV |
| --- | ---: | ---: | ---: | ---: |
| Chase | 5.39 m | 2.067 m | .147 | 49.4 |
| Wide | 7.80 m | 3.340 m | .204 | 54.0 |
| Hood | -0.68 m (front) | 1.137 m | .039 | 64.0 |
| Bumper | -2.34 m (front) | 0.760 m | .038 | 65.0 |
| Cockpit | 0.18 m | 1.105 m | .054 | 64.0 |

- The camera is placed in the **road frame** at the car position (not on the
  body mesh): `heading(d)`, `grade(d)`, `bank(d)` plus smoothed `camYaw`,
  `camRoll`, `pitch` and `shake`. Chase/Wide add 0.28 m distance and 6 deg FOV
  at top speed; look-ahead yaw weight .196 (chase/wide) or .04 (hood/bumper/
  cockpit); roll `camRoll + bank*.48`; pitch `atan(grade) - tilt + pitch*.32`.
  No spring and no wall raycast; the road corridor keeps the camera inside the
  rails and tunnels. Near plane 0.077 in cockpit.
- **Look controls** (Q left, E right, B behind; right stick): `src/glance.js`.
  Target yaw 1.235 rad (~70.8 deg), rear `±pi - .51*look`; smoothing 14.84 s^-1
  return / 11.77 s^-1 leave. Keeps the base offset, adds speed lift, clamps to
  the road width, lifts over the barrier; FOV 31..89 deg. In Cockpit the head
  turns instead (yaw -glance*0.789).
- **Crash cutaway** (free drive only): a critical hit starts a 4.8 s slow-motion
  orbit around the damaged corner (`src/incident.js`), radius 5.56 -> 7.15 m,
  FOV 49.7 -> 46.8.
- Reflections: planar wet-road mirror pass, 256 px cube probe at the car
  (+1.224 m), and a 3:1 rear-view texture (336-672 px wide) rendered from
  car-local (0, 1.117, 2.067) looking back for the wing mirrors and rear glass.

### 4.2 Cockpit view (`src/cockpit.js`, `cockpit-weather.js`)

- Eye car-local (-0.345, 1.105, 0.18) m (left-hand drive) in the sprung body
  frame; small g-force/heave/shake offsets; `near = 0.077`, FOV 64, pitch
  offset .054 rad.
- Steering wheel turns with steer (clamped ±4.43 rad); gloves follow. The 3D
  dash dials are canvas textures drawn in the cockpit shader (`instrument-type.js`
  vector legends + `cockpit-dials.js` live dials); the HUD overlay is hidden in
  this view. Three different clusters: Corsa 6S classic analogue, Falco R
  digital race, Strale 82 mechanical.
- Weather: wipers (0.535 + 0.642*rain Hz), rain drops, wet streaks, impact
  cracks (1920x768 canvas), folding wing mirrors.

### 4.3 Photo mode (`src/photo-views.js`, `src/lens.js`)

- Key **P**. Freezes the simulation. 7 views: Chase, Three-quarter, Nose
  (orbit presets: `{azimuth, pitch, height, radius, fov}` = 0/.286/.81/5.7/38;
  -.687/.209/.61/6.14/31; 2.566/.175/.618/6.293/29) and Driver, Passenger,
  Steering wheel, Centre console (seat cameras, FOV 57.4 / 61 / 36.8-36-34 /
  43.5).
- Controls: drag orbits, wheel or +/- zoom (FOV 18..72), arrows pitch,
  **F** aperture (Deep / f2.8 / f1.4), **G** focus target (Car/Landscape or
  Wheel/Landscape/Dials/Selector). The lens does thin-lens multi-sample depth
  of field (up to 24-27 sub-exposures) through off-axis projection.
- Save: PNG download, `Strada - <section> - <time>.png`, about 2560x1440 on
  desktop or 1920x1080 on touch. No upload. `public/plates/1..9.webp` are the
  author's own nine Photo-mode captures shown in the loading gallery
  (`src/plates.js`), not player saves.
- Menu, garage, workshop, pause and finish pages use a parked orbit camera
  (`src/orbit.js`; the garage orbit is azimuth .759, pitch .205, radius 7.78 m,
  height .66 m, FOV 37).

### 4.4 Other cameras

- `src/lookouts.js`: 10 scenic fast-travel start points (d = 2226, 2984, 4068,
  8180, 8708, 14068, 17168, 18160, 20813, 23910 m) — not cameras.
- Film/trailer tools (`tools/film-*.mjs`, `tools/scene.mjs`, `tools/view.mjs`):
  scripted film rigs (13 named shots) driven through `window.show(...)`.
- No camera for AI or traffic. Extra passes: planar road mirror, cube probe,
  cockpit rear view, shadow ortho camera.

---

## 5. Garage, customisation, racing and user interface

### 5.1 Modes

| Mode | Code | Rules |
| --- | --- | --- |
| Free drive | `drive.js` | Traffic on, cruise allowed, R recovers to a safe spot. |
| Time trial | `trial.js`, `sectors.js` | 24 km point-to-point, 6 sectors of 4 km. Clock starts on throttle. No traffic, no cruise. Penalties: +1 s rail/rub, +8 s critical wreck, +3 s recover. `valid=false` after cruise use. |
| Road race | `race.js` | Player + 5 AI, player 6th on the grid, first across the line wins. Club / Pro. No time penalties. |
| Private drive | `duo.js`, `private-link.js` | Two players, WebRTC (Cloudflare STUN) or relay; traffic and crash slow-mo off; shared weather, sky and road; regroup and pause. |

### 5.2 Racing systems

- **Sectors and timing**: 6 sectors x 4,000 m — Lago di Sera, Bosco Verde,
  San Luca, Val di Rocca, Passo delle Aquile, Costa d'Oro; finish at Punta
  Stella. Split events at 4, 8, 12, 16, 20 km (`sectorTimes`, `sectorPeaks`).
  Ideal time = sum of best sector times.
- **Records** (browser `localStorage`): `strada-passo-sera-1` (prefs, PB, paints,
  designs, settings, car), `...-ghost-1` (PB ghost, base64 binary: 16-byte
  header + 16-byte samples, 1/12 s step, 32,768 sample cap, halves in place,
  FNV hash), `...-sectors-1` (best of 6 sectors), `...-road-bookmark` (free
  drive resume point), `...-plates` (gallery index).
- **Ghost and pace car** (`trial.js`, `rival.js`): PB ghost or `pace.bin`
  reference; live delta to the ghost and a PB/Pace label.
- **Timing boards** (`src/cronometro.js`): timing gantries at each 4 km sector
  and the finish tower with live clock (seven-segment digits), lamps red ->
  amber -> green as the car passes.
- **Wreck**: deltaV >= 15 m/s wrecks the car; in free drive it auto-recovers
  after a countdown; in a trial it adds 8 s plus the recovery penalty.
- **Catch-up / rubber-banding**: none on rivals.

### 5.3 Garage and customisation

- 3 cars (`lineup`, `motor.js`), with per-car stats shown in the garage.
- **8 paints** (`colours`): Titanium `#626a76`, Vermilion `#ab1e0a`, Giallo
  `#f2a218`, Alpine `#0e5148`, Porcelain `#d6d3cc`, Midnight `#15191f`,
  Riviera `#184e8a`, Barolo `#6f1223`. Saved per car `prefs.paints[carId]`.
- **Design order** per car (`designs[carId] = [livery, finish, rims]`,
  `src/livery.js`): livery Plain / Twin stripe / Targa / Tricolore (shader
  drawn, Targa adds roundels with race numbers 24/68/82); finish Gloss / Satin
  / Pearl; rims Factory / Silver / Bronze / Graphite. "Restore original"
  resets to the car's factory tint and [0,0,0].
- **Settings** (5 tabs, `src/settings.js`, `src/fidelity.js`): Video (6 quality
  presets Auto..Ultra, adaptive resolution in motion only, frame limit
  60/30/Display, motion blur, FPS, fullscreen); Driving (assist Tour/Sport,
  gearbox Automatic/Paddles, traffic, rival Auto/Pace/Off, crash camera,
  vibration); View (camera, gloves, sky Journey/Afternoon/Sunset, weather,
  instruments Full/Minimal, mph/kmh); Audio; Touch (slider/buttons, reach,
  pedal side, control size, contrast). Settings a mode forbids are greyed with
  a reason.
- Scenic starts (`src/lookouts.js`) for travel.

### 5.4 User interface

- **DOM + SVG**, not canvas UI. `index.html`: canvas `#world`, `<main id="hud">`,
  overlay for menus, loading gallery. Styles: `src/style.css`, `controls.css`,
  `road-menu.css`; inline SVG icons (`icons.js`). Only the minimap, route
  elevation profile and dash dials use 2D canvas.
- **HUD** (`src/hud.js`): objective block (section, progress bar, next
  waypoint; race position or partner status), timing aside (discipline, chrono
  `mm:ss.mmm`, ghost/race gap, penalty `+N s`), quick buttons (camera, rear
  view, sound, pause, FPS), 448x448 minimap (`navigation.js`), tachometer SVG
  (`instruments.js`), gear, speed numerals, ABS/TCS/assist lamps, damage
  signal with an axle diagram (press R to repair), wreck countdown, touch
  controls (`touch.js`).
- **Screens** (`src/menu.js`, keyboard, pointer and gamepad): pause, garage,
  workshop, route map (elevation profile), lookouts, race (grid, difficulty),
  standings, trial, finish (race table / stat cards), splits, settings,
  controls, private lobby, photo mode.
- **Feedback**: gamepad rumble (`feedback.js`) from impacts, slip, shoulder,
  ABS and shifts. Audio in `audio.js`, `engine.js`, `sonic-*.js` (not this
  audit; Chat 10 owns audio).

---

## 6. Stage 5 asset audit

### 6.1 Method

Blender 5.3.1 (`blender`),
factory startup, opened headless with `load_ui=False, use_scripts=False`. Opened
from the read-only clone; nothing saved. Raw per-file JSON:
`scratch/c_tmp/audit/`. Detailed notes:
`scratch/c_tmp/notes_blender.md` (blends and scripts),
`notes_models.md` (models and textures).

**Result: 26 `.blend` files (not 27). All 26 open cleanly in Blender 5.3.1** with
no errors or warnings. All were saved by Blender 5.2.45 (the README says
"Blender 5.2 was used to generate them"). No linked libraries, no external
images. 20 blends have no images; 6 blends (Forte, Passo, Stella, Tunnels,
Viaducts, Villages) each hold ONE packed image, which is the project's own
generated WebP atlas from `public/surface/`. Total 2,210,905 triangles, about
2,500 objects.

### 6.2 `art/*.blend` (26 files)

| File | KB | Tris | Contents | Opens 5.3.1 |
| --- | ---: | ---: | --- | --- |
| Ali.blend | 121 | 1,660 | Two glider birds: Aquila (eagle) and Gabbiano (gull). | yes |
| Argine.blend | 104 | 446 | Bank habitat kit: rushes/hummocks, fallen timber, mica scree. | yes |
| Cascata.blend | 395 | 20,250 | Cascata dei Faggi waterfall: scarps, talus, water curtain, pools (182 meshes). | yes |
| Cockpits.blend | 4,376 | 370,739 | Three cockpits: per car Cabin, Wheel, Glass, Gloves, Instruments (+ editable Officina curves/text); 6 cameras; embedded scripts. | yes |
| Cronometro.blend | 262 | 12,918 | Timing gantries (Intertempi, Punta Stella): truss, braces, wiring, lamps. No materials (vertex-colour lamps). | yes |
| Falesia.blend | 384 | 10,978 | 6 schist outcrops with shape-key cages. | yes |
| Forte.blend | 1,881 | 20,980 | Rocca dell'Airone island fortress, 6 collections, 24 meshes; packed forte.webp. | yes |
| Funivia.blend | 572 | 51,222 | Passo delle Aquile gondola line: supports, rope, cabins, distances (84 meshes). | yes |
| Ivy.blend | 638 | 12,269 | Ivy, stonecrop, tussocks on 4 boulders, split by sector. | yes |
| Lago.blend | 2,158 | 219,056 | 34 km far shoreline, islands, boats, hamlets (172 meshes). | yes |
| Lampglass.blend | 204 | 16,368 | Clear lamp covers for 3 cars (Corsa 6S 5,200, Falco R 6,144, Strale 82 5,024 tris). | yes |
| Osservatorio.blend | 247 | 12,265 | Observatory: belvedere, dome, telescope, motors. | yes |
| Passo.blend | 4,660 | 24,116 | Tree kit: 5 trees + 6 growth card sets; packed botany.webp. | yes |
| Pietra.blend | 102 | 902 | Wind-cut bank strata and fragments. | yes |
| Porto.blend | 213 | 11,475 | Porto di San Luca: boathouse, fleet, quay, moorings. | yes |
| Promontorio.blend | 1,426 | 66,734 | Promontorio di San Lupo: cliffs, borgo, castle, villas, woods. | yes |
| Rami.blend | 106 | 352 | Two under-canopy boughs (maple bough, fir branchlet). | yes |
| Segnali.blend | 146 | 3,058 | Six road-sign families (chevron, warning, speed, distance, tunnel, direction): faces, rolled rims, clamps; 116 meshes. | yes |
| Sottobosco.blend | 372 | 8,644 | Three roadside plants: fern, bramble (2 pieces), willowherb; vertex colours. | yes |
| Stella.blend | 2,682 | 39,713 | Belvedere di Punta Stella, gardens, lighthouse, survey; packed stella.webp. | yes |
| Stradali.blend | 135 | 2,012 | Steel road furniture: delineator, reflector clamp, cable terminal, IPE stanchion, larch ferrule, drain grate, etc. (66 meshes). | yes |
| Tunnels.blend | 9,369 | 352,436 | Ten tunnels: vaults, linings, trays, conduits, portals, lights (155 meshes); packed tunnels.webp. | yes |
| Verona.blend | 4,249 | 465,898 | Three player cars (2,527 objects / 2,497 meshes, 21 materials); embedded rig guide. | yes |
| Viaducts.blend | 13,089 | 379,990 | Eleven viaducts: decks, sidewalks, piers, arches, parapets (79 meshes); packed bridges.webp. | yes |
| Viaggio.blend | 482 | 44,828 | Three traffic cars (132 objects / 102 meshes); embedded guide. | yes |
| Villages.blend | 5,023 | 61,596 | Village kit: 21 building types, 16 street-furniture props, far models, atlas gallery; packed villages.webp. | yes |

Triangle figures are the total in the file (all objects), not only the exported
runtime mesh.

### 6.3 `art/*.py` generators (42 files) — can they rebuild the assets?

Blender-only (run headless with `blender -b --factory-startup --python art/X.py`):
`ali.py`, `argine.py`, `cascata.py`, `cronometro.py`, `funivia.py`, `ivy.py`,
`lampglass.py`, `rami.py`, `segni.py`, `sottobosco.py`, `stradali.py`, and
`canopy.py`-style image passes are separate. Blender + Python packages
(NumPy, SciPy, Pillow, Numba) or Node: `atmosphere.py` (+ModernGL),
`bosco.py`, `botany.py`, `bridges.py` (+Node `route.js` for the `--surface`
pass), `coachwork.py` (bundled NumPy; modes body/low/preview/quick; writes
`Verona.blend` + `0,1,2.car` and `-lite.car`), `cockpit.py` (bundled NumPy;
needs `node tools/cockpit-layout.mjs` first; helpers `cockpit-hands.py`,
`cockpit-layout.py`, `cockpit-lower.py`, `cockpit-studio.py`, `cockpit-trim.py`),
`falesia.py`, `forte.py` (+Pillow `--surface`), `lago.py`, `osservatorio.py`,
`pietra.py`, `porto.py`, `promontorio.py`, `range.py`, `score.py` (SciPy +
FFmpeg; writes the two MP3s), `slate.py`, `stella.py` (+`--atlas`), `surfaces.py`,
`treeline.py`, `tunnels.py` (+Node), `viaggio.py` (bundled NumPy; writes
`3,4,5-lite.car`), `villages.py` (+`--atlas`), `wayside.py`, `contacts.py`
(NumPy, Pillow; no Blender), `onda.py` (NumPy, no Blender).

No generator was run in this audit (task is read-only). The README says the
vehicle and cockpit scripts regenerate the scenes and runtime exports (with
Blender, `cockpit-layout.mjs` first). Expect to try them in a working copy
first: they were written for Blender 5.2; the 26 .blend files open in 5.3.1,
the scripts' rebuild path is not yet proven in 5.3.1.

### 6.4 Licence and credit lines

| Asset | Licence | Credit line to write down |
| --- | --- | --- |
| All game code, meshes, cockpits, props, worlds, textures, generators, .blend scenes | MIT, (c) 2026 Leonxlnx and Strada contributors | "Vehicle models, cockpits, props and world assets from Strada by Leonxlnx and Strada contributors (github.com/Leonxlnx/Strada, commit 49c6e86), MIT licence." |
| Two in-game music cues `Afterglow.mp3`, `Highline.mp3` | original, generated by `art/score.py`; repo MIT | same MIT line |
| Three.js 0.180.0 | MIT | "Three.js, MIT licence" (keep `THREE-LICENSE.txt`) |
| qrcode-generator 2.0.4 | MIT, (c) 2009 Kazuhiko Arase | keep `QR-LICENSE.txt` |
| `public/plates/1..9.webp` (9 loading-gallery pictures) | **not licensed in the repo**; README calls them the owner's Photo-mode captures | Ask Aryan, or replace before a paid release. Do not ship them without a decision. |
| STRADA / Passo Sera / Verona / car and place names, `brand/*.svg` wordmark | repo MIT, but they are the source game's brand | Rename before release (FulmineGT, GrifoneR, Vortice82, Paese, PietraQ4, MercatoVan are already agreed). |
| Film tracks "A Dangerous Gravity" (Nihilore), "Race The Sun" (Scott Buckley) | CC BY 4.0, **not in the repo**, films only | If used in any promo film: "Music: 'A Dangerous Gravity' by Nihilore, CC BY 4.0" / "'Race The Sun' by Scott Buckley, CC BY 4.0". Not needed for the game itself. |

Keep `LICENSE` (MIT text) with the shipped game.

### 6.5 Vehicle props and parts (in the blends)

- **Hero cars** (`Verona.blend`): Corsa 6S body 92,884 tris, Falco R 112,272,
  Strale 82 122,624. Per car 9-10 named body sub-assemblies: coachwork, canopy
  and glazing, doors / mirrors / sills, nose / splitter, headlights, tail
  lights and script, plate and camera, deck and aero, diffuser and exhaust
  (Falco adds "V10 and braces"). Four corner knuckle/wheel sets per car, shared
  wheel mesh, about 10.4k tris per corner. Embedded text "Verona - Scene guide"
  explains the rig (steer on knuckle Z, spin about X).
- **Traffic cars** (`Viaggio.blend`): Livia Turismo 11,992 body tris, Rocca Q4
  12,352, Borgo Furgone 11,844; 4 wheel sets each (710/724/726 tris per wheel).
- **Cockpits** (`Cockpits.blend`): per car Cabin (~73-76k tris), Wheel
  (~17-19k), Glass (876), Gloves (~15.5k), Instruments (editable curve/text);
  6 cameras.
- **Lamp glass** (`Lampglass.blend`): 3 covers (see 2.3).
- **Road furniture props**: `Segnali.blend` (6 sign families, faces, posts,
  clamps: 116 meshes), `Stradali.blend` (delineator, reflector clamp, cable
  terminal, IPE stanchion, larch ferrule, drain grate, 66 meshes),
  `Cronometro.blend` (2 timing gantries: 4,146 and 8,772 tris).
- **Town furniture**: 16 props in `Villages.blend` / `villages.bin` (street
  lamp, lantern post, utility pole, bench, planter, cypress, drain frame, leaf
  litter, market stall, cafe set, menu board, bicycle, hortus planter, kiosk,
  basin, mooring bollard).
- **Nature props**: `Passo.blend` (Fir, Oak, Maple, Birch, Cypress trees +
  schist boulders), `Sottobosco.blend` (fern, bramble, willowherb),
  `Argine.blend` (rushes, fallen timber, mica scree), `Rami.blend` (boughs),
  `Pietra.blend`, `Falesia.blend`, `Ivy.blend`; `Ali.blend` birds.

---

## 7. What can be reused directly and what needs adaptation

### 7.1 Reuse directly (same code, same licence, keep the MIT notice)

- The whole vehicle simulation: `drive.js`, `chassis.js`, `ride.js`,
  `casing.js`, `thermals.js`, `contact.js`, `motor.js`, `calipers.js`,
  `wishbone.js`, `aero.js`, `flex.js`, `rim.js`, `rolling.js`, `glazing.js`,
  `patina.js`, `climate.js`, `route.js`. It is deterministic, tested
  (`tests/dynamics.test.js`, `gearbox`, `tyre-contacts`, `ride`, `aero`,
  `calipers`, `wishbone`, `flex`, `rolling`, `contact-drive.mjs`) and needs no
  extra library.
- The traffic and race AI (`traffic.js`, `race.js`, `classification.js`), time
  trial and ghost (`trial.js`, `pacing.js`, `sectors.js`, `rival.js`), the
  camera system (`renderer.js` camera code, `glance.js`, `photo-views.js`,
  `lens.js`, `orbit.js`, `incident.js`, `riva.js`).
- The 3 hero cars (full 124-133k tris and lite 7-9k), 3 traffic cars, 3
  cockpits and 3 lamp covers in `.car`/`bin` format, with the shader palette in
  `motor.js`. No LOD work needed (lite sets already exist).
- The 26 `.blend` scenes and the generators as the edit path for new cars.
- The DOM HUD, menus, garage and workshop flow and their styles. `public/surface`
  textures. The test suite as a regression net.

### 7.2 Needs adaptation

1. **Names and brand**: every car name, the marque "Verona", "STRADA",
   "Passo Sera", place names and the wordmark are in meshes, plates, the sign
   atlas and the UI. Agreed new car names: FulmineGT, GrifoneR, Vortice82,
   Paese, PietraQ4, MercatoVan. The Unreal Blender pipeline already removed the
   embossed source lettering on hero cars (own "F U L M I N E" badge) and on
   traffic bodies; port those edits to `coachwork.py` / `viaggio.py` or to the
   web export. Check the sign atlas and plates (source names) too.
2. **Track**: `route.js` is the 24 km Passo Sera road (deterministic tables +
   generator). Project Overdrive needs its own route (or a new `route.js` with
   new sections, places, bridges and tunnels). The tyre/surface system reads
   `route.js` tables (`grade`, `bank`, `curve`, `bridges`, `tunnels`, `towns`)
   and the road mask `contact.bin`; a new route needs these regenerated
   (`tools/crinale.mjs`, `riva.mjs`, `relief.mjs`, `art/contacts.py`).
3. **World look**: Chat 13 owns rendering/shaders; the car shader lives in
   `motor.js` (`finishColor`, `liveryShader`, reflections, beads). Project
   Overdrive's look and weather must be agreed with Chat 13 before the vehicle
   material is ported as is. The reflection probe and planar mirror are in
   `renderer.js`.
4. **Audio**: `audio.js`, `engine.js`, `sonic-*.js` and the two music MP3s
   belong to Chat 10; the engine synth is driven by `drive.js` state.
5. **Camera count**: 5 driving views (chase, wide, hood, bumper, cockpit) plus
   7 photo views. If Project Overdrive wants the current target-picture view
   (rear, low, close), that is a small offset change to the Chase table.
6. **Input / UI**: keys and touch layout are STRADA's; the HUD and menu text
   and the "Strada" strings need new copy. Fonts are Bahnschrift/Arial.
7. **Save keys** `strada-passo-sera-*` in localStorage: rename.
8. **Loading pictures** `public/plates/1..9.webp`: replace or get Aryan's
   decision (section 6.4).
9. **Rapier**: not needed (section 1.4). If Project Overdrive later wants
   free-roam off-road physics, that is a separate project.
10. **Blender generators under 5.3.1**: the `.blend` files open clean; the
    `.py` rebuild path (written for 5.2) must be tested in a working copy
    before it becomes the edit pipeline.

### 7.3 What this means for the Unreal work (context only)

The Unreal project is frozen. The earlier Unreal v3 pass (own wet gloss paint,
own "F U L M I N E" badge, cockpit car body, track lane fit: 3.94 m lane, every
car fits with 0.81-0.91 m each side) is in `docs/pipeline/STRADA_CARS.md` 10.6.
Left in flight when Unreal stopped: the editor PID 3516 is open on
`StradaCars`; the 3 traffic bodies re-imported (source lettering removed,
verify 108/108) but the paint tweak, map rebuild and v4 shots from that job
were not finished. Nothing in `UnrealProject` was changed after that.

---

## 8. Open items and what I need from Aryan

1. **Loading pictures** `public/plates/1..9.webp`: keep (they are MIT like the
   rest per the README's licence sentence?), replace, or drop? They are the only
   assets without a clear licence statement. My recommendation: replace them
   with our own captures.
2. **Sign atlas, plates and in-world text** have source place names
   ("Passo Sera", "Lago di Sera", "Punta Stella", ...). Decide the new place
   names before a paid release.
3. **Music**: the two in-game cues are original STRADA (MIT, `art/score.py`);
   the trailer tracks (CC BY 4.0) are not in the repo. Confirm whether the game
   keeps the two cues until Chat 10 makes new audio.
4. **Blender edit path**: decide whether new/renamed vehicles are made by
   editing the `.blend` files or by running the generators under Blender 5.3.1
   (I can test the rebuild in a working copy when asked).
5. **Route for Project Overdrive**: keep the 24 km STRADA road (fastest path
   to the original graphics quality) or build a new route with the same
   `route.js` interface? This decides how much of `route.js`, the terrain and
   `contact.bin` is reused.
6. **Unreal editor PID 3516** is still open with the frozen project. Close it
   when convenient; no asset there is needed for the web build.

Not done (out of scope): no code was run or changed; `npm test` was not run
(Node dependencies are not installed in the clone); no generator was run under
Blender 5.3.1.

---

## 9. Addendum: pipeline proof (2026-12-21)

Aryan's decisions recorded here: the nine `public/plates/` pictures are replaced
with our own captures (do not ship the owner's); car names are settled and place
names stay for the bonus Passo Sera map (new names for London, Paris and Italy
come with their map packs; do not bake names into meshes until the packs exist);
keep the 24 km STRADA road for the faithful match and build the new London route
through the same `route.js` interface (no road change until Stage 2 passes);
run the generators under Blender 5.3.1 in a working copy and keep the `.blend`
files as the reference. No game code was changed in this proof.

### 9.1 Pure-Blender generators under Blender 5.3.1

Working copy: `scratch/c_tmp/strada_rebuild` (a copy of
the read-only clone at commit 49c6e86 without `.git`, 149 MB). The repo clone and
`game` were not used for this run.
Command per script: `blender --background --factory-startup --threads 1
--python-exit-code 1 --python art/<name>.py`. Runner:
`tools/strada/web_rebuild_blender_generators.sh`. Logs:
`scratch/c_tmp/rebuild_logs/`.
Comparator: `tools/strada/web_rebuild_compare_blends.py` (reopens each shipped
and rebuilt `.blend` in 5.3.1 and compares object, mesh, triangle, material,
collection and image counts). Before/after SHA-1 of all 470 files:
`rebuild_before.sha1` / `rebuild_after.sha1` in `%TEMP%`.

**Count:** there are **11 standalone pure-Blender generators** (the earlier
figure of 12 counted the cockpit helper files, which are modules loaded by
`cockpit.py`, as one generator). All 11 rebuild in 3-8 s each (total 52 s).

| Script | Exit | Output 1: `.blend` shipped -> rebuilt bytes | Output 2 (packed data / generated JS) | Result |
| --- | ---: | --- | --- | --- |
| `ali.py` | 0 | `Ali.blend` 124,229 -> 123,555 | `public/models/ali.bin` byte-identical | OK |
| `argine.py` | 0 | `Argine.blend` 107,201 -> 106,735 | `public/models/argine.bin` byte-identical | OK |
| `cascata.py` | 0 | `Cascata.blend` 405,218 -> 404,087 | `public/models/cascata.bin` 703,680 B, byte-identical | OK |
| `cronometro.py` | 0 | `Cronometro.blend` 268,716 -> 267,626 | `public/models/cronometro.bin` 116,023 B, byte-identical | OK |
| `funivia.py` | 0 | `Funivia.blend` 586,285 -> 583,559 | `public/models/funivia.bin` 196,351 B, byte-identical | OK |
| `ivy.py` | 0 | `Ivy.blend` 653,983 -> 654,592 | `public/models/ivy.bin` 185,363 B, byte-identical | OK |
| `lampglass.py` | 0 | `Lampglass.blend` 209,237 -> 209,487 | `public/models/lampglass.bin` 235,592 B, byte-identical | OK |
| `rami.py` | 0 | `Rami.blend` 108,577 -> 108,053 | `public/models/rami.bin` byte-identical | OK |
| `segni.py` | 0 | `Segnali.blend` 149,620 -> 148,637 | `src/sign-kits.js` byte-identical | OK |
| `sottobosco.py` | 0 | `Sottobosco.blend` 381,886 -> 383,290 | `public/models/sottobosco.bin` 33,048 B, byte-identical | OK |
| `stradali.py` | 0 | `Stradali.blend` 138,791 -> 137,217 | `src/road-hardware.js` content identical (see note) | OK |

- **No errors.** All 11 exit 0 with `--python-exit-code 1`; the logs show only
  Blender deprecation warnings (`Material.use_nodes`).
- **Packed outputs match the shipped assets exactly.** Every regenerated
  `.bin` and `sign-kits.js` is byte-identical to the shipped file (SHA-1
  unchanged). The triangle counts printed by the generators also match the
  audit: ali 1,660; argine 446; cascata 20,250; cronometro 12,918; funivia
  51,222; ivy 12,269; lampglass 16,368; rami 352; segni 3,058; sottobosco 8,644;
  stradali 2,012.
- **The `.blend` files match in content.** All 11 rebuilt `.blend` files have
  the same objects, meshes, triangles, materials, collections and images as the
  shipped files (`rebuild_compare.json`). The bytes differ slightly (sizes
  above, -0.4 % to +0.1 %) because Blender 5.3.1 writes the file format
  differently from 5.2.45; this is not a content change.
- **Note for the game folder:** `segni.py` and `stradali.py` write generated JS
  into `src/` (`sign-kits.js`, `road-hardware.js`). On Windows, `stradali.py`
  writes `road-hardware.js` with 4 CRLF line endings instead of LF (content
  identical, +4 bytes). Run these two only in a working copy, or expect a small
  line-ending diff in the live tree.
- Not tested in 5.3.1: the scripts that need extra Python packages or Node
  (the other 31 generators, including the vehicles `coachwork.py`,
  `viaggio.py`, `cockpit.py`). They are the next candidates when the vehicle
  assets must be edited.

### 9.2 `npm test` in the web game

Folder: `game` (git commit `dc6f007`, branch state
clean before and after; no file changed). Node v26.15.0, npm install exit 0
(npm reported that the `esbuild` postinstall script was not run under its
`allowScripts` policy; the tests do not need it). `npm test` =
`node --test --test-concurrency=1 tests/*.test.js`.

| Item | Result |
| --- | ---: |
| Test files | 63 |
| Tests | 400 |
| Pass | 400 |
| Fail | 0 |
| Cancelled / skipped / todo | 0 / 0 / 0 |
| Exit code | 0 |
| Duration | 140.6 s |

No failing test names. Log: `rebuild_logs/npm_test.log` (scratch). Nothing was
changed in `game`; `git status` is clean.

### 9.3 Unreal

The Unreal editor was closed and is not opened again. No UE4Editor process is
running. `UnrealProject` is frozen and untouched.

