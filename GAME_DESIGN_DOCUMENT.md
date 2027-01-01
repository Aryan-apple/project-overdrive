# Game design document

PROJECT OVERDRIVE. Design target, version 0.1, 2026-12-13.

This file says what the game should be. The Build 0.1 prototype tests a small part
of the driving design. The rest is a design target. A feature is real only when a
task report shows a test.

Owner: HEADMASTER. Read with [STORY_BIBLE.md](STORY_BIBLE.md),
[CHARACTER_BIBLE.md](CHARACTER_BIBLE.md), [MISSION_DESIGN.md](MISSION_DESIGN.md),
[TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) and the studio roadmap
`ROADMAP.md` (private studio record, not in this public copy).

## 1. The game in one line

A cinematic crime story about a disgraced stunt driver who races through London,
Paris and Italy to find the woman he lost.

## 2. Pillars

1. **Driving first.** Every mission is built around a car. The car must feel good
   before any story is added.
2. **Cinematic, not realistic.** Style, camera and sound create the film feeling.
   The physics stay readable and forgiving.
3. **A story you can follow.** Clear goals, clear enemies, clear stakes. No twist
   that needs a second document to understand.
4. **Three cities as characters.** London is grey and wet. Paris is gold and cold.
   Italy is warm and dangerous.
5. **Cars you make your own.** Customisation changes how the car looks and how it
   drives. It is earned in play, never bought with Robux.

## 3. Player fantasy

"You are the best driver in the room. You stay calm while the city falls apart.
You get the crew out, and you get one step closer to her."

The player should feel:
- fast, in control and slightly too close to the wall;
- clever, because a clean line beats a fast car;
- loyal, because the crew depends on the next decision;
- hunted, when the police heat rises.

## 4. Audience and platform

| Item | Decision |
| --- | --- |
| Platform | Roblox, first release |
| Devices | Phone, tablet, desktop, console. Phone is the floor. |
| Players per server | 1 for the campaign. The story is single player. |
| Age range | 13 and up. Cars, crime fiction, mild threat. |
| Session length | 10 to 20 minutes per mission. 8 to 12 hours for the campaign with optional jobs. |
| Future platform | Unreal Engine 5. Not in scope. Read this file as engine-neutral. |

The single-player choice keeps the cinematic timing clean and the network cost low.
It also lowers the value of cheating, because there is no competitive leaderboard.

## 5. Scope

**Must have for the first release**
- One car that feels good to drive, on keyboard, gamepad and touch.
- A condensed London map with a garage, a race route and a pursuit route.
- A race system, a mission system, a save system and a minimal HUD.
- The prologue and the London chapter.
- Three to five minutes of authored cutscene in the whole campaign.
- English text. No voice acting in the first build.

**Later, after the vertical slice passes**
- Paris and Italy.
- Vehicle customisation beyond paint and wheels.
- Police pursuit with roadblocks and air support.
- Two endings and the chapter select screen.
- More cars, more missions, more dialogue.

**Out of scope**
- Multiplayer, co-op, shared servers and leaderboards.
- An open world with free roaming between missions.
- A realistic driving simulator, tyre temperatures, fuel or manual gearboxes.
- On-foot shooting. Action is driving, chasing and escaping.
- Robux spending, paid currency, loot boxes, battle passes and ads.
- A mobile-specific separate build.
- The Unreal version.

## 6. Core loop

```
Choose a mission
      |
      v
Garage: pick the car, check the setup
      |
      v
Briefing: who, where, why  (30 seconds or less)
      |
      v
Drive: race, follow, deliver, escape, or survive a set piece
      |
      v
Result: pass or retry at the last checkpoint
      |
      v
Story beat: dialogue, a clue, a new problem
      |
      +--> next mission
```

The loop must work in 90 seconds: menu, garage, briefing, driving.
No long walks, no loading screen between the garage and the road.

## 7. Driving

### 7.1 Feel

Arcade handling with weight. The car grips until the player asks for a slide.
The rear steps out on the handbrake and comes back with a small counter-steer.
The car is easy to start and hard to master.

Rules:
- Top speed on a clear road: about 190 km/h for the starter car, 260 km/h for
  the best car. Displayed speed is in km/h by default, with a mph option.
- 0 to 100 km/h in 4 to 7 seconds, by car class.
- A crash slows the car and changes the body. It does not stop the mission,
  unless the mission says so.
- The car never flips without a way back. A reset control returns the car to the
  road, after a two-second penalty.
- Traffic is dense enough to matter and light enough to read. Traffic brakes for
  the player. It does not swerve into the player on purpose.
- Pedestrians are not targets. They stay behind barriers or move away. A car
  cannot hit a pedestrian. This is a design rule and a policy rule.
- Rain changes grip by about 10 percent. It is a visual and audio event first.

### 7.2 Handling presets

| Preset | Grip | Counter-steer assist | Police pressure | For |
| --- | --- | --- | --- | --- |
| Cinematic | High | Strong | Low | New players, story first |
| Standard | Medium | Light | Medium | Default |
| Expert | Low | None | High | Players who want the slide |

The preset changes assists, not the story. A player can change it at any time.

### 7.3 Speed and scale

The maps are condensed, not 1:1. A real London block is too long for a 6-minute
mission. One map unit is one Roblox stud. Road widths are 24 to 40 studs.
The London slice is about 5,000 by 5,000 studs. The full chapter is about twice
that, and it streams.

### 7.4 Damage

Three levels: clean, marked, heavy.
- Clean: full performance.
- Marked: lights broken, body bent, top speed down 5 percent, engine sound rougher.
- Heavy: smoke, top speed down 25 percent, steering pulls. The car still drives.

The car is repaired free at the garage between missions. There is no repair cost,
because there is no economy that needs a sink.

### 7.5 Boost

Boost is earned, not bought. Clean driving, near misses and long drifts fill a
meter. A full meter gives about three seconds of extra acceleration.
Boost does not make the car invincible. It does not refill during a cutscene.

## 8. Customisation and garage

The garage is a menu and a physical place. The player can walk around it, but the
car is always one click away.

| Layer | Options | Effect |
| --- | --- | --- |
| Paint | 12 colours, 3 finishes: gloss, matte, worn | Looks only |
| Wheels | 6 sets | Grip and weight, small |
| Body | 3 kits per car: street, rally, track | Downforce and drag, small |
| Engine | 3 tiers | Acceleration and top speed |
| Suspension | 3 tiers | Grip and landing |
| Plate | 3 to 8 characters | Filtered text. Server checks it. |

Rules:
- Every part is unlocked by play: missions, race wins, optional jobs.
- No part is sold for Robux. There is no premium currency.
- A setup can be saved as one of three presets per car.
- The car in a cutscene uses the current setup. A story car, such as the finale
  grand tourer, uses a fixed setup.

## 9. Racing and checkpoints

- A race is a route of 12 to 24 checkpoints, run once, not laps, unless the
  mission says laps.
- Checkpoints are gates or rings. A gate must be passed in order. A ring ignores
  height within a small range.
- The server owns the order, the count and the finish. The client shows the
  marker, the split time and the position.
- A missed checkpoint shows a "turn back" prompt. It does not fail the race until
  the player passes the next gate.
- Rivals use a simple racing line with small mistakes. They are not perfect.
  Rubber-banding is allowed within 8 percent, and it must be invisible.
- Contact with a rival is allowed. Ramming a rival off a bridge is not. The
  physics make a hard push slow both cars.
- A race can be restarted from the pause menu in two clicks.

## 10. Police pursuit

The police are a pressure system, not a combat system. The player escapes. The
player does not fight the police.

**Heat levels**

| Level | Name | Response |
| --- | --- | --- |
| 0 | Clear | No units |
| 1 | Noticed | One patrol car, follows |
| 2 | Pursuit | Two cars, tries to box |
| 3 | Coordinated | Three cars, roadblock on a main road |
| 4 | Lockdown | Four cars, helicopter, tighter blocks |
| 5 | City-wide | Maximum pressure, escape window closes |

Rules:
- Heat rises when a police unit has line of sight for two seconds, or when the
  player hits a police car.
- Heat falls when the player breaks line of sight and stays out of sight. The
  cooldown is 8 seconds per level at levels 1 to 3, 15 seconds at 4 and 5.
- The escape meter is always visible at heat 2 and above.
- A roadblock has a gap. The gap is on the racing line or one street away.
- The helicopter marks the player but does not stop the car. It leaves after 30
  seconds at heat 4.
- Police cars are not destroyed. They spin, stop and rejoin.
- No weapons, no shooting, no ramming pedestrians.
- A mission can start at a fixed heat level. Story heat does not carry into the
  garage or the next mission unless the mission says so.

## 11. Missions

Mission types:

| Type | Goal | Fail when |
| --- | --- | --- |
| Race | Finish first or in the top three | Finish below the target place |
| Delivery | Move a car or a package without damage | The cargo is destroyed, or the timer ends |
| Tail | Follow a target without being seen | The target sees the player three times |
| Escape | Leave the pursuit area | Heat stays at 5 for 20 seconds, or the car is stopped |
| Pursuit | Catch or stop a target car | The target escapes |
| Infiltration | Drive into a place and out again | Alarm rises to full |
| Time trial | Beat a target time | The timer ends |
| Story scene | Reach a marker, trigger a scene | The player leaves the area |

Rules:
- A story mission is 4 to 10 minutes. A race is 2 to 4 minutes.
- Each mission introduces at most two new mechanics.
- Each mission has at most three checkpoints. A retry is fast and cheap.
- A mission never fails because of traffic alone. Traffic can cost time.
- A cutscene can be skipped. A skipped cutscene still sets the story flag.
- The mission brief is one screen. No paragraph longer than two lines.
- A mission can end in a chase, but the next mission starts calm.

## 12. Story delivery

Three channels, in this order of importance:

1. **Drive-and-talk.** Two people in a car, the player drives, the dialogue plays.
   This is the main channel. It keeps the player in the car.
2. **Cutscene.** Used for a location change, a betrayal, a death, a chapter end.
   Total target: 20 to 25 minutes in the whole campaign.
3. **Radio and phone.** Used for objectives, police chatter and a voice the player
   cannot see. Cheap, flexible and good for tension.

Rules:
- No dialogue line is longer than two sentences while the player drives.
- A subtitle is on screen for at least 1.5 seconds, and it can be read at 60 km/h.
- The player never loses control for more than 4 seconds outside a cutscene.
- A story flag is set by the server, not by the subtitle.

## 13. Camera and cinematics

**Driving camera**
- Chase camera with a spring arm. It pulls back with speed and looks into the turn.
- FOV moves from 70 to 85 degrees with speed. The player can turn this off.
- Camera shake is small. It grows on impacts, not on engine speed.
- The camera never enters a wall. It shortens the arm and then lifts.
- A look-back control shows the road behind.
- Cockpit view is not in the first build. It needs a full interior per car.

**Cutscenes**
- The camera follows an authored track. It does not use free look.
- Letterbox bars show only during a cutscene. Skip prompt after 3 seconds.
- Slow motion is used at most twice per chapter.
- A cutscene ends on a playable frame, not a fade to black, where possible.
- Every cutscene can be replayed from the chapter menu later.

## 14. HUD and menus

**HUD, minimal**
- Speed and gear, bottom right. The gear is a display, not a manual control.
- Objective, top left: one line, one arrow or one distance.
- Minimap, bottom left: route line, police, target. It can be turned off.
- Heat and escape meter, top right. Hidden at heat 0.
- Boost meter, around the speedometer.
- Subtitles, bottom centre. Speaker name in a small caps label.

**Screens**
- Main menu: continue, chapters, garage, settings, credits.
- Chapter select: three chapters, mission list, best time.
- Garage: car, setup, paint, parts, save preset.
- Pause: resume, restart checkpoint, restart mission, settings, quit to menu.
- Result: pass or fail, time, checkpoints, retry, continue.
- Settings: audio, display, controls, accessibility, language.

The HUD hides during a cutscene and during photo mode, if photo mode is added.

## 15. Audio

- Engine: layered loops for low, mid and high revs, plus a damage layer.
- Tyres: squeal on slip, gravel on dirt, rain hiss on the road.
- World: rain, thunder, traffic, crowds, distant sirens, dock machinery.
- Police: siren with distance and direction. Radio chatter is fictional and short.
- Music: original score or licensed tracks. No licensed track is added without the
  owner's written approval and a licence record.
- Mix rule: the engine and the dialogue are never masked. Duck the music by 6 dB
  under dialogue.

## 16. Controls

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Accelerate | W | Right trigger | Right pedal |
| Brake, reverse | S | Left trigger | Left pedal |
| Steer | A and D | Left stick | Steering pad |
| Handbrake | Space | Right bumper | Handbrake button |
| Boost | Left Shift | A or Cross | Boost button |
| Look back | C | Right stick press | Camera drag |
| Reset car | R | D-pad down | Reset button |
| Horn | H | Left stick press | Horn button |
| Pause | Escape | Start | Pause icon |

Touch controls scale with the screen. The player can move the buttons in settings.
Keyboard keys can be remapped on desktop.

## 17. Difficulty and accessibility

Difficulty changes assists and police pressure. It never changes the story, the
mission list or the reward.

Accessibility, in the first build:
- Subtitles on by default. Size, background and speaker colour options.
- Colourblind-safe palette. No meaning carried by colour alone.
- Camera shake slider, from off to full.
- Motion blur toggle, default off.
- Steering assist for touch, from off to strong.
- Hold or toggle for accelerate and brake.
- Text scale at 100, 125 and 150 percent.
- A "skip after three fails" option on story missions. It marks the mission as
  assisted in the save file, not as a failure.
- No flashing above 3 Hz. No rapid full-screen cuts.

## 18. Progression and saves

- Progress is linear: prologue, London, Paris, Italy.
- A mission unlocks the next mission. A chapter unlocks the next chapter.
- Credits are earned from missions and optional jobs. They buy parts. They cannot
  be bought with Robux.
- The save holds the chapter, the mission, the last checkpoint, the cars, the
  setups, the flags and the stats.
- One save per player. No manual slots in the first build.
- Autosave at a mission end and at a checkpoint. A save failure shows a warning
  and keeps the session data in memory.
- A mission can be replayed from chapter select. Replay does not remove progress.

See [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md), section 11, for the
save schema.

## 19. The vertical slice

The first playable build. One district of London, not the whole city.

Contents:
- One car with three setups: stock, street, race.
- The prologue, cut down to a 3-minute playable scene.
- `L-01 Closing Time`: the bar, Nathan, the first drive.
- `L-02 Nine Drivers`: the qualification race, 10 drivers, 3 laps of a short route.
- The garage, with paint and wheels only.
- One cutscene: the prologue crash, shown as a controlled flashback.
- The HUD, the pause menu, the result screen and the save.
- Rain, one time of day, one radio station.

Not in the slice: Paris, Italy, free roam, pursuit at heat 4 and 5, engine swaps,
the full story, voice acting.

**Exit tests for the slice**
1. A new player finishes the race without help, on a phone, in under 5 minutes.
2. The car feels good for 5 minutes with no mission. Testers want to drive again.
3. 30 FPS minimum on a mid-range phone, 60 FPS target on desktop.
4. The cutscene plays, skips and returns control cleanly, twice in a row.
5. A save and reload keeps the mission state, the credits and the car setup.
6. No soft lock after five retries of the same mission.
7. Ten testers can say what the story is about after 15 minutes.

A failed test is a task, not an opinion.

## 20. Content rules

- All people, companies, gangs and agencies in the game are fictional.
- The Meridian Front is fictional. It has no real-world ideology, no real-world
  link and no operational detail. See [STORY_BIBLE.md](STORY_BIBLE.md), section 9.
- No real person, no real criminal case and no real organisation is depicted.
- No instructions for a crime, a weapon or an explosive.
- No graphic violence, no blood, no dismemberment, no torture.
- No harm to civilians. No option to target a pedestrian.
- No real brand names or logos on cars, clothes or signs until the owner approves
  them in writing. The default is a fictional marque.
- No licensed music without a licence record.
- No gambling, no loot boxes, no paid random items.
- No Robux spend by an agent, and no automatic paid generation.

## 21. Open design questions

| Question | Owner decision needed | Default until then |
| --- | --- | --- |
| Which place do we build in? | Yes | None. No writes. |
| One place for the campaign, or one per chapter? | Yes | One place for the slice only |
| Real car brands, or fictional marques? | Yes | Fictional |
| Voice acting in the first release? | Yes | Text only |
| Is the prologue playable or a cutscene? | No, design call | Playable, 3 minutes |
| Target phone model for the 30 FPS floor? | Yes | Mid-range Android from 2023 |
| On-foot sections at all? | No, design call | No, in the first build |
| Photo mode? | No, later | Not in scope |

## 22. Related documents

- [STORY_BIBLE.md](STORY_BIBLE.md): plot, timeline, twists, endings.
- [CHARACTER_BIBLE.md](CHARACTER_BIBLE.md): the cast and their voices.
- [MISSION_DESIGN.md](MISSION_DESIGN.md): every mission and its fail states.
- [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md): how it is built.
- `ROADMAP.md`: the order of work (private studio record, not in this public copy).
- `AGENTS.md`: who owns which part (private studio record, not in this public copy).
