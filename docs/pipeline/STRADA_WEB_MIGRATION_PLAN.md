# STRADA to Project Overdrive — web migration and adaptation plan

Status: Stage 7 plan. Date 2026-12-21. Author: Chat 10.
Read with [STRADA_WEB_ARCHITECTURE.md](STRADA_WEB_ARCHITECTURE.md) (the module map
and risk list this plan builds on) and [STRADA_WEB_RENDERING.md](STRADA_WEB_RENDERING.md)
(Chat 13, rendering and shaders).

This file is a plan only. No feature was built. The Unreal project, the London
map and the original STRADA repository were not touched. Source facts come from a
read-only copy of STRADA at `scratch/c_tmp/strada_web_chat10`.

## 0. Decisions taken by the owner (Aryan)

| # | Decision | Effect on this plan |
| --- | --- | --- |
| 1 | Desktop first (Aryan's laptop and a normal PC). Mobile is a later bonus. | Exit tests run on desktop. Keep quality presets and touch code, but do not gate stages on phones. |
| 2 | 32 MB models and 48 MB textures are fine for local and web builds. Keep quality. Add loading progress. | Stage 1 keeps the full asset set and adds a real progress meter. |
| 3 | Faithful STRADA is the baseline: Passo Sera road, cars, HUD/menus and audio ship as-is first, so we prove a match, then transform. | Stage 2 proves the untouched match. Stage 3 and later transform it into Overdrive. |
| 4 | Private drive and online features are out of scope. Single-player campaign only. | Remove `server/`, `private-link.js`, `duo.js`, `invite-qr.js`, `qrcode-generator`. |
| 5 | Music and the nine plates photos count as unlicensed until proven. List source and licence. Replace if unclear. | All 11 files go on the replacement list (see section 7). Do not ship them. |
| 6 | Canon stays the source of truth: Elias Mercer, Isabella "Bella" Hart, Nathan Cole and the story docs. | `STORY_BIBLE.md`, `CHARACTER_BIBLE.md`, `MISSION_DESIGN.md`, `GAME_DESIGN_DOCUMENT.md` and `TECHNICAL_ARCHITECTURE.md` decide content. The web build serves them; it does not change them. |

Where the old docs say Roblox or Unreal, read that part as "engine-neutral". The
platform line in `GAME_DESIGN_DOCUMENT.md` section 4 is replaced by decision 1
above. Story, cast, missions, endings and content rules do not change.

## 1. Who owns what

Known chats keep their lanes. New lanes need an owner from HEADMASTER.

| Owner | Lane in this migration | Files it owns |
| --- | --- | --- |
| Chat 6 | Running copy, build, loading, packaging, local and web distribution. | `index.html`, `src/boot.js`, `src/asset.js`, `src/warmup.js`, `vite` config, `tools/portable.mjs`, `package.json` (dropping `qrcode-generator`), replacement plates and loading gallery. |
| Chat 7 | Vehicles, cockpit, car and prop assets, world art assets. | `public/models/*.car`, cockpit and car art, new London/Paris/Italy prop and building assets, brand-neutral car marques. |
| Chat 13 | Rendering, shaders, materials, post pipeline, performance budgets. | `src/renderer.js`, `src/light.js`, `src/optics.js`, `src/surface.js`, scenery shaders, quality and warm-up tuning, `fidelity.js` / `driving-resolution.js` tuning. |
| Chat 10 | Architecture, plans, gates and checks. | This file, `STRADA_WEB_ARCHITECTURE.md`, test gates, acceptance records. Does not edit other chats' files. |
| New: Gameplay | Campaign, missions, save schema, UI screens, mission rules. | New `src/campaign/*`, adapted `src/main.js`, `src/menu.js`, `src/settings.js`, `src/hud*.js`. |
| New: World | London, Paris and Italy map packs and scenery builders. | New `src/maps/*`, new route tables, `route.js` split by map. |
| New: Audio | Music replacement, audio direction for story (radio, ducking under dialogue). | `public/sound/*`, `src/audio.js` mix hooks, `art/score.py` reuse. |

A chat never edits another chat's file without a handover note in
`docs/pipeline/`. Every stage ends with a written test record.

## 2. Ordered stages: from "runs locally" to "Project Overdrive campaign"

Each stage has one goal, the files that change, the owner, one gate, and the exit
test. A stage starts only when the gate before it passes. The order matters: prove
the match before any transformation.

### Stage 0 — Clean local run (the baseline)

**Goal.** A clean copy of STRADA that runs on Aryan's laptop and has no online code.

**What changes:**
- Chat 6 makes a working copy. The original STRADA repo stays untouched.
- `npm ci`, then `npm run dev` on `127.0.0.1`.
- Remove the private-drive surface from the working copy: `server/`,
  `src/private-link.js`, `src/duo.js`, `src/invite-qr.js`, `qrcode-generator`
  entry in `package.json` and lockfile, and their calls in `src/main.js`,
  `src/menu.js`, `index.html`.
- Keep a short note of the removed imports. Solo play must not touch them.

**Owner:** Chat 6. **Support:** Chat 10 writes the gate.

**Gate and exit test:**
- `npm test` passes (all 63 Node tests, minus any test that covered only private
  drive; record each removed test and why).
- `npm run build` passes and `dist/` runs from a local static server.
- Solo game starts, drives, races and saves with the network panel showing zero
  requests to a Worker, relay or third-party host.
- No file in `dist/` or `play/` contains `Invite`, `Private drive` or QR code UI.
- Screenshot list of the untouched baseline is stored for Stage 2.

### Stage 1 — Loading progress and licence hygiene (still Passo Sera)

**Goal.** Keep the full asset quality, show real loading progress, and remove
every asset with an unclear licence.

**What changes:**
- Chat 6 adds a measured progress meter. Today `loaderProgress()` in
  `src/warmup.js` shows a stage label and an estimated bar. Change it to count
  real work: each model, texture and sound file has a known byte weight; fetch
  and upload add to the count. Show percent, megabytes done / total, and the
  stage name ("Loading world", "Loading textures", "Compiling shaders").
- Show progress for both `dist/` (file fetches in `src/asset.js`) and the
  portable single-HTML build (`tools/portable.mjs`).
- Never block play on the loading gallery. The road appears when the first
  frame is ready, as now.
- Replace `public/sound/Afterglow.mp3` and `Highline.mp3` with safe stand-ins:
  two tracks generated by the MIT `art/score.py` with our own seed and titles,
  or a CC0 track with a licence record. File names and licence records go in
  `docs/pipeline/ASSET_LICENCES.md` (new file, Chat 6 keeps it).
- Replace `public/plates/1.webp`..`9.webp` with our own in-game Photo mode
  captures of the working build. `src/plates.js` keeps its two-frame gallery.
- Remove the STRADA wordmark from `index.html` and `brand/` from the shipping
  build. Use a plain "Project Overdrive — STRADA baseline" placeholder mark
  until the Overdrive logo exists.

**Owner:** Chat 6. **Support:** Chat 7 for new captures, Chat 13 for shader-stage
counts.

**Gate and exit test:**
- On a cold load the meter moves in steps that match real files loaded. Percent
  never goes backwards and never jumps to 100 before the first frame is drawn.
- A stopped network at 50 percent shows an error message, not a frozen bar.
- On Aryan's laptop, record cold load time to first drivable frame for `dist/`
  and for the portable build. This number is the baseline for Stage 8.
- No file on the replacement list is in `dist/`, `play/` or the repo working
  copy. `ASSET_LICENCES.md` lists every shipped media file with source and
  licence.
- `npm test`, `npm run build` and `npm run verify:shaders` pass.

### Stage 2 — Prove the faithful match

**Goal.** Show that the browser build matches STRADA before anything is
transformed. Passo Sera road, cars, HUD, menus and audio ship as they are.

**What changes:**
- No gameplay code changes. Chat 10 writes the acceptance record.
- Chat 13 and Chat 7 record a small comparison set: six Photo-mode views, one
  race start, one cockpit view, one crash, one menu screen.
- Measure frame rate and memory on Aryan's laptop at each quality preset
  (Low, Medium, High, and Auto/adaptive). Use the tools in `tools/` (`budget.mjs`,
  `measure.mjs`).

**Owner:** Chat 13 for rendering evidence, Chat 7 for vehicle and cockpit
evidence, Chat 6 for run steps. **Gate owner:** Chat 10.

**Gate and exit test:**
- All 63 source tests (minus removed private-drive tests) still pass unchanged.
- The 24 km route time trial and the 5-car race complete, with sector times and
  ghost save working.
- Audio plays: engine, tyres, traffic, weather, ambience, cues, radio tracks.
- The comparison set matches the saved Stage 0 screenshots, apart from the
  replaced music, plates and wordmark.
- Record the frame rate and memory numbers. State the laptop CPU, GPU and RAM
  in the record. These numbers become the desktop performance budget.

### Stage 3 — Campaign foundation (Overdrive layer on top)

**Goal.** Turn the free-drive and time-trial shell into a single-player campaign
shell, without changing the driving core.

**What changes:**
- New `src/campaign/` modules, owned by the Gameplay chat:
  - `save.js` — one versioned save (`project-overdrive-v1`), with fields from
    `TECHNICAL_ARCHITECTURE.md` section 11 adapted to one local player: chapter,
    mission, last checkpoint, cars, setups, credits, story flags, settings,
    stats. Autosave at mission end and at checkpoints. On a save failure, show a
    warning and keep session data in memory.
  - `campaign.js` — mission list and unlock order (PR-01, L-01..L-08,
    PA-01..PA-06, IT-01..IT-05, endings), mission rules, retry from checkpoint.
  - `missions.js` — mission data contracts: type (race, delivery, tail, escape,
    pursuit, infiltration, time trial, story scene), start point, route, target
    time, checkpoints (at most three), fail rules, next mission, story flag.
  - `briefing.js`, `result.js`, `pause.js` — screens from the GDD section 14.
- Adapt `src/main.js` into a thin hub. It keeps the frame loop, input and drive
  state. The old `strada-passo-sera-1` save is read only for a settings import,
  then no longer written.
- Adapt `src/menu.js`, `src/settings.js`, `src/hud.js` to the campaign screens:
  main menu (continue, chapters, garage, settings, credits), pause, result.
  Branding becomes Overdrive. Keep the STRADA HUD style and instrument look.
- Story flags are set by the campaign state machine, which is the single writer
  in a local single-player game. The old docs say "server sets the flag". In a
  single-player local game the save file and the mission controller play that
  role; no client trust problem exists because there is no server.
- Do not build Paris or Italy content in this stage. Use placeholder mission
  entries that are locked.

**Owner:** new Gameplay chat. **Support:** Chat 6 for build and save loading,
Chat 10 for the gate.

**Gate and exit test:**
- A scripted Node test runs the campaign state machine from PR-01 to L-02 and
  checks unlock order, flags, retry, and save round-trip.
- In the browser: finish a race, reload the page and resume at the same mission
  with the same setup and credits.
- The 90-second loop works: menu, garage, briefing, drive, result. Timed by hand
  on Aryan's laptop.
- Skipping a briefing or cutscene still sets its story flag.
- Pause and restart from the pause menu takes two clicks.
- The driving core files listed in section 3 are unchanged (`git diff` shows no
  change in them).
- `npm test`, `npm run build` pass; new campaign Node tests pass.

### Stage 4 — London world pack and first drivable London slice

**Goal.** A London map pack with the slice routes (PR-01, L-01, L-02), driven by
the unchanged STRADA car model.

**What changes:**
- New `src/maps/` layer. Each map is one pack with the same contract as
  `src/route.js`: arc-length road tables, heading, grade, curve, bank, altitude,
  `terrainHeight`, `roadPoint`, and a list of scenery builders. A map also owns
  its scenery modules, assets and a `dispose()` that frees GPU memory.
- `src/route.js` keeps its API. Its content moves to `src/maps/passo-sera.js`.
  London is `src/maps/london-slice.js`.
- London slice scenery (new modules, Chat 13 shaders, Chat 7 assets): wet
  asphalt, pavements, kerbs, brick and stone building rows, one flyover or
  tunnel, the Half Light bar front, a rail yard and dock circuit for L-02. Use
  the existing London art source where the licence allows (see section 7); new
  props where it does not.
- Mission wiring for PR-01 (cut to 3 minutes), L-01 and L-02 in the campaign
  state machine.

**Owner:** new World chat with Chat 7 (assets) and Chat 13 (shaders).
**Support:** Chat 6 for build, Chat 10 for the gate.

**Gate and exit test:**
- A route check tool (adapt `tools/survey.mjs`) verifies: no gap, no look-alike
  overlap, road width in 8.5 to 12 m, minimum turn radius large enough for the
  car at race speed, checkpoints all reachable, and no scenery on the road.
- Drive both L-01 and L-02 routes on Aryan's laptop. Every checkpoint passes in
  order. Resetting the car from a wall returns it to the road.
- London map pack loads and `dispose()` returns GPU memory to the Passo Sera
  baseline (measured, see section 6).
- `npm test` and the new map contract tests pass.

### Stage 5 — First playable London slice (the vertical slice gate)

**Goal.** The first playable Overdrive build, per `MISSION_DESIGN.md` section 6,
adapted to desktop-first.

**Contents of the slice (what the player gets):**
1. **PR-01 "The Last Stunt", cut to 3 minutes of control.** Driving the film
   shot in the Docklands warehouse at night in rain, the scripted crash, and the
   short escape from the bay. End on the police lights, not the taxi ending.
   One skippable cutscene: the crash flashback.
2. **L-01 "Closing Time", full.** The Half Light bar as a small interior scene,
   then a 2-minute night drive with Nathan to the old film set. Text subtitles
   only; no voice acting.
3. **L-02 "Nine Drivers", full.** One race at the rail yard and dock circuit:
   10 cars, 3 laps, 18 checkpoints, finish in the top two (or win). Five AI
   rivals from `race.js` plus four traffic-free grid cars, or 10 if the AI pool
   supports it; if not, 10 cars with the extra slots filled by the same rival
   model. This is a scope note for the World and Gameplay chats.
4. **Garage, paint and wheels only.** One car with three setups: stock, street,
   race. Not engine swaps, not body kits.
5. **HUD and screens:** speed and gear, objective, minimap, subtitles, pause,
   result, main menu, settings. No heat meter yet (heat starts in L-03).
6. **One time of day:** London dusk, rain. **One radio station:** two safe
   replacement tracks looping with a station name.

**Not in the slice:** Paris, Italy, free roam, pursuit heat 4 and 5, voice
acting, full story.

**Owner:** Gameplay chat leads. Chat 6 builds and packages, Chat 7 provides the
cars and props, Chat 13 renders and tunes performance, World supplies routes.
**Gate owner:** Chat 10.

**Gate and exit test (desktop, from `MISSION_DESIGN.md` section 6, adapted):**
- A new player finishes L-02 without help. No phone test now (decision 1).
- A race can be restarted in two clicks from any state.
- Both cutscenes can be skipped and L-02 is still reachable.
- A save at L-02 resumes at L-02 after a page reload.
- 60 FPS target and never below 30 FPS during the L-02 race on Aryan's laptop
  at the default preset; numbers recorded.
- No soft lock after five retries of any slice mission.
- The L-01 drive and L-02 race use only the canon names and text from
  `STORY_BIBLE.md` and `CHARACTER_BIBLE.md` (Elias, Nathan, Marco De Luca is
  mentioned as winner, Isabella is only a memory/photo hint).
- No unlicensed asset ships. `ASSET_LICENCES.md` is complete.

### Stage 6 — Full London chapter (L-01 to L-08)

**Goal.** The whole London chapter, including the systems the later missions need.

**What changes:**
- New systems, built on STRADA traffic and `contact.js`, not replacing them:
  - **Heat and pursuit** (L-03, L-07): heat levels 1 to 3, police cars as AI
    that follow and box, escape timer, line-of-sight rules from GDD section 10.
    STRADA has no police system, so this is new code in `src/campaign/pursuit.js`.
  - **Tail** (L-06): follow distance and sight rules, no combat.
  - **Delivery and cargo damage** (L-03): uses the existing `damage.js` and
    `incident.js` damage levels.
  - **Garage crew and time trial** (L-04): uses STRADA `trial.js` and
    `sectors.js`.
  - **Pursuit/rescue race** (L-05): race route with a cargo event.
- Additional London districts: Docklands, West London, the City, rail yard,
  garage, impound, tunnel and Canary Wharf area, as separate route segments in
  the London pack. Each segment follows the Stage 4 map contract.
- Story beats and dialogue for all eight missions, text only, skippable.

**Owner:** Gameplay chat with World chat. **Support:** Chat 7, Chat 13.
**Gate owner:** Chat 10.

**Gate and exit test:**
- Each mission passes its own fail and retry rules from `MISSION_DESIGN.md`.
- Heat rises and falls per the GDD table in L-03 and L-07; a scripted test
  drives one full escape at heat 1 and heat 3.
- No mission fails from traffic alone (repeated test with traffic density high).
- Full chapter play-through on Aryan's laptop under 4 hours; save and reload
  between every mission.
- Chunk load and dispose times stay within the Stage 4 numbers.

### Stage 7 — Paris and Italy track packs

**Goal.** Chapters 2 and 3, both endings, and chapter select.

**What changes:**
- `src/maps/paris.js`: river, four bridge routes, hotel, Maison Éternelle venue,
  service tunnels, the atrium collapse set piece (new scripted scenery event),
  narrow streets for the low-speed delivery in PA-02. Look: gold and cold, night.
- `src/maps/italy.js`: Naples-to-safe-house coast drive (IT-01), villa and
  vault (IT-02, IT-05), cliff coast road (IT-03), the terrace and exchange
  (IT-04), the dawn exchange and sunset final drive (Endings A and B). Look:
  warm, dangerous, coast light.
- Missions PA-01..PA-06 and IT-01..IT-05, including the choice at the end of
  IT-05 and both endings. Ending B is canon. Ending A is a full alternative.
- Cutscenes: short authored camera moves with letterbox and skip. Total target
  20 to 25 minutes in the whole campaign.
- Chapter select and replay.

**Owner:** World chat, Gameplay chat. **Support:** Chat 7, Chat 13, Chat 6.
**Gate owner:** Chat 10.

**Gate and exit test:**
- Both endings reachable through play; both set the right flags; chapter select
  can replay either after first completion.
- Each map passes the route check tool and the memory dispose test.
- Paris and Italy frames on Aryan's laptop stay within the recorded Stage 2/5
  budget at default preset.
- Complete campaign play-through with save/reload; text and names checked against
  `STORY_BIBLE.md`, `CHARACTER_BIBLE.md` and `MISSION_DESIGN.md` by a read-through.

### Stage 8 — Release hardening

**Goal.** A complete single-player game that ships to players.

**What changes:**
- Performance pass on normal desktop hardware using `fidelity.js` presets and the
  adaptive resolution already in STRADA. Tune presets for desktop first.
- Loading: final progress meter, preload of the next map pack during the pause
  or result screen.
- Save hardening: version field, corrupt save fallback, export/import file.
  Settings stay local in the save.
- Licences: `ASSET_LICENCES.md` complete, Three.js notice shipped, no `qrcode-generator`.
- Packaging: local build (zip or portable HTML) and web build (`dist/` on a
  static host, same origin as the page).
- Optional later: touch controls and lower quality preset for mobile (bonus, not
  a gate).

**Owner:** Chat 6 with Chat 13. **Gate owner:** Chat 10.

**Gate and exit test:**
- Clean-machine run from the packaged build on a machine that never had Node or
  the source. Start a new game, complete L-02, save, close, reopen, continue.
- Cold loading time within the recorded target; no unlicensed asset in the package.
- No console errors or warnings in a full chapter run.
- Final acceptance record signed by owner.

## 3. Exact module lists: keep, adapt, replace

Paths are relative to the STRADA repo root. "Keep untouched" means the file is
copied as-is and no Overdrive change is made inside it. "Adapt" means the file
changes, owned by the named chat. "Replace" means new Overdrive code or asset
takes its place; the old file is dropped from the shipping build.

### 3.1 Keep untouched

These files are the proven core. They are pure or nearly pure modules with tests.
They must pass `npm test` unchanged at the end of every stage.

**Simulation (car, road, contact, damage):**
`src/chassis.js`, `src/ride.js`, `src/casing.js`, `src/thermals.js`, `src/aero.js`,
`src/flex.js`, `src/wishbone.js`, `src/contact.js`, `src/incident.js`,
`src/damage.js`, `src/damage-core.js`, `src/damage-worker.js`,
`src/damage-channel.js`, `src/damage-components.js`, `src/damage-glass.js`,
`src/damage-lenses.js`, `src/damage-trim.js`, `src/crash-fx.js`, `src/crash-*.js`,
`src/debris.js`.

**Environment data helpers:** `src/climate.js`, `src/patina.js`,
`src/leaves.js`, `src/weather.js`, `src/contact-trails.js`, `src/road.js`,
`src/road-pair.js`, `src/road-bands.js`, `src/rail-repair.js`, `src/scatter.js`,
`src/scatter-worker.js`, `src/soil.js`, `src/soil-view.js`, `src/nature.js`,
`src/vegetation.js`.
Note: these read `route.js` tables through its exports. They stay untouched
while every map pack keeps the same exports.

**Traffic and timing:** `src/traffic.js`, `src/classification.js`,
`src/trial.js`, `src/sectors.js`, `src/feedback.js`, `src/orbit.js`,
`src/glance.js`. (`sectors.js` and `trial.js` keep their save keys until Stage 3
wraps them; they stay untouched.)

**Audio DSP:** `src/engine.js`, `src/sonic-state.js`, `src/sonic-power.js`,
`src/sonic-road.js`, `src/sonic-traffic.js`, `src/sonic-weather.js`,
`src/sonic-ambience.js`, `src/sonic-sites.js`, `src/sonic-cues.js`,
`src/sonic-foley.js`, `src/audio.js` (only the mix gain hook for dialogue ducking
is added in Stage 5; no DSP change).

**Frame and quality logic:** `src/pacing.js`, `src/reconstruct.js`,
`src/fidelity.js`, `src/driving-resolution.js`, `src/input.js`, `src/touch.js` (kept for the later mobile bonus).

**Vehicle visuals (Chat 7 keeps as assets):** `src/motor.js`, `src/livery.js`,
`src/rim.js`, `src/calipers.js`, `src/rolling.js`, `src/glazing.js`,
`src/cockpit.js`, `src/cockpit-dials.js`, `src/cockpit-weather.js`,
`src/cockpit-hands.js`, `src/instruments.js`, `src/instrument-type.js`,
`src/fleet.js`, `src/rival.js`, plus the `.car` files in `public/models/`.
The car marques shown as "Verona" and model names change to Overdrive's
fictional marques (Ashcroft, Vettori, Delacroix) in Stage 5, in the badge and
logo assets only.

**Tests:** every file in `tests/` that covers the modules above stays. Tests for
removed private-drive code go with that code and are listed in the Stage 0 record.

### 3.2 Adapt

| File or group | Change | Owner | Stage |
| --- | --- | --- | --- |
| `src/main.js` | Thin hub: campaign state calls, save, loading, map switching, no duo/private calls. | Gameplay + Chat 6 | 3, 4 |
| `src/route.js` | Keep exported API; move Passo Sera tables to `src/maps/passo-sera.js`; load a map by id. | World | 4 |
| `src/renderer.js` | Scene build calls a map pack's builder list and `dispose()`. Keep draw order and shaders. Split only along clear seams. | Chat 13 | 4 |
| `src/warmup.js` | Real byte-weighted `loaderProgress` and shader stage count. | Chat 6 | 1 |
| `src/asset.js` | Progress callback per fetch; memory cache release per map. | Chat 6 | 1, 4 |
| `index.html`, `src/style.css`, `src/controls.css`, `brand/` | Overdrive brand, progress markup, remove Strada wordmark; remove private-drive markup. | Chat 6 | 1 |
| `src/menu.js`, `src/settings.js` | Campaign menu, chapter select, garage, pause, result; keep settings model and storage. | Gameplay | 3, 5 |
| `src/hud.js`, `src/hud-*.js` | Add objective line and subtitle area; keep speed, gear, minimap, instruments. Hide heat until L-03. | Gameplay | 3, 6 |
| `src/plates.js` | Keep two-frame gallery; new own captures and names. | Chat 6 | 1 |
| `src/journey.js` | Free drive bookmark. Drop from campaign or keep as a post-slice extra. | Gameplay | 3 |
| `src/audio.js` | One mix hook: duck music 6 dB under dialogue (GDD section 15). | Audio | 5 |
| `src/light.js`, `src/optics.js`, `src/surface.js`, `src/surface-images.js` | Add per-map lighting lookup tables and wet/gold/warm grades; keep the shader math. | Chat 13 | 4, 7 |
| `src/dialogue` (new) | Text subtitles, briefings, cutscene skip; no voice files. | Gameplay | 3, 5 |
| `src/race.js` | Use up to 10 cars on the L-02 grid; keep scoring and order. | Gameplay | 5 |

### 3.3 Replace or drop

| Item | Reason | Replacement | Owner | Stage |
| --- | --- | --- | --- | --- |
| `server/` (Cloudflare Worker, D1 SQL) | Private drive is out of scope (decision 4). | None. Single-player only. | Chat 6 | 0 |
| `src/private-link.js`, `src/duo.js`, `src/invite-qr.js`, `src/qrcode-generator` dependency | Same. | None. Remove imports and UI. | Chat 6 | 0 |
| `public/sound/Afterglow.mp3`, `Highline.mp3` | Licence not proven (decision 5). | Own tracks from MIT `art/score.py` with new seed and names, or CC0/CC BY with record. | Chat 6 / Audio | 1 |
| `public/plates/1.webp`..`9.webp` | README calls them the owner's nine photos; no licence file (decision 5). | Own Photo-mode captures or CC0 photos with record. | Chat 6 | 1 |
| STRADA wordmark (`index.html` inline SVG, `brand/wordmark.svg`, `brand/mark.svg`, `brand/favicon.svg`, `brand/index.html`) | Trademark and identity; not our brand. | Overdrive placeholder mark, then final logo. | Chat 6 | 1 |
| STRADA save keys `strada-passo-sera-1`, `strada-passo-sera-sectors-1`, `strada-passo-sera-plates` | Old product identity. | `project-overdrive-v1` with a version field; old keys read once for settings. | Gameplay | 3 |
| Passo Sera route content in `src/route.js` | Campaign uses London, Paris, Italy. | `src/maps/passo-sera.js` kept as the demo/test map; `london.js`, `paris.js`, `italy.js` new. | World | 4, 7 |
| `public/models` and `public/surface` Passo Sera-only landmark assets | New cities need their own. | Kept for the Passo Sera demo map and shared textures; per-city packs added. Unused packs excluded from the campaign build if size matters. | Chat 7 | 4, 7 |
| `tools/portable.mjs` poster (uses `dist/plates/2.webp`) | Uses a replaced plate. | Point to the new own capture. | Chat 6 | 1 |

## 4. From Passo Sera to London, Paris and Italy

### 4.1 What STRADA's world actually is

STRADA is not an open city. The car moves on one arc-length road axis `s`
(0 to 24,000 m, `LENGTH=24000`, `STAGE=4000`). `route.js` gives `d`, `yaw`,
heading, grade, curve, bank, altitude and `terrainHeight` at any `s`.
`chassis.js` and `contact.js` work in this road space. Scenery is built in 80 m
chunks along the axis (`CHUNK=80`) and streamed by `scatter-worker.js`.

This is a strength: a route with a rich, exact shape, fast streaming, and a
car model that works today. It is also a limit: a city street grid with many
choices of turn is not possible without new logic.

### 4.2 Approach: one map pack contract, then routes

A **map pack** is a folder under `src/maps/<id>/` with:
- `route.js`-compatible exports for that map's route (or several routes);
- scenery builder modules and their lazily loaded assets;
- lighting, weather and audio zone tables;
- `dispose()` that frees GPU and decoded resource memory.

The driving core stays unchanged. Swapping the pack changes the world.

**How each city is built:**
- **London slice (Stage 4/5):** two routes on the pack: L-01 (point to point,
  2 minutes, north London streets past the old set) and L-02 (a closed dock and
  rail yard circuit, 3 laps, 18 checkpoints). Build as a linear road-space route
  first. Scenery: London procedural rows and wet night look, reuse the London
  art source from the repo where licence-cleared, new props where not.
- **Full London (Stage 6):** more routes for L-03..L-08 (West London to City,
  Dockside, impound, tunnels, Canary Wharf). Each is a linear route. No open
  city grid. This matches the GDD: "maps are condensed, not 1:1" and missions
  are point-to-point routes.
- **Paris (Stage 7):** a pack with routes for PA-01..PA-06. River and three
  bridges are part of one route shape (a bridge is a raised deck and bank curve
  on the road axis). Narrow low-speed streets for PA-02 come from route width,
  curve and bank data plus traffic. Venue interior and atrium collapse are a
  scripted scene beside or on the route.
- **Italy (Stage 7):** a pack with the coast route for IT-01/IT-03 and the
  villa, vault, terrace and exchange routes for IT-02/IT-04/IT-05, plus the
  dawn and sunset final drives. Long high-speed curves and cliffs along a single
  axis on the coast route.

**If a mission ever needs a real junction or two ways to turn**, the World chat
adds a route switch point (a fork where `s` continues on one of two tables).
This is a new feature and needs its own stage and test. It is not in this plan.

**City look.** Each pack names a lighting preset and grade: Passo Sera now;
London grey and wet; Paris gold and cold; Italy warm and dangerous. Chat 13
owns those presets in `light.js` and `optics.js`.

### 4.3 First playable London slice — exact contents

The slice is Stage 5. It uses `MISSION_DESIGN.md` section 6 adapted to desktop:
- One London district, condensed (the old target is about 5,000 by 5,000 studs;
  in metres this is about a compact district, not a full city).
- PR-01 "The Last Stunt", cut to 3 minutes of control, ends on police lights.
- L-01 "Closing Time", full: bar interior scene, 2-minute drive.
- L-02 "Nine Drivers", full: 10 drivers, 3 laps, 18 checkpoints, at rail yard
  and docks.
- Garage with paint and wheels only. One car, three setups (stock, street,
  race).
- One skippable cutscene: the prologue crash flashback.
- HUD, pause, result, main menu, save, chapter marker for London only.
- Rain, London dusk, one radio station.
- Story text in English only, subtitles on by default, no voice acting.

Nothing from Paris or Italy, no free roam, no heat 4-5, no engine swaps, no
full story, no voice acting.

## 5. Canon and story source of truth

These files stay the source of truth for the campaign. No chat rewrites them
inside a code change. A canon change needs a doc change approved by HEADMASTER
or the owner.

- `STORY_BIBLE.md`: premise, timeline, prologue, chapters, L-01..L-08,
  PA-01..PA-06, IT-01..IT-05, both endings (Ending B is canonical), the Relic of
  St Andrews, the Meridian Front rules, reveal ladder, story flags.
- `CHARACTER_BIBLE.md`: Elias Mercer, Isabella Hart (Bella), Nathan Cole, Marco
  De Luca, Chloe Bennett, Daniel Reyes, Sophie Laurent, Victor Moretti, Adrian
  Cross, Lucien Vasseur, Anton Varga, their voices, looks and limits.
- `MISSION_DESIGN.md`: mission rules, mission list, vertical slice, slice exit
  tests, side activities.
- `GAME_DESIGN_DOCUMENT.md`: pillars, driving feel, damage, boost, garage,
  racing, police heat, missions, story delivery, camera, HUD, audio rules,
  controls, accessibility, progression and saves, content rules.
- `TECHNICAL_ARCHITECTURE.md`: save schema and system boundaries, read as a
  single-player model where it says server/DataStore. The Gameplay chat owns the
  web save schema and keeps the field names and meanings from it.

**Web-specific readings (no story change):**
- "Server owns checkpoint order and flags": in a single-player local game the
  local campaign controller owns them, and the save file records them. There is
  no network and no trust boundary.
- "Platform: Roblox" and "Future platform: Unreal Engine 5": replaced by
  decision 1: browser WebGL on desktop first.
- "Phone is the floor" and the phone exit tests: replaced by desktop exit tests
  in this plan. Touch code and mobile stay as a later bonus.
- Robux, DataStore, Studio and place IDs: no Roblox terms in the web build. No
  paid currency in the design already.
- "Server checks plate text" (garage plate): local filter only, with a short
  word list; no server.

**Naming:** Elias Mercer, Isabella "Bella" Hart and Nathan Cole keep their canon
names and roles. STRADA's unnamed silent driver, Italian place names (Passo Sera,
Lago di Sera, San Luca, Val di Rocca, Costa d'Oro, Punta Stella) and marques
("Verona", "Fulmine") do not appear as story content. They stay only in the
Passo Sera demo and test map, or in untouched code comments.

## 6. Risks and fixes

Each risk from `STRADA_WEB_ARCHITECTURE.md` section 7 has one fix here. A fix is
part of a stage, not extra work.

| # | Risk | Why it hurts Overdrive | Fix | Owner and stage |
| --- | --- | --- | --- | --- |
| 1 | **Monolithic renderer**: `renderer.js` (670 lines) builds the scene, streams chunks, updates landmarks, draws all passes. | Three new cities and different lighting cannot be added safely without touching one big file and breaking Passo Sera. | Add a map pack contract (`src/maps/<id>/` with builders and `dispose()`). `renderer.js` calls the active pack. Split out only clear parts (stream loop, landmark update list, frame pass order) into helper modules. Do not rewrite the renderer. Keep the Stage 2 screenshot set as the regression guard. | Chat 13, World — Stage 4 |
| 2 | **Shader and texture load**: 48 MB of textures; shader compile and texture upload can cause a long pause and a black frame. | New players see a frozen screen; weak laptops stall. | Real byte-weighted progress (Stage 1). Compile shaders and upload textures in lanes during loading, as `warmup.js` does now. Add a "Compiling shaders" step and never show the road before the first frame is ready. Each map pack loads only its own assets; the next pack preloads during the result screen (Stage 8). Budget per map: record Stage 2 numbers and do not exceed them at the default preset. | Chat 6, Chat 13 — Stages 1, 4, 8 |
| 3 | **Memory**: large models and textures, plus decoded images, WebGL buffers, shadow atlases and post targets. A single page can hold too much. | Crashes or slow-downs after a chapter; a second map makes it worse. | Maps are loaded one at a time. `dispose()` frees geometry, textures, render targets and caches for the old map. Release decoded source data after upload. Keep the two-frame plate gallery rule. Add a memory readout to the checks: measure used JS heap and GPU texture count before load, after first frame, and after switching maps. Set a limit: after unload, memory returns to the Passo Sera baseline plus 10 percent. | Chat 13, World, Chat 6 — Stage 4 |
| 4 | **Road-space limit**: the car moves along one arc-length axis, so a city street grid is not possible now. | London, Paris and Italy as real cities would need a larger change. | Every mission in the design is a route, not free roam. Build each as a linear road-space route inside a map pack. If a future mission needs a junction, add the fork feature as its own stage with a test. Do not add it during the slice. | World, Gameplay — Stages 4, 7 |
| 5 | **Private-drive service**: Worker, D1, WebRTC, QR, privacy and abuse surface. | Out of scope; extra cost and risk. | Removed in Stage 0. No online request in the solo game. | Chat 6 — Stage 0 |
| 6 | **Save and persistence**: `localStorage` per origin, old STRADA keys, no version field, data loss if storage is off. | Campaign progress and story flags must survive reloads and updates. | New Gameplay `save.js` with `project-overdrive-v1`, a version number, checked fields, autosave at checkpoints and mission end, warning plus in-memory session on failure, and export/import file in Stage 8. Old keys are read once for settings. | Gameplay — Stage 3 |
| 7 | **Hand-tuned constants and tests**: magic numbers in handling, timing and audio are kept by 63 tests and browser checks. | A small change in the core breaks the feel or the race timing. | Core files stay untouched (section 3.1). Run `npm test` at every stage gate. New systems (pursuit, missions) live in new files and call the core through its existing exports. Any change to a core file needs a handover note and a test record. | All — every stage |
| 8 | **Landmark and route coupling**: landmark files (for example `funivia.bin`, survey values) embed route distances. | Changing a route breaks scenery placement. | New maps are new packs with their own landmarks and surveys. Passo Sera stays as-is. Run the route check tool on every map (Stage 4). | World — Stages 4, 6, 7 |
| 9 | **Licence provenance**: music and plates have no clear licence (decision 5); brand marks are STRADA's. | A paid or public release could infringe. | Stage 1 replacement list and `ASSET_LICENCES.md` (section 7). Stage 5 and Stage 8 gates check the package has no listed asset. Three.js notice ships. | Chat 6 — Stages 1, 8 |
| 10 | **Audio in tests**: audio needs a browser gesture and is hard to check in CI. | A broken engine or radio is found late. | Keep the pure DSP tests. Add one small browser check that starts audio after a click and confirms the worklet (or fallback) is running with a non-zero output level. | Chat 6, Audio — Stage 5 |
| 11 | **Free-drive and ghost assumptions**: `main.js` is written around one route, one best time and no missions. | Mission state and multiple routes can conflict with free-drive state. | Stage 3 turns `main.js` into a thin hub. Trial ghost and sector records stay as systems and get campaign owners: each mission can hold its own best. | Gameplay — Stage 3 |
| 12 | **Loading gallery and branding inside `index.html`**: inline STRADA SVG and plates. | Old brand ships by mistake. | Replace in Stage 1 with a placeholder and update `tools/portable.mjs` poster. | Chat 6 — Stage 1 |

## 7. Licence replacement list and free alternatives

Rule: treat the files below as **unlicensed** until a written licence record
exists (decision 5). Do not ship them in a build, a package or a public link.
Each file gets a line in `docs/pipeline/ASSET_LICENCES.md` (Chat 6 keeps it):
file, source, author, licence name, licence file or URL, date checked.

### 7.1 Files to replace

**A. In-game music (source present, licence unclear)**

| File | Size | Source found in repo | Licence state | Action |
| --- | --- | --- | --- | --- |
| `public/sound/Afterglow.mp3` | about 3.3 MB | Generated by `art/score.py` (MIT script, original composition). `README.md` says the game includes its own two tracks; repo says original assets are MIT. No separate music licence file. | Unclear for paid release. Treat as unlicensed. | Replace. |
| `public/sound/Highline.mp3` | about 3.3 MB | Same: `art/score.py`, original composition. | Unclear for paid release. Treat as unlicensed. | Replace. |

**B. Loading and Photo-mode plates (photos, no licence record)**

`README.md` line 136: "`public/plates/` contains the owner's nine Photo mode pictures."
`tools/gallery.mjs` imports them from local PNG exports in `~/Downloads` named
`Strada - <place> - 1797170<id>.png` with ids `060349`, `420461`, `399413`,
`353426`, `317004`, `213916`, `142604`, `117709`, `079700`. There is no licence
file for them in the repo.

| File | Shown as | Source | Licence state | Action |
| --- | --- | --- | --- | --- |
| `public/plates/1.webp` | Verona Falco R — Passo delle Aquile | Owner's Photo mode export (local file) | No licence record. Treat as unlicensed. | Replace. |
| `public/plates/2.webp` | Starting grid — Lago di Sera | Same | Same | Replace. Also used as the poster in `tools/portable.mjs`. |
| `public/plates/3.webp` | Verona Corsa 6S — Passo delle Aquile | Same | Same | Replace. |
| `public/plates/4.webp` | Verona Corsa 6S — Passo delle Aquile | Same | Same | Replace. |
| `public/plates/5.webp` | Verona Corsa 6S — Passo delle Aquile | Same | Same | Replace. |
| `public/plates/6.webp` | Verona Strale 82 — Passo delle Aquile | Same | Same | Replace. |
| `public/plates/7.webp` | Verona Falco R — Passo delle Aquile | Same | Same | Replace. |
| `public/plates/8.webp` | Verona Falco R — Passo delle Aquile | Same | Same | Replace. |
| `public/plates/9.webp` | Verona Falco R — Passo delle Aquile | Same | Same | Replace. |

**C. Brand marks (STRADA identity, not ours)**

| File | Source | Licence state | Action |
| --- | --- | --- | --- |
| Inline STRADA SVG in `index.html` | STRADA repo (MIT code, but it is their trademark/identity) | MIT does not give brand rights. | Replace with an Overdrive placeholder, then the final Overdrive logo. |
| `brand/wordmark.svg`, `brand/mark.svg`, `brand/favicon.svg`, `brand/index.html` | STRADA repo | Same | Do not ship. |
| `media/Strada.png` | STRADA repo screenshot | Same | Do not ship. |

**D. In-game fictional marques (replace with canon marques)**

"Verona", "Fulmine", "Falco", "Corsa", "Strale" are STRADA's fictional marques.
They are probably not a legal risk, but they are not Overdrive canon. Replace
badge and label art with Ashcroft, Vettori and Delacroix (CHARACTER_BIBLE.md
section 1) in Stage 5. The colour-and-mesh files stay, only names and badges
change.

**E. Not in the repo, still recorded so nobody adds them by mistake**

| Item | Source | Licence state | Rule |
| --- | --- | --- | --- |
| Film trailer music (Nihilore, Scott Buckley) | Named in `FILMS.md`, CC BY 4.0, not bundled in the game | Needs credit and link if used; separate from the game licence | Do not add to the game without a licence record and credit line. |
| `qrcode-generator` | npm, MIT, QR codes for private drive only | MIT, but the feature is out of scope | Remove the dependency in Stage 0. |

### 7.2 What is proven free to ship

| Item | Licence | Proof | Duty |
| --- | --- | --- | --- |
| STRADA game code, procedural assets, Blender scenes, Python generators (`art/`, `public/models`, `public/surface`, `src/`) | MIT — "Copyright (c) 2026 Leonxlnx and Strada contributors" | `LICENSE` in the STRADA repo | Keep the MIT notice and copyright line in the build (credit in game and docs). |
| Three.js 0.180.0 | MIT | `THREE-LICENSE.txt` | Ship the notice in the build (already packed by `tools/portable.mjs`). |
| Dev tools: Vite, esbuild, rollup, postcss (MIT), Playwright (Apache-2.0), linkedom (ISC) | Permissive | lockfile and licence files | Dev only, not shipped. Keep notices in the source kit. |
| No font files bundled | System fonts only | CSS uses system fonts | No duty. Do not add a font file without a licence record. |
| Script `art/score.py` | MIT (part of STRADA repo) | `LICENSE` | Use it to generate our own tracks. The output is our own if the script is MIT; record the seed, date and script commit. |

### 7.3 Free replacements we can use

Order of preference: make it ourselves, then CC0, then CC BY with credit.
Every item gets a line in `ASSET_LICENCES.md`.

| Need | First choice (free) | Other free options | Notes |
| --- | --- | --- | --- |
| Two radio tracks | Run the MIT `art/score.py` with our own seed and new titles, or have the Audio chat write two short original cues. | CC0 music from OpenGameArt (filter "CC0"), FreePD, or Kenney audio packs (CC0). Avoid tracks with "CC BY-NC" or "no derivatives". | Own generated tracks have no credit duty and no takedown risk. Keep titles in the Overdrive world, not STRADA names. |
| Nine loading plates | In-game Photo-mode captures taken by us from our own build (`Enter` → Save photo exports PNG). | CC0 photos from Wikimedia Commons (check the CC0 mark on the file page), Poly Haven images (CC0), or photos we take ourselves. | Do not use Unsplash/Pexels unless the record states their licence and its limits; they are not CC0. No faces, no plates, no real brands in shots. |
| Props and buildings for London, Paris, Italy | Reuse the repo's approved CC0 packs (Quaternius, see `assets/blender/library/approved/` licence files) and our own Blender work. | Kenney.nl kits (CC0), Poly Haven models (CC0), Quaternius (CC0). | Keep a licence line per asset in `ASSET_LICENCES.md`; the repo already has an approved asset register. |
| Surface textures and HDR-like sky detail | STRADA procedural `art/*.py` textures (MIT). | Poly Haven textures and HDRIs (CC0), ambientCG (CC0). | Poly Haven CC0 needs no credit but record it anyway. |
| Fonts (if ever needed) | System fonts only, as now. | SIL Open Font License fonts (free, notice required). | Do not add a font file to the build without the OFL text. |
| Sound effects (if needed beyond synth) | STRADA synth audio (MIT). | Kenney audio (CC0), Freesound CC0 items only (check each file page). | No Freesound CC BY-NC. |

## 8. Gate tools and open items

**Tools each stage gate uses:**
- `npm test` (Node tests, kept core plus new campaign and map tests).
- `npm run build`; serve `dist/` on `127.0.0.1`.
- `npm run verify:shaders` (needs `glslangValidator`) on shader changes.
- `npm run verify:portable` when the portable HTML is built.
- Route check tool (adapt `tools/survey.mjs`) for every new map.
- Performance and memory probe (adapt `tools/budget.mjs` / `tools/measure.mjs`),
  run on Aryan's laptop at the default preset.
- Licence check: a script that lists every file in `dist/` and `play/` and fails
  if a replaced asset name appears, or if a media file has no line in
  `ASSET_LICENCES.md`. Stage 1 adds it; Stage 5 and 8 gates run it.

**Open items for Aryan / HEADMASTER (not blocking the plan):**
1. Assign the three new chat lanes: Gameplay, World, Audio (section 1).
2. Confirm Stage 5 scope note: L-02 needs 10 cars. STRADA `race.js` has five AI
   rivals out of the box; the Gameplay chat decides 10 rivals or 10 grid cars
   with the same model.
3. Confirm the placeholder Overdrive brand mark for Stages 1-4, and who makes
   the final logo.
4. Confirm that the Passo Sera demo map stays in the game as a bonus/test map,
   or is cut from the shipping build at Stage 8.
5. Confirm the target cold-load time and the default quality preset on Aryan's
   laptop after Stage 2 records the baseline.

*Plan only. No feature was built. No file in STRADA, the Unreal project or the
London map was changed.*
