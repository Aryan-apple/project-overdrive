# STRADA to Unreal Engine 4.27.2 - full port plan

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Date: 2026-12-19. Owner of this plan and main porting chat: Chat 10 (code and Unreal build).
Source: `scratch/strada/repo` (github.com/Leonxlnx/Strada, commit 49c6e86, MIT).
Playable reference: strada-passo-sera.lexn8.chatgpt.site.

Read with [STRADA_FEASIBILITY_AUDIT.md](STRADA_FEASIBILITY_AUDIT.md).

## 1. Goal and boundaries

Goal: rebuild the whole STRADA game inside Unreal Engine 4.27.2 as the foundation for
Project Overdrive. The alpine Italian setting (Passo Sera) stays for now. London comes later.

Aryan's decisions on the open questions:

- Keep STRADA's custom fixed-step vehicle handling in C++. Do not use the Unreal
  Wheeled Vehicle or Chaos Vehicles.
- Port the custom engine audio DSP (synthesis) to C++ / UE audio.
- Drop the browser/WebRTC private drive mode and its Cloudflare relay.
- Rename cars, brands and game title in Overdrive. Keep the MIT credit line:
  "Leonxlnx and Strada contributors".

Rules:

- Never edit `scratch/strada`. The clone is the read-only reference.
- `Content/Maps/London` and every London asset are left alone.
- All new Unreal files live in `UnrealProject/Source/PROJECT_OVERDRIVE/Strada/`
  (code) and `Content/Maps/Strada/` (map).
- Licence: code and original assets are MIT. Keep `LICENSE` and credit in the repo.

## 2. Who ports what

| Owner | Owns |
| --- | --- |
| Chat 10 (this chat) | All C++ game code, simulation, damage logic, cameras, AI, race/trial rules, HUD/menu logic (UMG), audio DSP, input, settings, Unreal project/module build, Strada map. |
| Chat 13 | Graphics and shaders: surfacing, sky, light, weather visuals, post-process, cockpit/glass shading, particles and material graphs. |
| Chat 6 | Buildings, terrain, route geometry, tunnels, viaducts, vegetation, scenery. |
| Chat 7 | Cars, cockpits, wheels, props, signs, road furniture models and their materials. |

## 3. Game features as STRADA plays today

STRADA is one 24 km alpine route (Passo Sera) with six sections (Lago di Sera, Bosco
Verde, San Luca, Val di Rocca, Passo delle Aquile, Costa d'Oro). It has a free drive,
a timed sector trial and a race against rivals, with traffic, weather, full damage,
cockpit view, customisation, photo mode and synthesised audio.

### 3.1 Drive and simulation

| Feature | Today in STRADA (files) | Port owner chat | Slice |
| --- | --- | --- | --- |
| Fixed-step loop | 120 Hz physics tick (`TICK=1/120`), accumulator clamped 0.1 s, contact substepping up to 8 (`main.js`, `drive.js`) | Chat 10 | Turn 1 |
| Chassis model | Full custom vehicle handling: damped controls, friction circles per wheel, load transfer, grip from wetness/paint/shoulder/skim, steering assist, stability control (`chassis.js`) | Chat 10 | Turn 1 |
| Powertrain and gearbox | 3 cars: power curve, boost lag, 5/7-speed auto and manual paddles, reverse hold, shift cuts, rev flare (`chassis.js`) | Chat 10 | Turn 1 |
| Tyres and suspension | Four-patch ride model, wet film, aquaplaning skim, bridge joints, kerbs, paint, potholes, vibration, springs (`ride.js`, `road-detail.js`, `bays.js`, `casing.js`) | Chat 10 | Turn 1 |
| Aero and brakes | Active rear wing (Corsa), downforce/drag, brake disc heating, radiation, fade, glow (`thermals.js`) | Chat 10 | Turn 1 |
| Body surface state | Paint water film, dust, runoff (`patina.js`) | Chat 10 | Turn 1 (logic), Chat 13 (look) |
| Collision physics | Chamfered hulls, impulse solver with friction, rail/kerb contact, vehicle contact (`contact.js`) | Chat 10 | Turn 2 |
| Damage | Panel dent solver, abrasion map, glass cracks, lamps, trim, tyre cuts/blowouts, debris, sparks, smoke (`damage*.js`, `crash-*.js`, `dent-*.js`) | Chat 10 (logic/data), Chat 13 (shaders, VFX), Chat 7 (detachable parts) | Turn 1 (core), Turn 2 (rest) |
| Climate and weather logic | 4 weather modes by route distance, wetness, rain, fog values (`climate.js`, `weather.js`) | Chat 10 (state), Chat 13 (visuals) | Turn 2 |
| Route queries | Spline tables for heading, grade, altitude, curve, bank, tunnel shade (`route.js`) | Chat 10 (query code), Chat 6 (world geometry) | Turn 1 |

### 3.2 Race, AI, traffic, timing

| Feature | Today in STRADA | Port owner chat | Slice |
| --- | --- | --- | --- |
| Free drive | Drive the route, traffic on, cruise autopilot (`drive.js`, `traffic.js`) | Chat 10 | Turn 2 |
| Time trial | 4 km sector splits, +1/+3/+8 s penalties, invalid lap, binary ghost replay, pace-car rival (`trial.js`, `sectors.js`, `journey.js`) | Chat 10 | Turn 2 |
| Grid race | 5 cars, Club/Pro difficulty, 5 named rivals with profiles, race scoring, positions (`race.js`, `rival.js`, `classification.js`, `pacing.js`) | Chat 10 | Turn 2-3 |
| Traffic | 3 vehicle types, lane logic, cruise autopilot, avoidance, reaction to player (`traffic.js`) | Chat 10 | Turn 2 (AI), Chat 7 (models) |
| Rival AI | Curvature lookahead pace, lane choice, overtaking, self-repair (`race.js`, `rival.js`) | Chat 10 | Turn 3 |

### 3.3 Cars, cockpits, customisation, props

| Feature | Today in STRADA | Port owner chat |
| --- | --- | --- |
| Three hero cars | Corsa 6S, Falco R, Strale 82 (154k-163k tris each, no UVs) | Chat 7 (models, LODs, collision, UE materials) |
| Three traffic vehicles | Livia Turismo, Rocca Q4, Borgo Furgone | Chat 7 |
| Three cockpits | Cabin, wheel, gloves, instruments, glass (123k tris each) | Chat 7 (geometry), Chat 10 (wheel rotation, gauge logic) |
| Lamp glass set | Head/tail covers | Chat 7 |
| Garage and customisation | 8 paints, 3 finishes, 4 rims, 4 liveries, numbers 24/68/82, saved per car (`livery.js`, `rim.js`, `machining.js`) | Chat 10 (logic/save), Chat 7 + Chat 13 (materials, masks) |
| Road signs and furniture | Segnali and Stradali kits, sign sites and layouts (`sign-*.js`) | Chat 6 (placement), Chat 7 (models) |
| Signs/barriers/rails | Rail geometry, repair works, roadworks (`rails.js`, `roadworks.js`) | Chat 6 |

### 3.4 Graphics, route world, weather visuals

| Feature | Today in STRADA | Port owner chat |
| --- | --- | --- |
| Road surface shader | Asphalt grain, wear, wet film, puddles, ripples, lines, decals (`surface.js`) | Chat 13 |
| Procedural sky/light | Sky LUT, mountain ring, 3 sun styles, fog, shadows, probe, planar road mirror (`light.js`, `sun-cache.js`) | Chat 13 |
| Post and optics | Temporal reprojection, upscaling, lens/DOF, motion blur, crash slow-mo (`optics.js`, `lens.js`) | Chat 13 |
| Weather visuals | Rain streaks, windscreen droplets, wipers, wet surfaces (`weather.js`, `cockpit-weather.js`, `weather` shader) | Chat 13 |
| Cockpit visuals | Glass, droplets, gauge shader, hands shader, grain (`cockpit.js`, `glazing.js`, `cockpit-hands.js`) | Chat 13 |
| Vegetation and nature | Trees, rocks, ivy, undergrowth, wind shaders, LODs (`vegetation.js`, `nature.js`, `bosco.js`, `ivy.js`, ...) | Chat 6 + Chat 13 (wind shaders) |
| Buildings and towns | 21 buildings, furniture, atlas (`Villages.blend`, `villages.js`) | Chat 6 |
| Route, terrain, tunnels, viaducts | 24 km spline, terrain, road strips, 10 tunnels, 11 viaducts, lake, far coast (`route.js`, `road.js`, `Tunnels/Viaducts/Lago/Promontorio`) | Chat 6 |
| Landmarks | Lighthouse, fortress, observatory, waterfall, cable car, harbour, timing gantry, birds (`Stella`, `Forte`, `Osservatorio`, `Cascata`, `Funivia`, `Porto`, `Cronometro`, `Ali`) | Chat 6 + Chat 7 |

### 3.5 Audio, input, UI, camera, settings

| Feature | Today in STRADA | Port owner chat |
| --- | --- | --- |
| Engine audio | AudioWorklet synth for 3 engine models, exhaust, runner, turbo (`engine.js`, `sonic-*.js`) | Chat 10 (C++ DSP port) |
| Other audio | Tyres, road, rain, wind, traffic, birds, impacts, cabin filter, reverb, ducking (`sonic-*.js`, `audio.js`) | Chat 10 |
| Music | Two original tracks, Afterglow and Highline | Chat 10 (playback) + assets repo |
| Gamepad vibration | Feedback pulses (`feedback.js`) | Chat 10 |
| Input | Keyboard, gamepad, touch steering/pedals, options (`input.js`, `touch.js`) | Chat 10 (gamepad/keyboard) |
| HUD | Speed, gear, RPM, warnings, timer, minimap/compass, charts, tyre/repair alerts (`hud.js`, `navigation.js`, `chart.js`, `instruments.js`) | Chat 10 (UMG logic), Chat 13 (art style) |
| Cockpit dials | Live needles, LCD readouts, vector legends (`cockpit-dials.js`, `instrument-type.js`) | Chat 10 (logic), Chat 7 (gauge art) |
| Menus | Pause, garage, photo, settings, route, results (`menu.js`, `style.css`) | Chat 10 (UMG), Chat 13 (style) |
| Cameras | 5 driving views, look left/right/behind, crash cutaway, glance (`renderer.js`, `glance.js`) | Chat 10 |
| Photo mode | Orbit, aperture, photo views, lens (`orbit.js`, `photo-views.js`, `lens.js`) | Chat 10 |
| Settings and saves | All options, localStorage save, settings caps, presets (`main.js`, `settings.js`, `fidelity.js`, `driving-resolution.js`) | Chat 10 |
| Private drive (2-player) | WebRTC + Cloudflare relay + QR invites (`duo.js`, `private-link.js`, `road-pair.js`, `server/`) | Dropped (Aryan) |

## 4. Port order and milestones

1. Turn 1 (this chat): C++ project module, Strada map, fixed-step core, chassis, tyres,
   suspension, aero/brakes, surface state, damage core (wear map, contact frame, dent
   solver, mechanical damage). Unit checks against the JS reference.
2. Turn 2: collision solver and rail contact, traffic, weather state, race/trial logic,
   save system, cameras, input, UMG HUD skeleton.
3. Turn 3: rival AI, full damage extras, cockpit dials, menus, garage logic.
4. Turn 4: C++ audio DSP port, music playback, settings.
5. Parallel with the above: Chat 13 materials/post, Chat 6 route/world, Chat 7 cars/props.

## Map note

- `Content/Maps/Strada/Strada_Alpine.umap` is only the code test map for the C++ port.
- The real game map will be `Content/Maps/Strada/StradaTrack.umap` (Chat 6's 24 km track,
  282 buildings) when Chat 6 finishes. Do not make a second competing track map.

## 5. Renames and credit

Overdrive names replace Strada names. Do not use the STRADA wordmark, logos or
"Passo Sera" as a brand; the route name can stay as a fictional place unless changed
later. Credit line in the project credits: "Leonxlnx and Strada contributors (MIT)".
