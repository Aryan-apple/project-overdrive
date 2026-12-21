# Project Overdrive — Milestone 2 framework architecture (PROPOSAL)

Status: proposal for approval. Date 2026-12-21. Author: Chat 10 (Gameplay + Audio lane).
This file is design only. No code was written or changed. Built on
[STRADA_WEB_MIGRATION_PLAN.md](STRADA_WEB_MIGRATION_PLAN.md) and
[STRADA_WEB_ARCHITECTURE.md](STRADA_WEB_ARCHITECTURE.md).
Baseline: STRADA web build (Three.js, Vite). Not Unreal.

## 0. Goal and rule

Milestone 2 proves the **story loop** works on top of STRADA before any city
content, race field or UI restyle is built:

```
story state -> mission intro -> STRADA time trial -> mission result
            -> save -> reload -> next mission unlocks
```

Rule: STRADA systems are not replaced. The framework is a layer that reads
STRADA state and calls STRADA's own entry points (`restart`, Drive events,
`Renderer.draw`, `#hud` DOM). Driving physics, shaders and the renderer stay
untouched.

## 1. Canon that binds Milestone 2

Source of truth (HEADMASTER owns; do not edit): `GAME_DESIGN_DOCUMENT.md`,
`STORY_BIBLE.md`, `CHARACTER_BIBLE.md`, `MISSION_DESIGN.md`,
`TECHNICAL_ARCHITECTURE.md`, plus the narrative notes in
`docs/knowledge/narrative/` and `docs/knowledge/gameplay/`.

**Chapter structure** (MISSION_DESIGN.md section 3):

| Chapter | Id | Missions | Unlock |
| --- | --- | --- | --- |
| Prologue | 0 | PR-01 | New game |
| 1 London | 1 | L-01 .. L-08 | PR-01 complete |
| 2 Paris | 2 | PA-01 .. PA-06 | L-08 complete |
| 3 Italy | 3 | IT-01 .. IT-05, then IT-06A or IT-06B | PA-06 complete |

**Mission names and order** (MISSION_DESIGN.md section 4):
PR-01 The Last Stunt; L-01 Closing Time; L-02 Nine Drivers; L-03 The Handover;
L-04 Garage Rules; L-05 Dockside; L-06 The Long Way Round; L-07 Canary Wharf;
L-08 Proof; PA-01 Crossing; PA-02 Maison Éternelle; PA-03 The List; PA-04
Bridges; PA-05 The Relic; PA-06 The Fall; IT-01 Arrival; IT-02 The Villa; IT-03
Amalfi Run; IT-04 The Offer; IT-05 The Relic of St Andrews; IT-06A The
Sacrifice; IT-06B The Last Drive. That is 22 mission records (21 + the ending
pair written as two rows).

**Mission triggering** (TECHNICAL_ARCHITECTURE.md section 8; adapted to local
single-player in the migration plan): a mission is data plus a small state
machine `IDLE -> BRIEFING -> ACTIVE -> (SUCCESS | FAILED -> retry | ABANDONED -> IDLE)`.
A mission starts only from IDLE, only for the current chapter, and only if no
cutscene runs. Story flags are set by the mission controller (local save, no
server). A skipped cutscene still sets its flag. A mission can be replayed from
chapter select without losing progress. Skip after three fails gives an assisted
pass on story missions and sets no best time. Failure is a screen with one
retry button; retry returns to the last checkpoint (at most three per mission).

**Named characters** (CHARACTER_BIBLE.md section 1): Elias Mercer (player,
27), Isabella "Bella" Hart (26), Nathan Cole (29), Marco De Luca (31), Chloe
Bennett (26), Daniel Reyes (34), Sophie Laurent (33), Victor Moretti (58),
Adrian Cross (45), Lucien Vasseur (49), Anton Varga (46). Fictional marques:
Ashcroft (Elias, grey Ashcroft GT), Vettori (Marco, Moretti), Delacroix
(Vasseur). Names, roles and fates do not change.

**Choices and endings** (STORY_BIBLE.md sections 8-10; MISSION_DESIGN.md
section 8): the only branch is the choice at the end of IT-05. Accept Moretti's
deal leads to Ending A (IT-06A, The Sacrifice). Refuse and tell the crew leads
to Ending B (IT-06B, The Last Drive), which is canonical. Both endings are
selectable through play; chapter select can replay either after first
completion. Dialogue choices change flags, lines and tone, never a canon event
and never an ending (`docs/knowledge/narrative/character-interaction-matrix.md`
section 5). Story flags in the save: `prologue_done`, `london_done`,
`paris_done`, `italy_done`, `nathan_suspected`, `nathan_confessed`,
`relic_held`, `isabella_saved`, `ending_a`, `ending_b` (STORY_BIBLE.md section
14), plus the narrative scene flags from the dialogue framework
(`elias.suspectsFixer`, `nathan.calledOut`, `marco.respect`,
`chloe.trustsElias`, `nathan.leakKnown`, and per-mission `done` flags).

**Canon facts fixed for all code below:**
1. One branch point at IT-05 end, two ending missions IT-06A and IT-06B.
2. Every mission has: id, chapter, name, type, car (fixed for story missions),
   checkpoint count 0 to 3, fail rules, flags on start and on success, reward,
   next mission. L-02: 10 cars, 3 laps, 18 checkpoints, top two qualify, win or
   second both accepted; dialogue adapts ("first pick" / "second pick").
3. Text dialogue only (no voice); subtitles on by default.
4. Cast names and voices are canon; no new named story character without owner
   approval.

## 2. Where the code lives

New layer in the STRADA working copy. No existing STRADA system is deleted.

```
src/campaign/
  framework.js        spine: builds and connects all managers; one update call
  story.js            StoryState: flags, chapters done, current mission, choices
  chapters.js         ChapterManager: chapter list, unlock rules, completion
  missions.js         MissionManager: mission state machine, mission flow
  cinematics.js       CinematicManager: cue sequences, skip, control lock
  characters.js       CharacterManager: cast registry, who is present, spokes
  dialogue.js         DialogueManager: lines, choices, drive-and-talk and scenes
  transitions.js      GameplayToCinematic: freeze/resume bridges, pause rules
  save.js             SaveStore: versioned save, load, save, migrate
  input.js            CampaignInput: key routing for dialogue/UI (Enter/E/1/2/Esc)
  debug-overlay.js    Debug overlay: state, flags, mission, save keys (F9)
  adapter.js          StradaAdapter: only file that calls the Strada hub
  data/
    chapters.js       chapter definitions (ids 0-3)
    missions.js       mission records for PR-01..IT-06B (data, no logic)
    characters.js     cast registry from CHARACTER_BIBLE.md
    scenes/           dialogue and cinematic records (data, no logic)
    test-mission.js   one test mission record (see section 9)
tests/
  campaign-story.test.mjs
  campaign-missions.test.mjs
  campaign-save.test.mjs
  campaign-dialogue.test.mjs
  campaign-cinematics.test.mjs
docs/pipeline/
  OVERDRIVE_FRAMEWORK_ARCHITECTURE.md   this file
```

Data files hold content. Managers hold rules. `adapter.js` is the only module
that imports STRADA files (`main.js`, `drive.js`, `renderer.js`, `trial.js`,
`hud.js`) or reads the DOM. Managers are pure ES modules with no DOM and no
Three.js, so Node can test them directly (same pattern as `src/drive.js` and
the 63 STRADA tests).

## 3. Core systems

Each system: what it does, data shape, where it lives. Skills names come from
`TECHNICAL_ARCHITECTURE.md` sections 4-5; in the browser they are plain modules
with no server and no remotes.

### 3.1 Story progression — `src/campaign/story.js`

Owns the single source of truth for campaign progress: flags, chapters
completed, current mission, chosen ending, seen scenes. Nothing else writes a
flag directly; other systems call `story.setFlag(name, reason)` and
`story.evaluate()`.

Data shape:
```js
StoryState = {
  flags: { prologue_done: false, london_done: false, ... }, // canonical + scene flags
  chapter: 0,              // 0..3
  mission: 'PR-01',        // current mission id, or null
  completed: [],           // mission ids completed at least once
  assisted: {},            // mission id -> true (skip after 3 fails)
  ending: null,            // 'A' | 'B' | null
  reasonLog: []            // small ring of {flag, reason, at}
}
```
Rules: flags are booleans, only set to true (never unset) except by a
migration or a debug reset. `nextMission(afterId)` reads `missions.js` order and
branch rules (IT-05 -> choice -> IT-06A or IT-06B). `chapterUnlocked(id)` checks
the chapter's `requires` flag. `isChoiceOpen()` is true only after IT-05 success
and ending null. API: `get()`, `setFlag()`, `completeMission(id, {assisted})`,
`chooseEnding('A'|'B')`, `snapshot()`, `restore(snapshot)`.

### 3.2 Chapter manager — `src/campaign/chapters.js`

Maps chapter numbers to mission lists and unlock rules. Data in
`src/campaign/data/chapters.js`:
```js
Chapter = { id, key, name, requiresFlag, missions: ['L-01', ...],
            reward, next }
```
API: `current(story)`, `missionsOf(id)`, `isUnlocked(id, story)`,
`onMissionComplete(id, story)` (sets chapter flag when last mission passes),
`replayList(story)` for chapter select (completed chapters plus endings).

### 3.3 Mission manager — `src/campaign/missions.js`

Runs one mission at a time through the canon state machine:
`IDLE -> BRIEFING -> ACTIVE -> SUCCESS | FAILED -> ACTIVE (retry) | ABANDONED -> IDLE`.
It calls STRADA to start gameplay and listens for STRADA events through the
adapter. It owns checkpoint index, fail reason, attempt count, and result.

Mission record (data in `src/campaign/data/missions.js`):
```js
Mission = {
  id: 'L-02', chapter: 1, name: 'Nine Drivers', type: 'race',
  car: 'ashcroft_gt',                 // fixed for story missions
  place: 'Rail yard and docks',
  map: 'passo-sera',                  // map pack id (test: existing map)
  gameplay: {                         // what STRADA does
    kind: 'trial' | 'race' | 'drive', // 'trial' = existing time trial
    startDistance: 0,                 // metres along the route
    targetTime: null,                 // s, for time trials
    targetPlace: 2,                   // for road race
    laps: 3, checkpoints: 18          // data only; not all active in M2
  },
  checkpoints: [ { id: 1, at: 2000, label: 'Crash' } ], // max 3, place not timer
  failRules: [ 'leave_route_20s', 'car_disabled' ],
  flagsOnStart: [], flagsOnSuccess: ['l02.qualified'],
  reward: { credits: 0, unlock: null },
  next: 'L-03',                       // or { choice: ['IT-06A','IT-06B'] }
  scenes: [ { id: 'L02_BRIEF_01', when: 'briefing' } ],
  retries: { skipAfterFails: 3 }      // queue 9: story missions only
}
```
API: `canStart(id, story)`, `start(id)`, `skipBriefing()`, `onGameplayEvent(evt)`,
`onTick(dt, strState)`, `fail(reason)`, `retry()`, `abandon()`, `skipAfterFails()`,
`finish(place, time)`. It writes the result to `story` only on success; retry
does not replay the briefing.

### 3.4 Cinematic sequence manager — `src/campaign/cinematics.js`

Plays a short authored sequence: a list of cues (camera move, letterbox,
subtitle, wait, fade, audio cue). It never grants credits or flags by itself;
the mission manager applies the flag on `finished` or `skipped`.

Cue record (`src/campaign/data/scenes/*.js`):
```js
Cinematic = {
  id: 'PR01_OPEN', mission: 'PR-01', skippable: true, skipAfter: 3,
  lockControl: true,                  // pause the sim or not
  cues: [
    { t: 0, type: 'letterbox', on: true },
    { t: 0, type: 'line', ref: 'PR01_OPEN_01' },
    { t: 4, type: 'camera', view: 'wide', from: 0, to: 2 },
    { t: 8, type: 'wait', until: 'input:skip' },
    { t: 9, type: 'letterbox', on: false, end: true }
  ],
  onFinished: ['scene:PR01_OPEN.done'],
  onSkipped:  ['scene:PR01_OPEN.done']
}
```
API: `play(id)`, `skip()`, `tick(dt)`, `finish()`, `state()` -> `idle|playing|done`.
Rules from TECHNICAL_ARCHITECTURE.md section 10: the first `finished` or
`skipped` wins; duplicates are ignored; a skip sets the same flag as a finish.
M2 has no camera-track renderer: a cinematic in M2 is a DOM overlay (letterbox
bars, text card, skip hint) over a paused or running frame. Camera move cues are
stored but not played until a later task with Chat 13.

### 3.5 Character manager — `src/campaign/characters.js`

A registry of the canon cast and a small "who is here" query. It does not draw
models. In M2 characters are names, voice rules and colours for the subtitle
bar (from CHARACTER_BIBLE.md section 17).

Data (`src/campaign/data/characters.js`):
```js
Character = {
  id: 'elias', name: 'ELIAS', fullName: 'Elias Mercer', colour: 'slate',
  role: 'driver', car: 'ashcroft_gt', voice: { hints: ['short', 'facts'] },
  chapterCap: 0                      // first chapter where they appear
}
```
API: `all()`, `get(id)`, `label(id)` (caps name for the subtitle bar),
`accent(id)` (CSS token), `speakersOf(scene)` (filters to the scene's
`characters` list, per `docs/knowledge/narrative/dialogue-framework.md` section
2). Unknown speaker ids fail a test, so no name ships that is not canon.

### 3.6 Dialogue manager — `src/campaign/dialogue.js`

The same rules as `docs/knowledge/narrative/dialogue-framework.md` (data-only
scenes, lines, choices, flags, two speakers max). M2 adds drive-and-talk.

Line and scene records:
```js
Scene = {
  id: 'TEST_INTRO_01', context: 'intro' | 'drive' | 'cutscene' | 'mission',
  characters: ['nathan', 'elias'], startDelay: 0,
  lines: [
    { speaker: 'NATHAN', text: '...', mood: 'dry', action: null,
      flag: null, requiresFlag: null, choice: null },
    { speaker: 'ELIAS', text: '...', flag: 'choice:1' }
  ]
}
Choice = { prompt: '...', options: [
  { text: '...', tone: 'serious', flag: 'elias.suspectsFixer',
    reply: { speaker: 'NATHAN', text: '...' } },
  { text: '...', tone: 'dry', flag: 'nathan.calledOut', reply: null }
] }
```
API: `open(sceneId, {context})`, `line()`, `advance()`, `choose(index)`,
`tick(dt)` (auto-advance timing only when `auto` is set), `close()`,
`state()` -> `closed|typing|waiting|choice`. Choice rules: two or three
options, no timer, choices wait for player input, choice flags never pick an
ending. Text rules: one idea per line, two sentences max in the car.

### 3.7 Save and load — `src/campaign/save.js`

One local save in `localStorage` under the new key `project-overdrive-v1`.
Old STRADA keys are **kept** and never deleted: `strada-passo-sera-1` (prefs),
`strada-passo-sera-sectors-1`, `strada-passo-sera-plates`, and the trial ghost
key. They remain owned by STRADA code. The framework reads the old prefs key
once to seed audio/display settings if the new save has none, and never writes
the old keys.

Save shape (TECHNICAL_ARCHITECTURE.md section 11, adapted to one local player):
```js
Save v1 = {
  version: 1,
  chapter: 0,
  mission: 'PR-01',
  checkpoint: 0,
  credits: 0,
  assisted: {},
  cars: { owned: { ashcroft_gt: true }, active: 'ashcroft_gt',
          setups: { ashcroft_gt: { paint: 3, wheels: 1, body: 0, engine: 1 } },
          presets: {} },
  unlocks: {},
  flags: {},
  choices: {},              // choice node -> option index
  scenes: {},               // scene id -> 'seen' | 'done' | 'skipped'
  stats: { distance: 0, racesWon: 0, crashes: 0, timePlayed: 0 },
  settings: { subtitles: true, textScale: 100, shake: 100, units: 'kmh',
              music: 0.38, sfx: 0.8 },
  updatedAt: 0
}
```
API: `load()`, `save()`, `scheduleSave()` (autosave on mission end and
checkpoint, not every frame), `migrate(raw)`, `exportText()`, `importText()`,
`reset()`, `lastError()`. On a failed write, keep state in memory and expose a
warning to the overlay; never throw into the frame loop. Writes are guarded by
try/catch (same as STRADA `save()`).

**Versioned fields and migration:** every field above is inside the version
envelope. Version changes are pure functions in a `migrations` list
(`1 -> 2 -> ...`), each with a Node test. Unknown extra fields are dropped on
load; missing fields get defaults. Migration from old STRADA save is **not**
a version step: old keys are a separate, read-only settings import. Migration
must be additive; a destructive change needs a task record and a test.

### 3.8 Gameplay-to-cinematic transitions — `src/campaign/transitions.js`

The only module that decides when the simulation runs, pauses or resumes for
story reasons. It holds one mode value and tells `adapter.js` what to do.

```js
TransitionMode =
  'story'          // normal story/UI state; sim may run (idle or driving)
  'cinematic-lock' // cinematic with lockControl: sim paused, frame still drawn
  'cinematic-live' // cinematic beside the sim: sim runs, input may be limited
  'mission'        // STRADA gameplay active, campaign listens to events
  'result'         // mission over; sim frozen or coasting, result UI shown
```

API: `enter('story'|'mission'|'result')`, `playCinematic(id)` (uses the
cinematic record to pick `cinematic-lock` or `cinematic-live`),
`blocksSim()` (true only for `cinematic-lock` and `result`),
`allowsInput()` (returns which keys go to the campaign UI),
`onCinematicDone(skipped)`, `onMissionStart()`, `onMissionResult()`.
Every transition writes one line to the debug overlay log (`from -> to`).

## 4. How it plugs into STRADA (no replacement)

STRADA stays the owner of driving, rendering, audio, traffic and timing. The
framework sits beside it. `src/campaign/adapter.js` is the only file that
touches the `Strada` instance (`app`).

| STRADA piece (existing) | How the framework uses it | Change to STRADA |
| --- | --- | --- |
| `Strada` hub in `src/main.js` (`class Strada`) | Adapter stores `app`; framework is built in `Strada` constructor or right after `prepare()`. Public calls: `app.restart(distance, mode)`, `app.state`, `app.hud`, `app.menu`, `app.audio`, `app.prefs`, `app.invalidate()`. | Tiny hooks only, list below. |
| `Drive` events (`s.tick` -> `this.event(type,data)` in `Drive`, fanned out by `main.js::event`) | Campaign listens for `finish`, `recover`, `impact`, `split`, `blowout`, `shiftLimit` (mission fail rules, result data, stats). It never calls internals of `Drive`. | One forward line in `main.js::event`: `this.campaign?.onDriveEvent(type,data)`. |
| `Renderer.draw(s, time, orbit, still)` in `src/renderer.js` | No direct call from the framework. The frame loop still calls it once per rAF. During a locked cinematic the sim is paused, so the same `s` is drawn (`still = true` path already exists for menus). | None. |
| DOM/SVG HUD layer (`#hud` from `src/hud.js`, `#overlay` from `src/menu.js`, `#load`) | Campaign UI creates its own sibling layer `<div id="campaign">` on `document.body`, above canvas and below/over the HUD as needed. No innerHTML of `#hud` is changed. Subtitle bar, briefing, result, debug overlay and letterbox live there. SVG icons can be reused from `src/icons.js` later. | None. `index.html` gets one line or the layer is created in JS (preferred: create in `adapter.js`). |
| Fixed 120 Hz tick (`TICK = 1/120`, accumulator `this.step`, `while(this.step>=TICK&&!s.finished){ s.tick(input) }` in `main.js::frame`) | Campaign logic runs **per rAF** (`campaign.tick(dt)`) with the real frame `dt`, not inside the 120 Hz loop. Timing, saves and dialogue timers do not depend on the physics tick. Driving stays deterministic. Race result comes from `s.timing` on the `finish` event. | One call `this.campaign?.tick(seconds)` in `frame`, after input read and before/after the sim block. |
| rAF loop (`requestAnimationFrame(this.frame)`) | Stays as is. The campaign never starts its own rAF. When `blocksSim()` is true, the loop skips the sim block but still draws and updates the campaign overlay (letterbox, typewriter). | One condition: `const held = this.campaign?.blocksSim() ?? false;` added to `still`. |
| Input (`Input` in `src/input.js` reads keys into `{throttle,brake,turn,hand,look,back}`; `Menu` handles keys only when open) | Campaign input listener (capture phase, `keydown`) handles Enter, E, 1, 2, F9, and click/tap on its own buttons while a campaign UI is open, then calls `stopPropagation()` so `Input` and `Menu` do not also react. Esc still goes to STRADA pause. Space stays handbrake (never used for dialogue). | None. |
| Existing save (`localStorage` key `strada-passo-sera-1`, plus `strada-passo-sera-sectors-1`, `strada-passo-sera-plates`, trial ghost key) | Kept and never written by the framework. New key `project-overdrive-v1`. Old prefs are read once to seed `settings` when the new save has none. | None. |
| `Trial` / `SectorBook` (`src/trial.js`, `src/sectors.js`) | Time trial starts through `app.restart(distance, 'trial')`, which already calls `state.reset`, `trial.start(state)` and `menu.close()`. Campaign reads `state.racing`, `state.finished`, `state.timing`. | None. |
| `race.js` road race (started by `app.restart(0, 'race')`) | Road race starts the same way; campaign reads `state.competing`, `state.race.place`, `state.finished`. | None. |
| `Menu` (`src/menu.js` pages: pause, finish, race, trial ...) | During a mission the campaign shows its own briefing/result layer. STRADA pause menu still opens with Esc. Old free-drive finish page is suppressed while a campaign mission is active (adapter sets `app.campaignMission = true` and `main.js` checks it before `this.menu.show('finish')`). Option B for M2: let the finish page open, and the campaign result opens after it closes. Proposal: suppress in M2 with the same one-line hook family. | One guard in `main.js::event` for `finish`. |
| Audio (`AudioDirector` in `src/audio.js`) | Framework calls `app.audio.cue('confirm'|'tap'|'back')` on UI actions only. Music ducking under dialogue is a later audio task. | None in M2. |
| Loading (`#load`, `loaderProgress`) | Untouched. Campaign starts hidden until `app.ready` is true. | None. |

**Total STRADA change in Milestone 2:** about six lines in `src/main.js` (build
campaign, forward events, tick, `blocksSim` in `still`, result guard, expose
`window.app.campaign` when staging/debug), plus new files only. No change to
`drive.js`, `chassis.js`, `contact.js`, `trial.js`, `race.js`, `renderer.js`,
shaders, `hud.js`, `menu.js`, `audio.js` or any `route.js` table. That is the
proof boundary: `git diff` on those files must stay empty.

## 5. How a mission loads a race and returns to the story

A mission's `gameplay.kind` picks the STRADA mode. The framework never
reimplements timing, checkpoints or race order; it wraps them.

### 5.1 Time trial (`kind: 'trial'`) — first used in M2

1. `MissionManager.start(id)` -> state `BRIEFING`. Briefing card shown in
   `#campaign`. Player presses Enter or clicks Start; Esc/Abandon calls
   `abandon()` and returns to `IDLE`.
2. Intro cinematic (if the mission has one) runs through `CinematicManager`:
   `TransitionMode = 'cinematic-lock'` if `lockControl`, else `'cinematic-live'`.
   On finish or skip, `story.setFlag('scene:<id>.done')`, then start gameplay.
3. `adapter.startTrial({ distance, car, prefs })`:
   - set car if the mission fixes one: `await app.select(carId)` (existing hub
     method; it is a no-op if the same car, and refuses during a started race).
   - call `app.restart(distance, 'trial')`. Existing `restart()` resets the car
     to `distance` on the route, sets `state.mode='trial'`, calls
     `trial.start(state)` and closes any open menu. `state.racing` is true from
     then on; the timer runs through the existing `Drive`/`Trial` code.
   - set `TransitionMode = 'mission'`. Campaign resets checkpoint index to 0.
4. Campaign `tick(dt, app.state)` per frame reads `s.d`, `s.finished`,
   `s.timing`, `s.wrecked`. Checkpoint passes are recorded when `s.d` crosses a
   checkpoint `at` value (mission-level, max 3; these are story checkpoints, not
   STRADA's sector splits). Optional `failRules`: `time_over` when
   `s.timing > targetTime + grace` and `!s.finished`; `car_disabled` on a
   critical `impact` event, using the existing event payload.
5. STRADA `finish` event arrives at `campaign.onDriveEvent('finish', data)`.
   Campaign calls `MissionManager.finish(place=null, time=s.timing)`. The old
   STRADA finish page is suppressed while `app.campaignMission` is true (section
   4). STRADA keeps its own best-time record and ghost; campaign adds its own
   mission result.
6. `MissionManager` checks `targetTime`. Pass -> `SUCCESS`: set
   `flagsOnSuccess`, `story.completeMission(id)`, autosave. Fail -> `FAILED`:
   fail screen with reason and one Retry button, attempt count +1. Retry calls
   `app.restart(lastCheckpoint.at, 'trial')` (no briefing replay).
7. `TransitionMode = 'result'`; result screen shows time, pass/fail, place if
   any, and Continue / Retry. Continue -> `MissionManager` returns to `IDLE`
   with `story.mission = nextMission(id)`; `TransitionMode = 'story'`. Next
   mission's briefing opens (or chapter card if the chapter changed).

### 5.2 Road race (`kind: 'race'`) — ready in the adapter, used later

Same flow. Step 3 calls `app.restart(0, 'race')` (existing `'raceNow'` path in
`menu.js`). STRADA `Drive` resets to `mode='race'`, `state.competing` is true,
the 24 km grid runs with `race.js` and the HUD shows standings. Step 5 reads
`state.race.place` (1..N) and `state.timing`; the mission passes when
`place <= targetPlace`. L-02 needs 10 cars, 3 laps and 18 checkpoints; the
current STRADA road race has 5 rivals and one 24 km lap. M2 does **not** build
that field. It only fixes the adapter call shape so the L-02 task can add it
without changing mission or story code (Chat 7 / Gameplay, later milestone).

### 5.3 Story drive (`kind: 'drive'`) — later

Free drive on the map with an objective distance (`s.d >= target`) and a fail
on leaving the route in `Drive` time. Same event contract. Not in M2.

## 6. Cinematics and dialogue: pause or run beside the sim

| Use | STRADA sim | Input | UI | Example |
| --- | --- | --- | --- | --- |
| Cutscene (`cinematic-lock`) | Paused: `blocksSim()` makes `main.js` skip `s.tick`; the rAF loop keeps drawing the same `state` (like the open pause menu). | Only Enter/E = skip/advance, Esc = pause. Driving keys ignored. | Letterbox, text card or lines, skip hint after 3 s. | PR-01 crash flashback; IT-05 offer. |
| Drive-and-talk (`cinematic-live` / dialogue `context: 'drive'`) | Runs normally at 120 Hz. | Driving unchanged. Enter/E completes and advances the line; 1/2 pick choices. Space is still handbrake. | Bottom-centre subtitle bar (top band on short windows), speaker name, typewriter 46 chars/s, hold 1.6 s + 28 ms/char, choices wait. | L-01 Closing Time radio scene. |
| Intro / briefing card | Paused or idle. | Enter/E = continue, Esc = abandon. | Card in `#campaign`, one screen, two lines. | Mission intro. |
| Result | Paused. | Enter/E = continue, R = retry. | Result card. | Race finish. |

Rules:
- `TransitionsManager` is the only owner of `blocksSim()`. A cinematic that
  locks control never changes driving state; it only stops the tick and shows a
  DOM layer.
- Cinematic timing runs on frame `dt` (clamped 0..0.1 s), not on the 120 Hz
  tick. Typing and auto-advance use the same clock.
- Pause via STRADA's Esc still works during live dialogue; opening the STRADA
  pause menu does not close the dialogue, and closing it resumes the line.
- A finished or skipped cinematic fires once. The mission manager applies its
  flags; the cinematic manager never writes story flags itself.
- In M2 there are no camera moves or character models in scenes. Camera cue
  data exists in the shape but is a no-op; a later task with Chat 13 adds
  playback using `Renderer.draw`'s existing orbit/still inputs, or pauses on a
  frozen frame.

## 7. Architectural dependencies

Read as: row depends on column (arrow points to what it needs). No cycles.
`data/*` modules have no dependencies.

| System | Depends on | Used by | Touches STRADA? |
| --- | --- | --- | --- |
| `data/*` (missions, chapters, characters, scenes) | none | all managers | no |
| `StoryState` (`story.js`) | `data/missions`, `data/chapters` | chapters, missions, save, debug, dialogue (flags) | no |
| `ChapterManager` (`chapters.js`) | `StoryState`, `data/chapters` | missions, debug | no |
| `CharacterManager` (`characters.js`) | `data/characters` | dialogue, cinematics, debug | no |
| `DialogueManager` (`dialogue.js`) | `StoryState`, `CharacterManager`, `data/scenes` | missions, cinematics, transitions (UI mode) | no (rendered by `adapter` DOM) |
| `CinematicManager` (`cinematics.js`) | `DialogueManager`, `CharacterManager`, `data/scenes` | transitions, missions | no |
| `TransitionsManager` (`transitions.js`) | `StoryState` (read), `CinematicManager` | adapter (`blocksSim`), missions, debug | only through adapter |
| `MissionManager` (`missions.js`) | `StoryState`, `ChapterManager`, `CinematicManager`, `DialogueManager`, `TransitionsManager`, `data/missions` | framework, debug, save | only through adapter |
| `SaveStore` (`save.js`) | `StoryState` snapshot, save migrations | framework, missions, debug | reads old prefs once (localStorage) |
| `StradaAdapter` (`adapter.js`) | `app` (STRADA hub), `MissionManager`, `TransitionsManager`, `StoryState` | `framework.js`, UI | **yes, only here** |
| `CampaignInput` (`input.js`) | transitions (`allowsInput`) | dialogue, cinematics, UI | DOM listeners only |
| `DebugOverlay` (`debug-overlay.js`) | framework state | dev/test | DOM only |
| `Framework` (`framework.js`) | all managers, adapter, input, overlay | `main.js` hooks | via adapter |

Dependency rule: managers import each other only one way (table rows never
depend on a row they use). `adapter.js` imports no manager logic except
calling public manager APIs. Tests build managers directly with a fake adapter.

## 8. First implementation task (small and testable)

**Task name:** M2-T1 — Framework spine and one test mission.
**Owner:** Chat 10 (Gameplay). **Review:** Chat 6 (running copy hook), Chat 10
checks. **Stage:** Milestone 2, first task.

**Goal.** Prove the full story loop with a debug overlay and one test mission
that wraps the existing STRADA time trial on Passo Sera:

```
story idle -> test mission intro -> STRADA time trial -> pass/fail result
           -> save -> page reload -> resume at the right point
```

No driving, physics, shader, renderer, audio or map change. The test mission is
labelled TEST and is not canon; it is removed from the campaign list when real
missions are wired (or kept behind debug only).

**What is built:**
1. Stories, chapters, missions, dialogue, cinematic, character, transition,
save managers as pure modules with the data shapes in section 3. Data files
for all chapters and missions exist (ids and canon metadata only; gameplay
blocks for Paris/Italy are `null` placeholders). Only PR-01 and the test
mission have playable gameplay blocks.
2. `StradaAdapter` + the six-line hook in `src/main.js` (section 4).
3. `DebugOverlay` on `#campaign`, toggled by F9, enabled when URL has `?debug=1`
   or `staging`. Shows story flags, chapter, mission, manager state, transition
   mode, save key/version and last save result. Buttons: Start test mission,
   Skip intro, Force finish (test only), Retry, Abandon, Reset save.
4. Campaign loading and resume:
   - no save: story IDLE at PR-01 (locked briefing only; no missions playable
     yet except the test mission from the overlay);
   - saved `mission: 'TEST-01'` with `state: 'result'` or `'active'`: resume at
     the result screen or re-enter the test mission at its last checkpoint;
   - saved after success: show next step message (end of M2 data).
5. One test mission `TEST-01 "Test Run"` in `src/campaign/data/test-mission.js`:
   - `gameplay.kind: 'trial'`, `startDistance: 0`, `targetTime: 60` s,
     checkpoints `[]`, `failRules: ['time_over']`, `next: null`,
     `flagsOnSuccess: ['test.done']`.
   - Intro card: two lines (Elias/Nathan test text, clearly marked TEST,
     not canon story) with Skip.
   - Result card: PASS or FAIL, time, Retry / Continue.

**File list (all new unless marked):**

| File | Purpose |
| --- | --- |
| `src/campaign/framework.js` | Build, wire, `tick(dt)`, `onDriveEvent`, debug hooks |
| `src/campaign/adapter.js` | Only STRADA contact: DOM layer, `restart`, `state` read, `blocksSim` flag, audio cues |
| `src/campaign/story.js` | `StoryState` |
| `src/campaign/chapters.js` | `ChapterManager` |
| `src/campaign/missions.js` | `MissionManager` state machine |
| `src/campaign/cinematics.js` | `CinematicManager` (text/letterbox only, pause flag) |
| `src/campaign/characters.js` | `CharacterManager` (cast registry, labels) |
| `src/campaign/dialogue.js` | `DialogueManager` (lines, choices, typewriter state) |
| `src/campaign/transitions.js` | `TransitionsManager` |
| `src/campaign/save.js` | `SaveStore` v1, `migrate`, old-prefs read |
| `src/campaign/input.js` | Key routing for campaign UI |
| `src/campaign/debug-overlay.js` | F9 overlay and test buttons |
| `src/campaign/data/chapters.js` | Four chapters (canon) |
| `src/campaign/data/missions.js` | 22 canon mission records (metadata) + TEST-01 hook |
| `src/campaign/data/characters.js` | 11 canon characters |
| `src/campaign/data/scenes/test.js` | Test intro, result strings, one choice example |
| `src/campaign/data/test-mission.js` | TEST-01 record |
| `src/main.js` (edit, about 6 lines) | Construct campaign, forward `onDriveEvent`, `tick`, `blocksSim` in `still`, suppress old finish page during campaign, expose `app.campaign` |
| `tests/campaign-*.test.mjs` (5 new files) | Node tests, see below |
| `docs/pipeline/OVERDRIVE_FRAMEWORK_ARCHITECTURE.md` | This file; update status line when done |

**Test plan:**

| # | Test | How | Pass condition |
| --- | --- | --- | --- |
| 1 | Story flags and unlock rules | Node (`campaign-story.test.mjs`) | Flags set once; chapter unlock follows PR-01/L-08/PA-06; choice only after IT-05; Ending B canon note recorded; no unknown flag accepted unless in scene data. |
| 2 | Mission state machine | Node (`campaign-missions.test.mjs`) | `IDLE->BRIEFING->ACTIVE->SUCCESS`; fail -> `FAILED` -> retry `ACTIVE` without briefing; abandon -> `IDLE`; skip after 3 fails sets `assisted` and no best time; cannot start out of chapter or during cinematic. |
| 3 | Save v1, round-trip, migration | Node (`campaign-save.test.mjs`) | Snapshot -> JSON -> load equals snapshot; unknown fields dropped; missing fields defaulted; a fake v0->v1 migration runs; corrupt JSON loads defaults and reports error; old key `strada-passo-sera-1` is only read. |
| 4 | Dialogue and choices | Node (`campaign-dialogue.test.mjs`) | Lines advance with Enter; choice waits, flags set, branch lines with `requiresFlag` show and skip correctly; no unknown speaker id; no ending chosen by a dialogue choice. |
| 5 | Cinematics and transitions | Node (`campaign-cinematics.test.mjs`) | `lockControl` pauses sim; skip and finish both fire once and set the same flag; duplicate finish ignored; `blocksSim()` true only in lock/result; drive-and-talk leaves sim running. |
| 6 | Full loop with fake adapter | Node integration test | Scripted fake `finish` event -> result PASS -> save written -> new managers from same JSON resume at result/next; fail -> retry -> finish PASS works twice with no duplicate reward. |
| 7 | Real STRADA loop in browser | Playwright (existing dev tool) on `npm run dev`: open `/?debug=1&test=1`, wait ready, Start test mission, Skip intro, check `app.state.mode === 'trial'` and `app.state.racing === true`; press Force finish; check PASS card and `localStorage['project-overdrive-v1']` has `flags['test.done']` and `mission`; reload page; check result/resume state. | All checks true; old `strada-passo-sera-1` value unchanged before/after. |
| 8 | Driving untouched | Shell check | `git diff --name-only` shows no change in `src/drive.js`, `src/chassis.js`, `src/contact.js`, `src/trial.js`, `src/race.js`, `src/renderer.js`, `src/optics.js`, `src/surface.js`, `src/*.glsl` or `src/route.js`. |
| 9 | Existing suite | `npm test` | All original STRADA tests still pass, plus new campaign tests. |
| 10 | Manual check on Aryan's laptop | Hand, recorded | Game boots to Passo Sera as before; F9 overlay opens; test mission flow completes once; Esc pause still works. |

**How this proves the loop without touching driving or rendering:**
- The test mission only calls the existing public hub path `app.restart(0, 'trial')`.
  STRADA's own `Drive`, `Trial` and `Renderer` do all driving, timing and
  drawing, unchanged. The campaign reads `state.mode`, `state.racing`,
  `state.finished`, `state.timing` and the existing `finish` event.
- The overlay and campaign cards are new DOM nodes outside `#hud` and `#overlay`.
  The only renderer-facing change is the existing `still` flag in the frame
  loop, so a locked intro or result freezes the simulation without a new
  renderer code path.
- Success is visible in three places: the PASS card, the save JSON in
  `localStorage['project-overdrive-v1']`, and the state after a page reload.
- A failure at any step is visible in the debug overlay log and in the Node
  tests. If the loop passes in the browser test, the story layer works; Paris,
  London and UI restyle can be built on it without changing this contract.

**Out of scope for M2-T1:** London/Paris/Italy maps, L-02 10-car race field,
police/heat, tail, delivery, garage UI, camera track playback, character
models, voice, music replacement, real UI art, mobile, save export/import UI
(API only), any change to driving, physics, shaders or the loaders.

**Definition of done:** files exist, test rows 1-10 have recorded results, the
STRADA change is limited to the listed hook lines, and the status line of this
doc is updated to "implemented, test results in <record>".

## 9. Open points for approval

1. Approve this architecture and the test-mission approach (TEST-01 is not
   canon).
2. Confirm dialog keys: Enter/E advance, 1/2 choose, F9 debug overlay, Space
   stays handbrake.
3. Confirm suppression of the old STRADA finish page while a campaign mission
   is active.
4. Confirm the new save key `project-overdrive-v1` and that old STRADA keys are
   never written or deleted.

*Proposal only. No code was written. No STRADA file, Unreal project or map was
changed.*
