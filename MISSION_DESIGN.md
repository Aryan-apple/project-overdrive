# Mission design

The mission structure for PROJECT OVERDRIVE. Design target, version 0.1,
2026-12-13. Nothing here is built or tested.

This file covers the campaign, the mission rules, every mission and the vertical
slice. The story lives in [STORY_BIBLE.md](STORY_BIBLE.md). The rules of play live
in [GAME_DESIGN_DOCUMENT.md](GAME_DESIGN_DOCUMENT.md).

## 1. Mission rules

1. Every mission is built around a car. No mission is only a conversation.
2. A story mission is 4 to 10 minutes. A race is 2 to 4 minutes.
3. A mission introduces at most two new mechanics. It uses at least one old one.
4. A mission has at most three checkpoints. A checkpoint is a place, not a timer.
5. A fail is fast and clear. The player sees why, then retries at the checkpoint.
6. No fail from traffic alone. Traffic costs time, not the mission.
7. A mission starts with one screen of briefing: who, where, why, in two lines.
8. A skipped cutscene sets the story flag and starts the mission.
9. A mission can be replayed from chapter select without losing progress.
10. The server owns the mission state, the checkpoints and the completion.
11. No mission needs a mechanic that the slice has not taught.
12. A mission never asks the player to harm a civilian or a police officer.

## 2. Mission types

| Type | Goal | Fail when | First taught |
| --- | --- | --- | --- |
| Story drive | Reach a place, with dialogue | The car is disabled, or the player leaves the area | PR-01 |
| Race | Finish in the target place | Finish below the target | L-02 |
| Delivery | Move a car or a package | The cargo is destroyed, or the timer ends | L-03 |
| Tail | Follow without being seen | Seen three times, or the target escapes | L-06 |
| Escape | Leave the pursuit area | Heat stays at 5 for 20 seconds | L-07 |
| Pursuit | Stop or catch a target | The target escapes | PA-04 |
| Precision | Drive a route without damage | Damage over the limit, or an alarm | PA-02 |
| Heist drive | Enter, take, leave | The alarm reaches full | PA-03 |
| Choice | Decide, then drive the result | The ending mission fails | IT-05 |

## 3. Campaign map

| Chapter | Missions | Play time | New systems | Climax |
| --- | --- | --- | --- | --- |
| Prologue | PR-01 | 5 min | Throttle, brake, steer, crash | The crash |
| 1 London | L-01 to L-08 | 2.5 to 3 h | Race, heat, tail, garage, race rivals | Canary Wharf escape |
| 2 Paris | PA-01 to PA-06 | 2 to 2.5 h | Precision, pursuit, heist, crowds | The atrium fall and the Paris pursuit |
| 3 Italy | IT-01 to IT-06 | 2 to 2.5 h | Cliff roads, convoys, the choice | The coast |
| Endings | IT-06A or IT-06B | 15 min | None | The last drive |

With optional jobs, the campaign is 8 to 12 hours. Without them, 6 to 8 hours.
These are estimates, not promises. Measure after the slice.

## 4. Mission list

| ID | Name | Type | Place | Goal | Fail | New mechanic |
| --- | --- | --- | --- | --- | --- | --- |
| PR-01 | The Last Stunt | Story drive | Docklands film set | Drive the shot, escape the bay | Car disabled | Basics |
| L-01 | Closing Time | Story drive | The Half Light, north London | Drive Nathan home, pass the old set | Leave the area | Night driving |
| L-02 | Nine Drivers | Race | Rail yard and docks | Finish in the top two | Finish third or lower | Race, checkpoints |
| L-03 | The Handover | Delivery | West London to the City | Deliver the car in 4 minutes | Cargo destroyed, time out | Heat 1 |
| L-04 | Garage Rules | Time trial | Daniel's garage | Set a clean lap | Three dirty laps | Customisation |
| L-05 | Dockside | Race and rescue | Docklands | Win, then help Marco | Marco's car is stopped | Rival contact |
| L-06 | The Long Way Round | Tail | Police impound to Camden | Follow the file car unseen | Seen three times | Tail meter |
| L-07 | Canary Wharf | Escape | Canary Wharf | Break line of sight at heat 4 | Stopped for 20 s | Roadblocks, tunnels |
| L-08 | Proof | Story drive | Adrian's yard | Reach the meeting, escape | Car disabled | Chapter climax |
| PA-01 | Crossing | Story drive | Paris ring road | Reach the safe house | Leave the route | Rain, traffic |
| PA-02 | Maison Éternelle | Precision | Hotel to the venue | Tail the case, no damage | Damage limit, alarm | Precision, tight streets |
| PA-03 | The List | Heist drive | Maison Éternelle | Copy the records, escape | Alarm full | Service tunnels |
| PA-04 | Bridges | Pursuit | The Seine | Take the case | Convoy escapes | Bridge pursuit |
| PA-05 | The Relic | Story drive | Paris safe house | Reach the drop, watch the card | Car disabled | No new mechanic |
| PA-06 | The Fall | Escape | Maison Éternelle, Paris | Escape the collapse and the police | Heat 5 for 20 s | Atrium collapse |
| IT-01 | Arrival | Story drive | Naples to the coast | Reach the safe house | Leave the route | Cliff road |
| IT-02 | The Villa | Heist drive | Moretti's villa | Find proof of life, escape | Alarm full | Delivery disguise |
| IT-03 | Amalfi Run | Escape | Amalfi Coast | Outrun Varga's convoy | Stopped for 15 s | Convoy blocks |
| IT-04 | The Offer | Story drive | Coast terrace | Reach the meeting, hear the offer | Leave the area | Decision setup |
| IT-05 | The Relic of St Andrews | Heist drive | Villa vault | Take the Relic and the ledger | Alarm full | Vault timer |
| IT-06A | The Sacrifice | Choice | Coast road | Complete the trade | Ending fail | None |
| IT-06B | The Last Drive | Choice | Coast road | Rescue Isabella | Ending fail | Crew support |

## 5. Detailed missions

### PR-01 — The Last Stunt

**Place.** A film set in the Docklands. Night. Rain.
**Car.** The red coupé from the film. Fixed setup.
**Goal.** Drive the shot, survive the crash, escape the bay.
**Beats.**
1. Elias and Isabella talk beside the car. Two lines each. No control.
2. Control starts. The player drives through the warehouse and stops in the light.
3. The gantry falls early. The crash is scripted. The screen shakes. No injury shown.
4. The player reverses out of the partition and drives through the bay.
5. A scripted near miss with a departing van. The player reaches the gate.
6. Elias sends Isabella away in a taxi. He stays. The police arrive.
**Checkpoints.** Start, after the crash, at the bay exit.
**Fail.** The car is disabled. Retry from the last checkpoint.
**Set piece.** The gantry falls behind the car in slow motion, then the wall breaks.
**Teaches.** Throttle, brake, steer, reverse, reset.
**Duration.** 3 minutes of control, 2 minutes of scene.

### L-01 — Closing Time

**Place.** The Half Light bar, then north London streets.
**Car.** Elias's grey Ashcroft GT. Stock setup.
**Goal.** Drive Nathan home, then drive past the old film set.
**Beats.** The bar. Nathan talks about the race. Elias says no. In the car, Nathan
keeps talking. The player takes a detour. The old set is a building site. Elias
stops for ten seconds. He agrees to look at the race.
**Fail.** The player leaves the route for 20 seconds, or the car is disabled.
**Teaches.** Night driving, the objective marker, the radio.

### L-02 — Nine Drivers

**Place.** A disused rail yard and the dock circuit. Night. Wet.
**Cars.** Ten cars. Elias starts last on the grid.
**Goal.** Finish in the top two. Three laps. 18 checkpoints.
**Rivals.** Marco is the fast one. Two rivals are aggressive. The rest are traffic.
**Beats.** Adrian explains the rules in one screen. The race starts. Marco leads.
The player can pass on the dock straight or the rail-yard chicane. On lap 3, a
rival spins at the tunnel and blocks the inside line. The player must choose the
outside or the handbrake line.
**Fail.** Finish third or lower. Restart the race, not the whole mission.
**Teaches.** Race, checkpoint order, rival contact, handbrake.
**Canon result.** The top two qualify. Marco wins if the player does not. The
dialogue adapts to the finish: "first pick" for a win, "second pick" for second
place. The story needs Elias in the crew, not a fixed lap time.

### L-07 — Canary Wharf

**Place.** Canary Wharf towers, underground service road, tunnels.
**Goal.** Break line of sight at heat 4 and reach Adrian's yard.
**Beats.** The job is a simple delivery. A police unit sees the car at a checkpoint.
Heat rises. A roadblock appears at the tower entrance with a gap on the left.
The player can take the underground road or the surface road. The tunnel breaks
line of sight for four seconds. The escape meter fills.
**Fail.** Stopped for 20 seconds, or heat 5 for 20 seconds.
**Set piece.** The car leaves the tunnel into the rain as the helicopter light
passes over the roof. The light does not follow into the underground road.
**Teaches.** Heat, roadblocks, line of sight, the escape meter.

### PA-06 — The Fall

**Place.** Maison Éternelle, then the Seine and the Paris ring road.
**Goal.** Escape the atrium collapse, then the police.
**Beats.** The swap is done. The alarm is silent. Lucien sees the decoy and orders
the collapse. The glass roof fails in a line, away from the guests. The crew runs
to the garage. The player drives out as the atrium falls behind the car.
The police close the bridges. The player takes the lower quay road. A police car
spins at the tunnel. The player reaches the ring road.
**Fail.** Heat 5 for 20 seconds, or the car is disabled.
**Note.** No guest is shown hurt. The camera stays on the crew and the falling glass.
**Set piece.** The glass falls in sheets behind the car, lit by the event lights.

### IT-04 — The Offer

**Place.** A terrace above the sea, then the coast road.
**Goal.** Reach the meeting, hear the offer, return to the crew.
**Beats.** Elias drives alone. Isabella's recorded voice plays once. Moretti is on
the terrace with two men and a tablet. He shows the live camera. He names the price.
The player can ask three questions, one at a time: "Where is she?", "Why me?",
"What happens to the crew?" Moretti answers each with a half truth.
No choice is made here. The choice is at the end of IT-05.
**Fail.** The player leaves the meeting area before the offer ends.
**Teaches.** Nothing new. This is a story mission with a car.

### IT-06A — The Sacrifice

**Goal.** Complete the trade.
**Beats.**
1. Elias drives the Relic to the exchange.
2. He gives the crew's location. The crew is ambushed off screen.
3. He finds Nathan's leak in Moretti's file. He says nothing.
4. Isabella is released at dawn.
5. Elias blocks the road with the car. Isabella drives away.
**Fail.** The car is disabled before Isabella is clear. Retry at step 3.
**Ending.** No victory screen. A short credit roll over the empty road.

### IT-06B — The Last Drive

**Goal.** Rescue Isabella and escape the coast.
**Beats.**
1. Elias tells the crew. Nathan confesses and gives the house location.
2. The crew splits: Sophie opens the cordon, Daniel blocks the road, Marco draws
   the convoy, Nathan holds the last junction.
3. The player drives to the house, picks up Isabella, and drives to the coast.
4. Moretti's car follows. A short pursuit on the cliff road. The player must stay
   on the road, not stop.
5. The police close in on Moretti. The player drives through.
6. The sunset drive. No fail after the bridge.
**Fail.** The car leaves the road, or Moretti stops the player for 15 seconds.
**Ending.** Warm. The player keeps control of the car during the last line.

## 6. The vertical slice

**Contents.** PR-01, L-01, L-02, the garage and one short cutscene. One London
district, about 5,000 by 5,000 studs. One car with three setups.

**Why these three.** They teach the loop: story, drive, race. They show the tone,
the car and the city. They do not need Paris, the police system or the full cast.

**Slice mission order.**
1. PR-01, cut to 3 minutes of control. No taxi ending. End on the police lights.
2. L-01, full. The bar is a small interior. The drive is 2 minutes.
3. L-02, full. 10 cars, 3 laps, 18 checkpoints.
4. Garage: paint and wheels. One time trial to test the setup.

**Slice exit tests.**
1. A new player finishes L-02 on a phone without help.
2. The race can be restarted in two clicks, from any state.
3. The player can skip both cutscenes and still reach L-02.
4. A save at L-02 resumes at L-02 after a rejoin.
5. 30 FPS minimum on the target phone during the race.
6. No soft lock after five retries.

## 7. Side activities (later)

| Activity | Count | Reward | Unlock |
| --- | --- | --- | --- |
| Street race | 6 | Credits, a wheel set | After L-02 |
| Delivery job | 4 | Credits, a paint | After L-03 |
| Time trial | 3 | Credits, an engine tier | After L-04 |
| Photo spot | 6 | A garage poster | After PA-01 |

Side activities are not required for the story. They never block a mission.
They are not on the map until the player finishes the mission that unlocks them.

## 8. Pacing

```
Tension
  ^
  |        L-07        PA-06                 IT-06
  |       /    \      /     \              /
  |  L-02      L-08  PA-04   PA-05   IT-03  IT-05
  | /    \    /   \ /    \  /    \  /    \ /
  |/      L-05    PA-01  PA-02  IT-01  IT-04
  +--------------------------------------------> time
   Prologue   London        Paris        Italy
```

Rules:
- After a climax, one calm mission. L-08 is followed by PA-01. PA-06 is followed
  by IT-01.
- A new mechanic is taught in a calm mission, then used under pressure.
- The choice at the end of IT-05 is the only branch. Do not add a second branch.

## 9. Test cases for every mission

Each mission task in `docs/tasks/` must list these cases in its definition of done.

1. Start the mission from a clean save. It loads in under 10 seconds.
2. Reach the goal. The result screen shows the correct time and place.
3. Trigger each fail state. The reason is clear and correct.
4. Retry at each checkpoint. The car, the route and the state reset.
5. Quit during the mission and rejoin. The last checkpoint is restored.
6. Complete the mission twice. No duplicate reward and no stuck flag.
7. Skip every cutscene. The mission still starts and the flags still set.
8. Play on phone, gamepad and keyboard. Every control works.
9. Check the HUD at 100 and 150 percent text scale.
10. Check the mission at heat 0 and at its scripted heat.

A mission is not `DONE` until its cases have results in the completion report.

## 10. Open mission questions

| Question | Default until decided |
| --- | --- |
| Does L-02 force a second place, or accept a win? | Accept a win. Dialogue calls it "first pick". |
| Do police chase during races? | No. Races are closed routes. |
| Can the player use any owned car in a story mission? | No. Story missions fix the car. |
| Are there on-foot sections? | No, in the first build. |
| Is there a fail screen, or an instant retry? | Fail screen with one button. |
| Can a mission be skipped? | Yes, after three fails, on story missions only. |
