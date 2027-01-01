# Technical architecture

How PROJECT OVERDRIVE is built in Roblox. Design target, version 0.1,
2026-12-13. The Build 0.1 prototype exists in `Workspace.Prototypes`: one raycast
car, a test loop, a chase camera, a debug speed HUD and input. It tests part of
section 7 only. The full architecture below is a target, not built.

[ARCHITECTURE.md](ARCHITECTURE.md) describes the studio. This file describes the
game. Read both. The studio rules still apply: no Rojo, one Studio writer at a
time, manual script mirrors, server-owned state.

## 1. Principles

1. **The server owns the truth.** Mission state, checkpoints, race results, money,
   unlocks and saves live on the server. The client displays and asks.
2. **The client owns the feel.** Vehicle physics, camera and input run on the
   client, because a car must respond in one frame. Roblox gives the driver
   network ownership of the car. The server checks the results it cares about.
3. **One job per module.** A service does one thing. A controller does one thing.
   No module reaches into another module's data.
4. **Data over code.** Missions, dialogue, checkpoints and race routes are data
   modules. A designer changes data, not a service.
5. **Small and testable.** Each system has a test case in its task. A system that
   cannot be tested is not ready.
6. **Mobile is the floor.** If it does not run on the target phone, it is not done.
7. **No hidden magic.** No third-party framework, no paid plugin, no code from an
   untrusted source, unless the owner approves it in writing.

## 2. Runtime map

```
                     Server (1 player)
  +--------------------------------------------------+
  | Main (bootstrap)                                 |
  |  PlayerService   SaveService   GarageService     |
  |  VehicleService  RaceService   MissionService    |
  |  PursuitService  DialogueService  CutsceneService|
  +-------------------------+------------------------+
                            |  RemoteEvents (validated)
  +-------------------------+------------------------+
  | Client                  |                        |
  |  InputController   VehicleController   Camera    |
  |  HudController     RaceController     Mission   |
  |  DialogueController  CutsceneController  Audio   |
  +--------------------------------------------------+
                            |
                     Workspace, Lighting,
                     ReplicatedStorage.Shared
```

One player per server. The server does not simulate traffic or pedestrians. It
does simulate the player's car assembly only through Roblox physics ownership
rules, and it reads the car state at a low rate.

## 3. Folder layout

Studio tree, as a proposal:

```
ReplicatedStorage
  Shared
    Config
      Cars
      Missions
      Races
      Dialogue
      Balance
    Net
    Types
    Util
    Vehicle
  Assets
    Animations
    Audio
    Meshes

ServerScriptService
  Main.server.luau
  Services
    PlayerService
    SaveService
    GarageService
    VehicleService
    RaceService
    MissionService
    PursuitService
    DialogueService
    CutsceneService

StarterPlayer.StarterPlayerScripts
  ClientMain.client.luau
  Controllers
    InputController
    VehicleController
    CameraController
    HudController
    RaceController
    MissionController
    DialogueController
    CutsceneController
    AudioController
```

Repo mirror, using the mapping in [ARCHITECTURE.md](ARCHITECTURE.md), section 5:

```
src/server/Main.server.luau
src/server/Services/VehicleService.luau
src/client/ClientMain.client.luau
src/client/Controllers/VehicleController.luau
src/shared/Shared/Config/Cars.luau
src/shared/Shared/Net.luau
src/shared/Shared/Vehicle/Chassis.luau
```

Rule: a module that both sides use goes in `ReplicatedStorage.Shared` and in
`src/shared/Shared/`. A server module goes in `src/server/Services/`. A client
module goes in `src/client/Controllers/`. The file name equals the instance name.
The mirror is manual. The task report names both paths.

## 4. Server services

| Service | Job | Owns | Must not |
| --- | --- | --- | --- |
| `PlayerService` | Join, leave, profile load, respawn | Player state, profile handle | Touch the car physics |
| `SaveService` | Load, save, retry, session lock | DataStore and MemoryStore keys | Save a value the server did not set |
| `GarageService` | Owned cars, parts, setups, purchases | Credits, unlocks | Trust a client price |
| `VehicleService` | Spawn, assign, reset, despawn cars | Car models, seat assignment | Run per-frame physics |
| `RaceService` | Route, order, countdown, position, finish | Race state and times | Accept a client finish |
| `MissionService` | Mission state machine, objectives, flags | Mission state | Read a flag from the client |
| `PursuitService` | Heat, line of sight, spawns, escape | Heat and police units | Simulate more than 8 units |
| `DialogueService` | Lines, choices, barks, subtitles data | Dialogue state | Wait for the client to continue a reward |
| `CutsceneService` | Start, skip, end, control lock | Cutscene state | Grant a reward from a skip |

All services are ModuleScripts. `Main.server.luau` requires them in order:
save, player, garage, vehicle, race, mission, pursuit, dialogue, cutscene.
A service never requires another service at the top of the file if that creates a
cycle. Use an injected table or a small `Services` registry.

## 5. Client controllers

| Controller | Job | Must not |
| --- | --- | --- |
| `InputController` | Read keyboard, gamepad, touch; map to actions | Apply a force itself |
| `VehicleController` | Apply throttle, brake, steer, handbrake, boost to the local car | Set mission state |
| `CameraController` | Chase camera, speed FOV, shake, look back | Move the car |
| `HudController` | Speed, objective, minimap, heat, subtitles | Hold game state |
| `RaceController` | Checkpoint markers, split times, position display | Decide the finish |
| `MissionController` | Objective marker, briefing, fail and result screens | Decide a fail |
| `DialogueController` | Subtitles, speaker, choice buttons, barks | Choose a line |
| `CutsceneController` | Camera track, letterbox, skip prompt | Set a flag |
| `AudioController` | Engine layers, tyres, rain, music, ducking | Play a sound the server did not allow |

The client reads `ReplicatedStorage.Shared` for data. It never requires a server
module. It never writes a value that the server reads as truth.

## 6. Vehicle design

The car is the product. Build it first, before any mission.

**Assembly**
- One invisible collision box, `CanCollide = true`, mass set by the car data.
- A visual body, welded to the box, `CanCollide = false`.
- Four wheel assemblies. Each wheel has a raycast suspension and a visual wheel.
- A `VehicleSeat` for the driver. The seat does not drive the car. It only marks
  the driver and sets network ownership.
- No `HingeConstraint` suspension in the first build. Raycast suspension is more
  stable at high speed and cheaper to tune.

**Simulation**
- `VehicleController` runs on `RunService.Heartbeat`, using the frame delta.
- Each wheel: raycast down, spring force, damper force, grip force, brake force.
- Engine force from a curve: torque falls with speed. A simple 6-speed gear model
  is display-only; the physics uses one continuous force curve.
- Steering angle falls with speed. The handbrake cuts rear grip for a set time.
- Boost adds force for 3 seconds and drains the meter.
- The client applies the forces. Roblox network ownership sends the result to the
  server and to other clients. There are no other players in the campaign.

**Server checks**
- The server confirms the driver is seated in the assigned car.
- The server samples position and speed 4 times a second. A jump over 50 studs in
  one sample, or a speed over the car's cap by 20 percent, logs a warning. It does
  not rubber-band the player in a single-player mission.
- The server owns the checkpoint and the finish. The client cannot report a time.
- A reset request is rate-limited and only works when the car is stuck or flipped.

**Tuning data** lives in `Config/Cars`. One table per car:

```
name, mass, topSpeed, accelCurve, brakeForce, steerAngle,
gripFront, gripRear, suspensionStiffness, suspensionDamping,
boostForce, gearRatios (display), modelName
```

Numbers are tuned by feel in a test place. They are not copied from a real car.

## 7. Race system

- A route is a list of checkpoints: `id`, `cframe`, `radius`, `type` (gate or ring).
- The server creates the route from `Config/Races` when the race starts.
- `Touched` on the checkpoint part is checked on the server. A hit counts only if
  the car is the active race car and the checkpoint is the next one in order.
- The finish is the last checkpoint. The server records the time from the countdown
  end. The client shows the time.
- Position is estimated on the server from checkpoint progress and distance to the
  next checkpoint. It updates 4 times a second. It is a display, not an input.
- A rival AI follows a spline. It has a speed multiplier, a corner skill value and
  a small random error. It is not a pathfinding agent.
- Rival cars are server-owned and non-player. Keep the count at 9. Despawn a rival
  that falls more than 300 studs behind and respawn it at the next checkpoint.
- Contact is allowed by physics. The race does not add a ram force.

## 8. Mission system

A mission is data plus a small state machine.

```
IDLE -> BRIEFING -> ACTIVE -> SUCCESS
                        |-> FAILED -> (retry) ACTIVE
                        |-> ABANDONED -> IDLE
```

Mission data:
```
id, chapter, type, car, startCframe, objectives[], checkpoints[],
failConditions[], dialogue[], flagsOnStart[], flagsOnSuccess[], reward
```

- `MissionService` starts a mission only from `IDLE`, only for the current chapter,
  and only if the player is not in a cutscene.
- Objectives are triggers: reach a zone, follow a target, survive a timer, finish a
  race. The server checks each one.
- Checkpoints are server-side. A retry respawns the car at the last checkpoint and
  resets the mission state to the matching step. It does not replay the briefing.
- A fail sends a reason code and a short text to the client. The client shows the
  fail screen. Only the server can fail a mission.
- A skip after three fails sets the mission to `SUCCESS` with `assisted = true` and
  the normal flags. It does not unlock a best time.

## 9. Pursuit system

- Heat is an integer 0 to 5 on the server, per player.
- Line of sight: a server raycast from each police unit to the car, every 0.25 s,
  max 8 units. A clear ray for 2 s raises heat by one.
- Police units are pooled. Nine models, eight active at most. A unit outside 500
  studs is returned to the pool.
- Roadblocks are pre-placed spawn points on main roads, not generated polygons.
  Each block has a gap. The gap is part of the data.
- The escape meter is server-computed: time out of sight, minus the heat penalty.
  The client shows a bar. It does not decide the escape.
- The helicopter is a visual actor with a spotlight. It does not collide and it
  does not carry police. It marks the player for 30 s at heat 4.
- No police weapon, no player weapon, no damage model for police units. A police
  car can spin and stop, then rejoin.

## 10. Dialogue and cutscenes

**Dialogue**
- Lines are data: `id`, `speaker`, `text`, `duration`, `next`, `choice`.
- `DialogueService` runs the conversation on the server and sends one line at a
  time. The client shows it. A choice sends an index back; the server checks the
  index against the current node.
- Drive-and-talk does not lock input. A line is at most two sentences.
- Barks are short, one-shot lines triggered by a mission event. They do not block.

**Cutscenes**
- `CutsceneService` sets the player's control lock and sends a cue list.
- `CutsceneController` plays the camera track, the letterbox and the audio. It may
  run at its own frame rate. It sends `finished` or `skipped` once.
- The server accepts the first `finished` or `skipped`, sets the cutscene flag, and
  removes the lock. A duplicate message is ignored.
- A cutscene never grants credits. The mission end does that.
- Camera tracks are CFrame arrays with time stamps, stored in `Config`. No free
  camera, no `CameraType.Scriptable` left on after the scene.

## 11. Save data

One profile per player, in `DataStoreService`, store `PlayerProfiles`, key
`u_<userId>`.

```
profile = {
  version = 1,
  chapter = 1,
  mission = "L-02",
  checkpoint = 2,
  credits = 0,
  assisted = {},          -- mission ids skipped after 3 fails
  cars = {
    owned = { ashcroft_gt = true },
    active = "ashcroft_gt",
    setups = { ashcroft_gt = { paint = 3, wheels = 1, body = 0, engine = 1 } },
    presets = {},
  },
  unlocks = {},
  flags = { prologue_done = true },
  stats = { distance = 0, racesWon = 0, crashes = 0, timePlayed = 0 },
  settings = { subtitles = true, textScale = 100, shake = 100, units = "kmh" },
  updatedAt = 0,
}
```

Rules:
- `SaveService` uses `UpdateAsync`, `pcall`, three retries with backoff.
- A session lock in `MemoryStoreService` stops two servers from writing one profile.
  The lock has a token and a time limit. A stale lock is broken after 60 s.
- Autosave every 120 s, at a mission end, and at a checkpoint. Not every frame.
- `game:BindToClose` saves every loaded profile and waits up to 25 s.
- A failed load starts a new profile in memory and shows a warning. It does not
  overwrite the stored profile until a later save succeeds.
- A version field allows a migration. A migration is a task with a test, not a
  silent change.
- `settings` is saved on the server for one reason: Roblox has no local save file.
  The client may change only a whitelisted key.

## 12. Remotes and security

| Remote | Direction | Payload | Server check |
| --- | --- | --- | --- |
| `RequestStart` | client to server | mission id | Chapter unlocked, state `IDLE` |
| `Abandon` | client to server | none | Mission active |
| `EquipCar` | client to server | car id, setup | Owned, valid values |
| `BuyPart` | client to server | car id, part id | Price from server data, enough credits |
| `SetPlate` | client to server | text | Length, allowed characters, text filter |
| `SetSetting` | client to server | key, value | Whitelist, type, range |
| `Choice` | client to server | node id, index | Node active, index valid |
| `CutsceneDone` | client to server | skipped boolean | Cutscene active, first message only |
| `MissionState` | server to client | state, objective, reason | None |
| `RaceState` | server to client | countdown, checkpoint, place | None |
| `PursuitState` | server to client | heat, escape | None |
| `DialogueLine` | server to client | speaker, text, choices | None |
| `Cinematic` | server to client | start, skip allowed, cue | None |

Rules:
- No server-to-client `RemoteFunction`. It can yield forever.
- A token bucket per player per remote: 10 calls a second, burst 20. A call over
  the limit is dropped and logged.
- Any remote that names a world object checks the distance on the server.
- A custom number plate is filtered with `TextService:FilterStringAsync` on the
  server before it is saved or shown.
- The client never sends credits, a finish time, a checkpoint or a story flag.
- The client never sets a `StringValue` that the server reads as truth. Use a
  remote, or a server-set attribute.

## 13. World and streaming

- `Workspace.StreamingEnabled = true`.
- `StreamingTargetRadius`: 2,048 studs on desktop, 1,024 on phone. Test both.
- The road, the checkpoints and the player's car use `ModelStreamingMode.Persistent`
  during a mission. A road that streams out under a fast car is a bug.
- Buildings: visible mesh with `CanCollide = false`, plus a simple invisible
  collision box. Physics never runs on the detail mesh.
- Traffic and pedestrians are client-side visual actors. They collide with the
  player's car on the client. They cannot change mission state. The server does not
  simulate them. This is safe because the server holds one player.
- One district per mission area. Unused districts are unloaded, not hidden.
- Map scale: a condensed city, not a copy. London slice about 5,000 by 5,000 studs.
  Road width 24 to 40 studs.

**Place strategy.** Three options:

| Option | Good | Bad |
| --- | --- | --- |
| A. One place for all chapters | One codebase, one mirror, no teleport | Very large, long load, memory risk |
| B. One place per chapter | Small places, fast load | Three code copies, manual mirror drift |
| C. One place, one chapter region loaded from `ServerStorage` | One codebase, one region in memory | Load spike, streaming edge cases |

Recommendation: **C**, with the vertical slice built in one London place first.
Option C needs a load test in Phase 2 before it is accepted. The owner must approve
the choice. No place exists yet.

## 14. Performance budgets

Starting budgets, to be replaced by a measurement in Phase 2. They are targets,
not measurements.

| Item | Target |
| --- | --- |
| Frame time, desktop | 16.6 ms (60 FPS) |
| Frame time, phone floor | 33 ms (30 FPS) |
| Server script time, 1 player | 3 ms per frame or less |
| Parts, slice total | 25,000 or less |
| Parts, visible at once | 6,000 or less |
| Unique meshes | 300 or less |
| Character triangles, hero body | 12,000 or less |
| Character triangles, supporting body | 8,000 or less |
| Character triangles, background body | 4,000 or less |
| Character and story prop triangles | 500 or less |
| Prop texture | 1,024 px or less |
| Hero car texture | 2,048 px or less |
| Concurrent sounds | 24 or less |
| Shadow lights in view | 4 or less |
| Police units active | 8 or less |
| Traffic cars active | 20 or less |
| Client memory, floor phone | 1.2 GB or less, to confirm |

**Character budget note.** A character number covers the body, the head, every
garment and the shoes. A second garment splits the same number; it is not extra
budget. One hard limit sits outside our own numbers: Roblox splits an uploaded
avatar body into parts with caps of 4,000 triangles for the head, 1,750 for the
torso and 1,248 per arm and per leg, **10,742 in total**. A body above 10,742
triangles cannot go up as a Roblox avatar. So a hero body at 12,000 must be a
**mesh body**: one imported rigged mesh, not an avatar body. The cast today is
parts, not meshes. The build routes are in `docs/blender/CHARACTER_SOURCING_PLAN.md`,
section 5.3 (private studio record, not in this public copy).

Added 2026-12-14 by the Headmaster from that plan, section 11. **GAMEPLAY review is
still needed** before this line stands, per `AGENTS.md` (private studio record,
not in this public copy).

Rules:
- `Lighting.Technology = ShadowMap` for the slice. Test `Future` on desktop only.
- No per-frame loop over every part. Use tags, events and small lists.
- No `while true do task.wait()` in a service. Use `Heartbeat` or a timed loop with
  a stated rate.
- Profile with `MicroProfiler` before and after a change. A speed claim needs a
  number. See `AGENTS.md`, OPTIMISATION (private studio record, not in this public
  copy).

## 15. Audio

- Use the current Roblox audio API: `AudioPlayer`, `AudioEmitter`, `AudioListener`
  and `AudioFader`. Check `get_best_practices` before writing the first line.
- Engine: three loops, crossfaded by RPM, plus a damage layer. One emitter on the
  car. Attach with `Attachment`.
- Tyres: one loop per axle. Slip and surface change the volume and pitch.
- Rain: one loop on the camera, one on the roof. Distance does not matter indoors.
- Music: one player, ducked 6 dB under dialogue with an `AudioFader`.
- Sirens: one emitter per police unit, 3D. Limit the count with the unit pool.
- No sound plays from a client-only source that the server has not allowed for a
  story beat. Cosmetic sounds are free.

## 16. UI

- One `ScreenGui` per screen group: HUD, menus, dialogue, cutscene.
- `UIScale` plus anchor points. Test at 320x568, 768x1024 and 1920x1080.
- Respect the safe area on phones. Use the current inset API. Check the UI skill.
- Text: minimum 24 px at 100 percent on a phone. Subtitles 28 px.
- Colour is never the only signal. Heat has a number and a bar.
- Buttons have a visible pressed state and a 44 px minimum touch target.
- The HUD reads attributes and remote events. It holds no state of its own.
- A screen never blocks input when it is hidden. Set `Enabled = false`, and clear
  the focus.

## 17. Testing

No automated framework in the first build. Test in Studio, by hand, with a written
case list.

1. Studio playtest, `Play` and `Play Here`, one player.
2. Device Emulator: phone, tablet, desktop. Touch and gamepad.
3. `MicroProfiler` capture during a race and during a pursuit.
4. `Stats` panel for network and memory.
5. A rejoin test: leave mid-mission, rejoin, check the checkpoint.
6. A two-session test for the save lock: two Studio clients, one profile. The
   second must wait or fail cleanly.
7. A cutscene skip test, twice in a row, with the flag checked.
8. A fail-and-retry test for every fail state in the mission.

A test result goes in the task report with the case, the expected result and the
actual result. A visual check is not a test result unless it is named as one.

## 18. Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| The car feels wrong | The game fails its first pillar | Build the chassis in Phase 2, before content. Set a kill date. |
| Streaming pop-in at speed | The city breaks the illusion | Persistent road, 2,048 studs, test at top speed |
| Phone frame time | The floor device cannot run it | Budgets, ShadowMap, low-poly props, test every task |
| Manual mirror drift | Studio and repo disagree | Report both paths, review gate, weekly check |
| Save loss | Player trust is gone | `pcall`, retries, session lock, rejoin test |
| Scope | 22 missions is a lot | The slice gate. No Paris work before the slice passes. |
| Real brand or music | Legal and policy risk | Fictional marques, licence record, owner gate |
| Place strategy | A late rebuild | Load test in Phase 2, owner decision |

## 19. What is not built

- No place is selected.
- No script, module, model, UI, sound or animation exists.
- No DataStore, MemoryStore or save schema exists in Studio.
- No car physics exists. No number in section 6 has been tested.
- No remote exists. No rate limit is running.
- No performance number has been measured. The table in section 14 is a target.
- No third-party service is configured.

A task that changes any of these updates this file only after the change is tested.

## 20. Related documents

- [ARCHITECTURE.md](ARCHITECTURE.md): the studio, MCP tools, the lock, the mirror.
- [GAME_DESIGN_DOCUMENT.md](GAME_DESIGN_DOCUMENT.md): the game and the slice.
- [STORY_BIBLE.md](STORY_BIBLE.md), [CHARACTER_BIBLE.md](CHARACTER_BIBLE.md):
  the story and the cast.
- [MISSION_DESIGN.md](MISSION_DESIGN.md): the missions and their tests.
- `ROADMAP.md`: the order of work (private studio record, not in this public copy).
