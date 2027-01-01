# STRADA → Unreal C++ port report

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Date: 2026-12-19, updated 2026-12-20. Main porting chat. Source read-only clone:
`scratch/strada/repo` (MIT, github.com/Leonxlnx/Strada, commit 49c6e86). Credit line:
"Leonxlnx and Strada contributors".

## What exists now

### Unreal project (`UnrealProject`)
- `PROJECT_OVERDRIVE.uproject`: added `PROJECT_OVERDRIVE` Runtime module.
- `Source/PROJECT_OVERDRIVE.Target.cs`, `Source/PROJECT_OVERDRIVEEditor.Target.cs` (4.27 TargetRules V2).
- `Source/PROJECT_OVERDRIVE/PROJECT_OVERDRIVE.Build.cs` (Core, CoreUObject, Engine, InputCore),
  `PROJECT_OVERDRIVE.h/.cpp` (module implementation).
- Map: `Content/Maps/Strada/Strada_Alpine.umap` (empty alpine game map), code test map only.
  Existing `StradaTrack.umap` and `Test_StradaLook.umap` belong to other chats and are not edited.
- `Content/Maps/London/London.umap` and all London assets untouched.

### Ported C++ core (engine-independent, plain C++17) in `Source/PROJECT_OVERDRIVE/Strada/`
| File | Lines | Content (JS source) |
|---|---|---|
| `StradaCore.h` | 280 | constants (TICK 1/120, gravity, course length, stage, rail/pavement), helpers, all structs and declarations |
| `StradaRoute.cpp` | 185 | route tables and queries: heading, grade, altitude, curve, bank, tunnelShade, roadWidth, roadPoint, noise2, seeded RNG (route.js) |
| `StradaSim.cpp` | 844 | 3 car setups and lineups; full fixed-step chassis: inputs, aero, wing, weight transfer, tyres (friction circle, ABS/TCS, shoulder/stud/drain, paint, water film, skim), powertrain, brakes and fade (thermals.js), suspension springs, ride sampling (ride.js), casing (leak, fatigue, tread heat, burst, run-flat, fold), patina/coat (patina.js), mechanical damage from impacts (contact.js) |
| `StradaDamage.cpp` | 436 | wear mask generation (512×512 RGBA, exact JS seed), contactFrame, yieldToStop, DentSolver (crush, plate fit, normal update, upload ranges) (damage-core.js) |
| `StradaRace.cpp` | 1,136 | rails (railKind, strike, bend paint), collision solver (hull face contact, impulses, torque, ride impact), player/opponent/traffic contact, rail contact, mechanical damage, traffic stream/plan/follow/cruise and traffic contact, race reset/step/score (standings, gaps, repairs, penalty), contact cadence (`hitHist`) (contact.js, rails.js, traffic.js, race.js) |
| `StradaMeta.h/.cpp` | 376 | timing labels, incident wreck/repair timers, glance camera, photo views, orbit/seat camera, settings prefs/sanitize/lock reasons/groups, audio mix/ceiling/motor soft knee (route.js, casing.js, incident.js, glance.js, photo-views.js, orbit.js, settings.js, audio.js) |
| `StradaTiming.h/.cpp` | ~560 | drive.js tick (start gate, sector splits, finish, wreck timer), recover, cruise toggle, paddle, subdivisions; trial.js Recorder (16-byte ghost samples) and GhostLine (validation, gates, split, sample); sectors.js SectorBook (outcome, finish, ideal, notice); journey.js Journey (free-drive bookmark) |
| `StradaInput.h/.cpp` | ~200 | input.js key command/direction maps, menu keys, gamepad button table and pad→key mapping, dead zone; touch.js steeringAt; feedback.js vibration pulse accumulation, sampling and flush |
| `StradaSave.h/.cpp` | ~330 | main.js settings() load with caps and type checks, JSON save/load (same key order), livery.js designFor, normalizedPaint, gridDesign, raceNumbers |

Total: ~4,400 lines.

### Bugs found and fixed during the race port
- Race drift after tick 719: JS `casing.js` skips rail abrasion (`rub`) while `s.contact.traffic`
  is set; the C++ port missed it. Fixed in `StradaSim.cpp` (`stepCasing`).

### What is not ported yet
- HUD/menus (UMG) and cockpit dials — after this turn.
- Engine audio DSP synth (`audio.js`, `sonic-*.js`) and music playback — after this turn.
- Puddle/standing-water sampler (`s.sampleWater`); wheel `puddle` is 0.
- `DentSolver::takeUploadRanges` approximates JS dirty-range merging.
- Renderer and assets (other chats per `docs/pipeline/STRADA_PORT_PLAN.md`).

## Checks
Reference values: goldens generated from the JS game by temp patched copies in `.tmp_strada_ref`
(`scratch/strada` is never edited). Goldens: `tools/strada_port/golden*.json` → `Strada*Golden.h`.
`tools/strada_port/standalone_tests.cpp` runs all checks.

Latest standalone run with MSVC 14.29 (VS2019 Community, x64):
```
CHECKS 2578 FAILS 0
```
- First slice (route, chassis scenarios, damage, wear, dent, contact frame): 207 checks.
- Traffic/race/contact + meta slices: 1612 total at that point.
- Timing slice (+389): time trial start gate/sector split/finish state and event order, recover
  (trial penalty 3 s, drive no penalty), cruise toggle, paddle request, ghost recorder FNV hash
  (644292799, n=153, 2464 bytes), ghost splits and samples, SectorBook outcome/finish/ideal/
  notice (best sectors), Journey bookmark steps and option/clear.
- Input slice: dead zone, steeringAt (55 cases), command/direction/menu/pad tables (96 pad
  mappings), vibration feedback 40-step log, pulses and stop/no-driver cases.
- Save slice: 7 settings load cases compared as exact JSON (defaults, full, out-of-range
  caps, wrong types, partial, reduced motion, staging), gridDesign, designFor, normalizedPaint.

Build/run script: `.tmp_ue/run_tests.bat` (MSVC via vcvars64.bat).

## Unreal build status
- Standalone core compiles cleanly with MSVC x64; 2578/2578 checks pass.
- Unreal editor target: full engine rebuild in `UnrealEngine` (4.27.2) is needed because the
  engine binaries are out of date for this toolchain (VS2019 14.29.30159). Machine: i7-9750H
  (6 cores / 12 threads), 32 GB RAM, E: ~107 GB free.
  - First run with `-MaxParallelActions=6`: progress slowed and then hit `C3859: Failed to create
    virtual memory for PCH` / `C1076` / `C1060` because another chat's UE4Editor process took
    ~19-21 GB RAM and the paging file was too small. Stopped at 110/1801.
  - Resumed with `-MaxParallelActions=6` (`.tmp_ue/build_engine_resume.bat`, log
    `.tmp_ue/engine_resume.log`) once that editor exited: UBT kept completed actions and planned
    1702 remaining. That pass compiled through the engine modules, but 215 link actions failed
    (`LNK1104`) because another chat's editor held the engine DLLs, and one compile hit `C3859`.
  - Second resume (log `engine_resume2.log`): 228 remaining actions, all but 4 completed. The
    project module linked (`Binaries/Win64/UE4Editor-PROJECT_OVERDRIVE.dll`, all 9 Strada `.obj`).
  - Third resume failed at the `dte80a.tlh` step (VisualStudioDTE PCH, `OtherCompilationError`);
    compiling `dte80a.cpp` once by hand regenerated `dte80a.tlh`.
  - Fourth resume (log `engine_resume4.log`): 5 actions, `EXIT=0` — **engine rebuild complete**,
    `PROJECT_OVERDRIVEEditor.target` up to date.
- Editor check: launched `UE4Editor.exe UnrealProject/PROJECT_OVERDRIVE.uproject
  -ExecutePythonScript=.tmp_ue/verify_editor.py -nosplash`. Result: `module_handle=True`
  (`UE4Editor-PROJECT_OVERDRIVE.dll` loaded in the editor process), `load_level=True`,
  `world=Strada_Alpine` (empty test map, 0 actors), `DONE_OK`. The script then quit the editor.
  London map/assets and `StradaTrack.umap` untouched.
- Editor note: `Content/Maps/Strada/Strada_Alpine.umap` is the code test map. The real game
  map will be `StradaTrack.umap` when Chat 6 finishes (see `STRADA_PORT_PLAN.md`). London was not
  touched.

## Slice: UMG HUD/menus, engine audio DSP, puddle sampler, exact DentSolver ranges

- Puddle sampler: `StradaWater.h/.cpp` + generated `StradaContactData.h` (128x128 mask from
  `contact.bin`); `waterSurface(l,d)` matches sonic-state.js `readSurface`. Wired into
  `sampleRide` (`State.water`, optional) so `Wheel.puddle` uses the sampler when wet.
  Golden: 81 points in `StradaWaterGolden.h` (1e-9).
- DentSolver dirty ranges: `takeUploadRanges` now follows damage-core.js exactly (>16384
  vertices, one-page gap merge, full fallback at 8 ints or > half the mesh, clears dirty pages).
  Golden: merge / single / four / five / empty / dense grid, all pass.
- Engine audio DSP (flat C++17, no engine deps): `StradaAudio.h/.cpp` ports powerBank/PowerUnit
  (sonic-power.js), RoadNoise (sonic-road.js), trafficBank/Opponents (sonic-traffic.js),
  rainBank/RainSynth (sonic-weather.js), Ambience (sonic-ambience.js), engineBank and MotorSynth
  (engine.js), plus a basic `buildAudioPacket(State)` subset (full sonic-state.js/sites open).
  Golden: `golden_audio.json` -> `StradaAudioGolden.h`, 2 cars x 8 blocks of 128 samples
  (energy and 6 samples per block, 2e-5).
- UE wrappers (C++ only, no Blueprint assets): `StradaUMG.h/.cpp` adds `UStradaHudWidget`
  (speed/gear/units, section/next/remain/progress, timer/rival/penalty, rank/field, assists,
  damage warning + repair hint, toast) and `UStradaMenuWidget` (pause, settings tabs/rows with
  adjust/toggle/volume rows, garage and workshop paint/design, race grid/start, trial, finish,
  key handling through `menuKeyCode`, save via loadSaved/saveJson, prefs/action hooks).
  `StradaAudioUE.h/.cpp` adds `UStradaAudioComponent : USynthComponent` wrapping `MotorSynth`
  (Init/OnGenerateAudio, packet/control setters, `SetFromState`).
- HUD/menu view-model slice: `StradaHud.h/.cpp` (hud.js update/toast/expire with brake heat
  hysteresis, tyre/engine/wreck notes, manual gear/shift-ready) and `StradaMenu.h/.cpp`
  (menu.js build pages, settings.js rows/labels/help, `menuAdjustSetting`,
  `menuAdjustDesign`, `menuKeyCode`), hooked to State/runTime+penalty timing, Prefs and SavedPrefs.
  Golden: `golden_hudmenu.json` -> `StradaHudGolden.h` / `StradaMenuGolden.h` (12 HUD cases,
  14 menu pages, 18 setting changes, 7 paint/design changes, 22 key mappings).
- `PROJECT_OVERDRIVE.Build.cs` now also depends on UMG, Slate, SlateCore, AudioMixer.
- Standalone MSVC checks: **CHECKS 5073 FAILS 0** (`.tmp_ue/run_tests.bat`).
- Unreal module build (UBT incremental, no engine rebuild): `EXIT=0` in 22 s.
- Editor check with `-nullrhi` (desktop D3D11 adapter was busy with other chats' editors):
  `module_handle=True`, `load_level=True`, `world=Strada_Alpine`, `DONE_OK`. London map/assets,
  `StradaTrack.umap` and `StradaCars.umap` untouched.
- Still open: full `SonicState`/`sonic-sites`/`sonic-cues` route-based packet (forest/cut/sites,
  wiper cadence, traffic voices), audible SoundWave/submix wiring and game-mode glue that spawns
  the widgets in a running session, paint swatch colours in UMG menu rows, and a GPU editor run
  once another editor releases the adapter.
