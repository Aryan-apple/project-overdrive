# Pipeline docs index

This folder holds the 48 production notes in `docs/pipeline/` and the gameplay
audit in `docs/pipeline/audit/`. They are the working record of the project,
written by the studio during the Unreal phase and the browser phase.

- For the current build state, read [CURRENT_BUILD.md](CURRENT_BUILD.md).
- For the open-source readiness record, read
  [OPEN_SOURCE_READINESS.md](OPEN_SOURCE_READINESS.md).
- For the engineering research hub (method, sources, experiments and decisions),
  read [research/README.md](research/README.md).
- For a short map of the repository and the browser build, read
  [ARCHITECTURE.md](../ARCHITECTURE.md) first.
- Old Unreal and Blender notes carry an **Archive** banner at the top. They
describe past work and are not current build instructions. The files stay in
place so existing links do not break.
- For the design target of the game, read the five documents at the repository
  root: [GAME_DESIGN_DOCUMENT.md](../GAME_DESIGN_DOCUMENT.md),
  [STORY_BIBLE.md](../STORY_BIBLE.md),
  [CHARACTER_BIBLE.md](../CHARACTER_BIBLE.md),
  [MISSION_DESIGN.md](../MISSION_DESIGN.md) and
  [TECHNICAL_ARCHITECTURE.md](../TECHNICAL_ARCHITECTURE.md).
- Some notes describe the frozen Unreal work and point to studio folders that
  are not in this public copy, such as `assets/london/` and `tools/`. The notes
  are kept as written. [PUBLIC_REPO_LICENCES.md](../PUBLIC_REPO_LICENCES.md)
  lists what is left out and why.

## 1. The browser build (STRADA on the web)

| File | What it covers |
| --- | --- |
| [STRADA_WEB_ARCHITECTURE.md](pipeline/STRADA_WEB_ARCHITECTURE.md) | Full review of the STRADA web code: modules, frame loop, physics, audio, assets, performance and risks |
| [STRADA_WEB_ENVIRONMENT.md](pipeline/STRADA_WEB_ENVIRONMENT.md) | Environment investigation for the web run |
| [STRADA_WEB_MIGRATION_PLAN.md](pipeline/STRADA_WEB_MIGRATION_PLAN.md) | Plan to move STRADA to a web build and adapt it to Project Overdrive |
| [STRADA_WEB_RENDERING.md](pipeline/STRADA_WEB_RENDERING.md) | Graphics investigation of the STRADA web renderer |
| [STRADA_WEB_RUN.md](pipeline/STRADA_WEB_RUN.md) | Local setup, commands and the first browser check results |
| [STRADA_WEB_VEHICLES.md](pipeline/STRADA_WEB_VEHICLES.md) | Audit of vehicles, cameras, cockpit, photo mode and UI |

## 2. London art, track and look (browser build)

| File | What it covers |
| --- | --- |
| [OVERDRIVE_ART_BIBLE.md](pipeline/OVERDRIVE_ART_BIBLE.md) | Art direction: palette, light, the London look and the one warm accent rule |
| [OVERDRIVE_LONDON_TRACK.md](pipeline/OVERDRIVE_LONDON_TRACK.md) | London circuit design: closed loop, 3,300 m, 6 sectors |
| [OVERDRIVE_LONDON_RENDERING.md](pipeline/OVERDRIVE_LONDON_RENDERING.md) | London slice rendering design: city ground, districts, LODs |
| [OVERDRIVE_LONDON_ATMOSPHERE.md](pipeline/OVERDRIVE_LONDON_ATMOSPHERE.md) | London atmosphere layer: STRADA system classification, v012 sky and facade kits, weather, tests, perf and proof |
| [OVERDRIVE_LONDON_ART_ASSETS.md](pipeline/OVERDRIVE_LONDON_ART_ASSETS.md) | London asset families, nightly look notes and the gap list |
| [OVERDRIVE_LONDON_FREE_ASSETS.md](pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md) | London free asset shortlist, licence checks and rejected items |
| [OVERDRIVE_LONDON_V006_HANDOFF.md](pipeline/OVERDRIVE_LONDON_V006_HANDOFF.md) | Handoff of the v006 landmarks from sourcing to placement |
| [OVERDRIVE_LONDON_V006_CREDITS.md](pipeline/OVERDRIVE_LONDON_V006_CREDITS.md) | Credit text for the v006 landmarks in the shipped game |
| [OVERDRIVE_LOOK_AUDIT.md](pipeline/OVERDRIVE_LOOK_AUDIT.md) | Audit of the London look against the STRADA benchmark, with review numbers |
| [OVERDRIVE_NIGHTLIFE_PLAN.md](pipeline/OVERDRIVE_NIGHTLIFE_PLAN.md) | London lighting and nightlife plan: collision and street-life side |
| [LONDON_V004_ASSETS_PLACEMENT_PLAN.md](pipeline/LONDON_V004_ASSETS_PLACEMENT_PLAN.md) | Placement plan for the v004 street prop kit |
| [LONDON_IMPORT.md](pipeline/LONDON_IMPORT.md) | The LDN1 kit packet and the London kit importer |

## 3. Gameplay, characters, performance and licence audits

| File | What it covers |
| --- | --- |
| [audit/GAMEPLAY_AUDIT.md](pipeline/audit/GAMEPLAY_AUDIT.md) | Audit of the gameplay and engine systems against the design documents |
| [OVERDRIVE_FRAMEWORK_ARCHITECTURE.md](pipeline/OVERDRIVE_FRAMEWORK_ARCHITECTURE.md) | Campaign framework architecture: story, missions, dialogue, cinematics (proposal) |
| [OVERDRIVE_CHARACTER_PIPELINE.md](pipeline/OVERDRIVE_CHARACTER_PIPELINE.md) | Character import pipeline research: MPFB2 and CC0 MakeHuman assets |
| [OVERDRIVE_ASSET_REGISTER.md](pipeline/OVERDRIVE_ASSET_REGISTER.md) | Asset sourcing and licence register |
| [OVERDRIVE_PERF_BASELINE.md](pipeline/OVERDRIVE_PERF_BASELINE.md) | Performance baseline and gate numbers |
| [OVERDRIVE_PERF_STRATEGY.md](pipeline/OVERDRIVE_PERF_STRATEGY.md) | Performance strategy and budgets |

## 4. London in Unreal Engine 4.27.2 (frozen)

These notes describe work on the Unreal London map. The Unreal project is
frozen and is not in this repository.

| File | What it covers |
| --- | --- |
| [LONDON_FACADE_DETAIL.md](pipeline/LONDON_FACADE_DETAIL.md) | London facade detail kit and blocks v3: Blender handover, no Unreal import |
| [LONDON_FACADE_PLACEMENT.md](pipeline/LONDON_FACADE_PLACEMENT.md) | Facade placement plan on the Unreal map |
| [LONDON_LANDMARK_PLACEMENT.md](pipeline/LONDON_LANDMARK_PLACEMENT.md) | Placement of 24 of 26 landmark pieces |
| [LONDON_PAVEMENT.md](pipeline/LONDON_PAVEMENT.md) | Pavement infill v2 handover |
| [LONDON_QA.md](pipeline/LONDON_QA.md) | London QA walkthrough notes (2026-12-16) |
| [LONDON_ROAD_JUNCTIONS.md](pipeline/LONDON_ROAD_JUNCTIONS.md) | Road junction pieces v2 handover |
| [LONDON_ROAD_MARKINGS.md](pipeline/LONDON_ROAD_MARKINGS.md) | Road markings and traffic signage v1 handover |
| [LONDON_ROAD_SIGNS.md](pipeline/LONDON_ROAD_SIGNS.md) | UK road signs v1 handover |
| [LONDON_ROAD_SIGNS_IMPORT.md](pipeline/LONDON_ROAD_SIGNS_IMPORT.md) | UK road signs import into the Unreal map (map v12) |
| [LONDON_ROAD_WEAR.md](pipeline/LONDON_ROAD_WEAR.md) | Road wear and street-level detail v1 handover |
| [LONDON_ROOFTOP_DETAIL_PLACEMENT.md](pipeline/LONDON_ROOFTOP_DETAIL_PLACEMENT.md) | Rooftop and wall detail placement per block |
| [LONDON_SHOPFRONTS.md](pipeline/LONDON_SHOPFRONTS.md) | Shopfront card kit v2 handover: Blender only, no Unreal import |
| [LONDON_STREET_LIFE_PLACEMENT.md](pipeline/LONDON_STREET_LIFE_PLACEMENT.md) | Placement of about 87 street-life pieces on the map grid |
| [LONDON_STREET_PLACEMENT.md](pipeline/LONDON_STREET_PLACEMENT.md) | Street placement plan for the Unreal map |
| [LONDON_VEHICLE_PLACEMENT.md](pipeline/LONDON_VEHICLE_PLACEMENT.md) | Placement of 17 vehicles on the Unreal map |

## 5. STRADA in Unreal Engine 4.27.2 (frozen)

| File | What it covers |
| --- | --- |
| [STRADA_FEASIBILITY_AUDIT.md](pipeline/STRADA_FEASIBILITY_AUDIT.md) | Feasibility audit of STRADA (Passo Sera) for Project Overdrive |
| [STRADA_PORT_PLAN.md](pipeline/STRADA_PORT_PLAN.md) | Full plan to port STRADA to Unreal Engine 4.27.2 |
| [STRADA_CPP_PORT_REPORT.md](pipeline/STRADA_CPP_PORT_REPORT.md) | Report of the STRADA to Unreal C++ port |
| [STRADA_SHADER_PORT.md](pipeline/STRADA_SHADER_PORT.md) | GLSL to Unreal shader port |
| [STRADA_CARS.md](pipeline/STRADA_CARS.md) | STRADA cars and props converted for Unreal: Blender only, no Unreal import |
| [STRADA_LOOK_HANDOVER.md](pipeline/STRADA_LOOK_HANDOVER.md) | Wet forest-bend look handover for the Unreal track and cars |
| [STRADA_WORLD_BUILD.md](pipeline/STRADA_WORLD_BUILD.md) | STRADA hill town, terrain and race route built in Unreal |

## 6. Pipeline rules and credit lines

| File | What it covers |
| --- | --- |
| [BLENDER-PIPELINE.md](pipeline/BLENDER-PIPELINE.md) | Blender asset pipeline: export rules and checks (proposal, v1.0) |
| [UNREAL-PIPELINE.md](pipeline/UNREAL-PIPELINE.md) | Unreal asset export rule (accepted, v1.0) |
| [unreal_credit_lines.md](pipeline/unreal_credit_lines.md) | Credit lines collected for the Unreal import |
