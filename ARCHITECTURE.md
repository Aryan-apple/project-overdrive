# Architecture

This page shows how the repository is laid out and what the browser build is
made of. It is for a reader who is new to the project. Facts here come from the
files in this repository and from
[docs/pipeline/STRADA_WEB_ARCHITECTURE.md](docs/pipeline/STRADA_WEB_ARCHITECTURE.md).
For the design target of the full game, read
[TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md).

## The repository in one view

The public tree holds two things:

1. **The design and production record:** five design documents at the root, 47
   pipeline notes in `docs/pipeline/` and one gameplay audit in
   `docs/pipeline/audit/`.
2. **A public copy of the browser game** in `game/`. The game started from the
   open-source STRADA racing game by Leonxlnx and Strada contributors (MIT,
   commit `49c6e86`), then changed for Project Overdrive.

| Path | What it holds |
| --- | --- |
| `README.md`, `CHANGELOG.md` | Overview, play links, releases and change history |
| `LICENCE`, `PUBLIC_REPO_LICENCES.md` | MIT licence for our work, and the credit and licence record for every third-party item |
| `GAME_DESIGN_DOCUMENT.md`, `STORY_BIBLE.md`, `CHARACTER_BIBLE.md`, `MISSION_DESIGN.md`, `TECHNICAL_ARCHITECTURE.md` | Canon design documents. Design targets, not a report of the code |
| `ARCHITECTURE.md`, `CONTROLS.md`, `FAQ.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md` | Repository map, controls, FAQ and contribution rules |
| `docs/README.md`, `docs/pipeline/` | Index and production notes from the Unreal and browser phases |
| `game/` | The browser build: Vite project, source, tests and shareable assets |
| `.github/` | Issue and pull request templates |

The design documents were first written when Roblox was the planned platform,
and later for Unreal Engine 4.27.2. The playable build here is the browser
build. Read the design documents as the target, not as a description of the
code.

## The `game/` folder

| Path | What it holds |
| --- | --- |
| `game/index.html` | Single page: `#world` canvas, HUD, overlay and loading screen. Loads `src/boot.js` |
| `game/src/` | 202 JavaScript modules (plain ES modules, no UI framework) and 4 CSS files |
| `game/src/campaign/` | Campaign framework: story, chapters, missions, dialogue, cinematics, save and stand-in figures |
| `game/src/maps/` | Map switch (`index.js`) and the London map data (`london.js`) |
| `game/public/` | Runtime assets: `models` (33 MB), `surface` (50 MB), `sound` (5.5 MB), `plates` (2.5 MB), `fonts`, `london` (56 MB) |
| `game/tests/` | 85 Node test files (`node --test`), mostly pure logic and data checks |
| `game/server/` | Optional Cloudflare Worker and D1 schema for the two-seat private drive. Not deployed and not used for solo play |

Not in this tree: `game/tools/` (internal build helpers the public code does not use), the untouched STRADA
clone (`original/`), source Blender files, character model files and the Unreal
project. See [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) for the reason.

## Runtime stack

- **Language and build:** plain JavaScript (ES modules). Vite 7.3.8 builds the
  site. There is no framework and no TypeScript.
- **Rendering:** Three.js 0.180 (WebGL 2).
- **Driving physics:** our own code, with no physics library. `src/drive.js`
  runs a fixed step of 1/120 s. `src/chassis.js` holds tyres, suspension and
  gearbox. `src/contact.js` handles collisions and damage. `src/route.js` holds
  the 24 km Passo Sera road tables.
- **Audio:** Web Audio API. Engine, tyre, wind, rain and traffic sounds are
  synthesized at run time. The two music tracks are MP3 files. `src/audio.js`
  mixes the output of `engine.js` and the `sonic-*.js` modules.
- **Models and textures:** the STRADA models are custom binary files parsed in
  JavaScript (`.car` car meshes and `.bin` world meshes), not glTF. The newer
  London kits use GLB files and PNG texture pages in `game/public/london/`.

## Entry point and frame loop

1. `game/index.html` loads `game/src/boot.js`. `boot.js` calls `launch()` in
   `game/src/main.js`.
2. `main.js` creates the `Strada` object. `prepare()` loads the renderer,
   assets, audio and, on the London map, the London kits. Then the `frame`
   loop starts.
3. Each frame reads input, steps the simulation at a fixed 1/120 s, updates
   audio and HUD, and asks the renderer to draw. Physics does not depend on the
   frame rate.
4. `main.js` is the hub. It owns preferences, the renderer, HUD, menu, audio,
   input, the campaign framework and the map.

Main module groups in `game/src/`:

| Group | Main modules | Role |
| --- | --- | --- |
| Hub | `main.js` | Owns state, preferences and the frame loop |
| Simulation | `drive.js`, `chassis.js`, `contact.js`, `incident.js` | Road-space car model, tyres, damage, crashes |
| World | `route.js`, `road.js`, `scatter.js`, `bridges.js`, `renderer.js` | Road tables, scenery, lighting and post effects, streaming 80 m chunks |
| Racing and traffic | `traffic.js`, `race.js`, `trial.js`, `sectors.js`, `journey.js`, `duo.js` | Kinematic traffic, five AI cars, time trial ghost, sector records, two-car session |
| Vehicles | `motor.js`, `livery.js`, `cockpit.js`, `cockpit-weather.js`, `instruments.js` | Car meshes, paint, cockpit view and dials |
| Damage | `damage.js`, `damage-core.js`, `crash-fx.js`, `debris.js` | Panel dents, glass cracks, lamps, impact effects |
| Audio | `audio.js`, `engine.js`, `sonic-state.js`, `sonic-road.js` | Synthesized engine, tyres, weather, traffic and cues |
| UI | `hud.js`, `menu.js`, `settings.js`, `chart.js`, `lens.js` | HUD, menu pages, settings, route map, photo mode |
| Input | `input.js`, `touch.js`, `feedback.js`, `glance.js` | Keyboard, gamepad, touch, rumble and look |
| Campaign | `campaign/framework.js`, `campaign/missions.js`, `campaign/save.js` | Story flow, mission state, dialogue, cutscenes and save |
| London | `city.js`, `london-*.js`, `maps/london.js` | London map, kits, lighting, river, signals and street audio |

## Saves and local state

- Preferences, paints, best time and settings: `localStorage` key
  `strada-passo-sera-1`.
- Best sector times: `localStorage` key `strada-passo-sera-sectors-1`.
- Time trial ghost: its own `localStorage` key in `trial.js`.
- The campaign has its own save module in `game/src/campaign/save.js`.
- `?test=1` turns off saves and fixes the defaults (staging mode).

The game has no accounts and no analytics.

## The London stage

- **How it is selected:** add `?map=london` to the address, or pick `London`
  in the main menu. `game/src/maps/index.js` sets `CITY` when the map is
  `london`. The default map is Passo Sera.
- **The route:** `game/src/maps/london.js` defines a closed loop of 3,300 m in
  6 sectors of 550 m and 42 chunks of 80 m (chunk 41 is 20 m). The finish name
  is `The Half Light`. The sectors are Half Light, Westminster, South Bank,
  Tower Bridge and the City, Docklands, and Camden return.
- **The city:** `game/src/city.js` builds a grey-box city from that data. Each
  chunk is merged into four material families (masonry, trim, glass, glow) with
  three LOD levels, plus a skyline. Where a real kit covers a chunk, the kit
  geometry replaces the grey box.
- **Light:** on London a `Time of day` setting selects Day, Dusk or Night
  (default Day). Day and Dusk use light weather; Night uses rain.
- **Kits loaded at run time:** when `CITY` is true, `main.js::prepare()` loads
  landmarks v006, pack v001, shops v005, props v004, the AccuCities district
  blocks, buildings v007 (which loads the v008 facade pages and reads the v009
  street-level details), v009b shop interiors and v011 street life. If a kit
  fails to load, the game logs a warning and keeps the grey box.
- **Landmarks:** v006 adds two landmark LOD chains. Elizabeth Tower sits at
  route distance 1,140 m, lateral 19.8 m. Tower Bridge sits at 1,594 m, lateral
  0 m, compressed to 244 m on import. `london-river.js` builds the water and
  quay for the bridge gap.

### London asset packs

| Folder | Contents | Size | Loaded by the game? |
| --- | --- | ---: | --- |
| `game/public/london/v001/` | Slice pack: Half Light bar front, terraces, street furniture, road paint, Parliament frontage and skyline | 33.3 MB | Yes: `london-pack.js` |
| `game/public/london/v004/` | Street props: 12 variants, 24 GLBs (LOD0 and LOD1) | 859 kB | Yes: `london-props.js` |
| `game/public/london/v005/` | Shopfront glow kit: 13 shop pieces, 26 GLBs, 3 atlases | 667 kB | Yes: `london-shops.js` |
| `game/public/london/v006/` | Landmark LOD chains: Elizabeth Tower and Tower Bridge, LOD0 to LOD2, 6 `.bin` meshes, 7 atlas pages | 7.2 MB | Yes: `london-landmarks.js` |
| `game/public/london/v007/` | Building kit: 11 variants, 22 GLBs, kit and placement JSON | 5.7 MB | Yes: `london-buildings.js` |
| `game/public/london/v008/` | Facade texture pages: albedo, normal and roughness (2048 x 1024) | 4.8 MB | Yes, through `london-buildings.js` |
| `game/public/london/v009/` | Street-level detail: 14 variants, 28 GLBs, kit and placement JSON | 1.9 MB | Yes, through `london-buildings.js` |
| `game/public/london/v009b_interiors/` | Shop interior rooms: 7 variants, 14 GLBs, kit and placement JSON | 1.3 MB | Yes: `london-interiors.js` |
| `game/public/london/v011/` | Street-life props: phone booths, post boxes, cafe sets, planters, bollards, bus stops | 304 kB | Yes: `london-streetlife.js` |
| `game/public/london/accucities/` | Converted AccuCities TQ3280 NE district blocks (CC BY-SA 4.0) | 5.5 MB | Yes: `london-accucities.js` |

Each folder has its own `README.md` with source notes. Licences and credits are
in [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md).

## The campaign framework

`game/src/campaign/` puts the campaign story around the drive game.
`framework.js` runs the flow: story, briefing, cinematic, gameplay, result. The
pure modules hold the story, chapters, missions, dialogue, cinematics,
transitions and save. `adapter.js` connects them to the `Strada` hub. `data/`
holds the mission records for the whole campaign, the stand-in prologue mission
PR-01 (`data/scenes/pr01.js`, which wraps the Passo Sera time trial), a test
mission and test scenes. `standin.js` draws simple figures when no character
model file is present. Character model files are not in this public tree
because their source licence does not allow sharing.

## Server code

`game/server/index.js` is an optional Cloudflare Worker that relays a two-seat
"private drive" session. `game/server/drizzle/0000_private_drive.sql` is its D1
database schema. This repository does not deploy it. Solo play, time trial and
road race need no server, no account and no network.

## First hour with the code

### See the game on screen

The shortest path is the live build:
[https://project-overdrivebeta.vercel.app/](https://project-overdrivebeta.vercel.app/)
(add `?map=london` for the London loop).

To run it from source, you need Node.js 22.22 or newer:

```sh
git clone https://github.com/Aryan-apple/project-overdrive.git
cd project-overdrive/game
npm install
npm run dev
```

Open `http://127.0.0.1:5173/` for Passo Sera, or
`http://127.0.0.1:5173/?map=london` for the London loop. `npm run build` writes
the static site to `game/dist/`. The controls are in [CONTROLS.md](CONTROLS.md).

### Open these files first

| File | Why |
| --- | --- |
| `game/src/main.js` | The hub. `launch()` starts the app, the `Strada` class holds the state and preferences, `prepare()` loads the renderer, assets and London kits, and `frame(now)` runs the game loop |
| `game/src/drive.js` | The car simulation. `TICK = 1/120` is the fixed step, `Drive` is the car state, and `reset()` sets a mode (`drive`, `trial`, `race` or `pair`) |
| `game/src/maps/london.js` | The London map data: `LENGTH` 3,300 m, `STAGE` 550 m, `CHUNK` 80 m, the six `sections`, `districts`, `gaps`, `landmarks` and `skyline` |
| `game/src/maps/index.js` | The map switch. It exports `MAP_ID` and `CITY` |
| `game/src/city.js` | Builds the London city meshes and swaps in the real kits |
| `game/src/route.js` | The Passo Sera road tables (24 km) |
| `game/src/input.js`, `game/src/menu.js` | Input maps and menu pages, including the `Passo Sera` / `London` switch |

### How a map is chosen

1. Read the `map` query parameter: `?map=london` selects London. Without it,
   the map is Passo Sera. `game/src/maps/index.js` does this and exports `CITY`
   (`true` on London).
2. `game/src/menu.js` has `mapUrl(id, href)`. The menu switch uses it to add or
   remove `map=london` in the address.
3. When `CITY` is true, `main.js::prepare()` loads the London kits (v006, v001,
   v005, v004, v007) and the light style becomes rainy dusk. Then `city.js`
   builds the London world.
4. Tests for the switch: `tests/london-map.test.js`,
   `tests/london-default.test.js` and `tests/overdrive-menu.test.js`.

### Fast tests in the public copy

Run one test file from `game/`:

```sh
cd game
node --test tests/london-map.test.js
```

These files run in about 2 to 6 seconds each on Windows with Node 26 (measured
on 2026-12-30) and cover the map switch, the campaign and core helpers:

| Test file | Time | Tests |
| --- | ---: | ---: |
| `tests/trial.test.js` | 2.2 s | 6 pass |
| `tests/campaign-missions.test.js` | 2.3 s | 10 pass |
| `tests/asset.test.js` | 2.4 s | 2 pass |
| `tests/fidelity.test.js` | 2.8 s | 4 pass |
| `tests/london-map.test.js` | 3.2 s | 9 pass |
| `tests/campaign-save.test.js` | 3.7 s | 10 pass |
| `tests/london-default.test.js` | 3.8 s | 1 pass |
| `tests/london-buildings.test.js` | 4.8 s | 6 pass |
| `tests/overdrive-menu.test.js` | 6.4 s | 4 pass |

Some files take longer: `tests/dynamics.test.js` took about 10 s and
`tests/race.test.js` about 14 s.

`npm test` runs all 85 test files one at a time: 550 tests. The whole suite
runs from a clean clone with nothing skipped, and passes on Node.js 22.22 and
newer. `game/tools/` holds internal build helpers that the public code does not
use.

## Where to read more

- [docs/README.md](docs/README.md): index of the 47 notes in `docs/pipeline/` and the gameplay audit in `docs/pipeline/audit/`.
- [docs/pipeline/STRADA_WEB_ARCHITECTURE.md](docs/pipeline/STRADA_WEB_ARCHITECTURE.md):
  full code review of the STRADA web build.
- [docs/pipeline/STRADA_WEB_VEHICLES.md](docs/pipeline/STRADA_WEB_VEHICLES.md):
  vehicles, cameras, cockpit and photo mode.
- [docs/pipeline/OVERDRIVE_LONDON_TRACK.md](docs/pipeline/OVERDRIVE_LONDON_TRACK.md)
  and
  [docs/pipeline/OVERDRIVE_LONDON_RENDERING.md](docs/pipeline/OVERDRIVE_LONDON_RENDERING.md):
  London route and rendering design.
- [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md): the original design
  of the game systems. It is a design target.
