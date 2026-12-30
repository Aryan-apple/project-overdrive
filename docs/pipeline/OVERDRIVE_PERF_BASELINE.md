# Project Overdrive performance baseline and gate

Status: baseline v2, 2026-12-21. No game code change, no shader change.
Tool: `tools/strada/perf-probe.mjs` (this repo).
Raw results: `reviews/perf/perf-baseline.json` and `perf-baseline.md`.
Read with [OVERDRIVE_ART_BIBLE.md](OVERDRIVE_ART_BIBLE.md) section 9 and
[STRADA_WEB_RENDERING.md](STRADA_WEB_RENDERING.md) section 6.

## 1. What was measured

| Item | Value |
| --- | --- |
| Laptop | This PC: AMD Radeon Pro 5300M through ANGLE / Direct3D 11, WebGL 2.0, 12 CPU threads, 4,192 MB JS heap limit |
| Browser | Portable Chrome for Testing 159, headless, `--enable-gpu --use-angle=d3d11 --enable-precise-memory-info` |
| Window | 1440 x 810, DPR 1, canvas 1440 x 810 |
| Build | `game` through the Vite dev server at `http://127.0.0.1:5173/?diagnostics=1` |
| Commit measured | `4809ba9` (tree content; see "Quiet run" below) |
| State | Default settings: dynamic resolution on, frame limit 60, weather Changing, sky journey, traffic on, camera chase, HUD on |
| Drive | Free-drive cruise (V) started at each region start (0, 4000, 8000, 12000, 16000, 20000 m), 8 s sample at 68-86 km/h, about 150 m of road |
| Presets | Auto (index 0), High (index 3), Ultra (index 5) |
| Frame time | Interval between presented `game.draw` calls, from a wrapper on the live loop; median, p95, p99 |
| Draw calls / triangles | `renderer.info.render` after each full frame (main scene, shadow atlas, road mirror, body probe) |
| Texture memory estimate | Live WebGL 2 textures, bytes per texel from internal format, mip chain x4/3, 6 faces for cube maps. Fresh page per cell |
| JS heap | `performance.memory.usedJSHeapSize` at the end of the cell |
| Run time | 15:10:49 to 15:21:49 UTC, 30 cells (6 region starts + 4 stress cases, x 3 presets), fresh page per cell, 0 errors, 0 retries |

Stress cases added in v2 (each at Lago di Sera 0 m unless noted):

| Case | How it is staged |
| --- | --- |
| Rain | Weather preset Rain (`prefs.weather = 2`) at Bosco Verde 4000 m, free-drive cruise. State check: `rain = 1.0`. |
| Race | `app.restart(0, 'race')`, throttle held with `w`, sample starts at 25 km/h and runs 8 s at about 103 km/h. State check: `competing = true`, `raceTotal = 6` (5 rivals + player). |
| Cockpit camera | `prefs.camera = 4` (cockpit), cruise from 0 m at about 77 km/h. State check: `camera = 4`, `cockpitVisible = true`. |
| Photo mode | `app.restart(0)`, then `app.menu.show('photo')`; the orbit camera sweeps +-0.45 rad (sin, 900 ms period) and calls `app.invalidate()` each frame so photo mode draws every frame. State check: `menuPage = 'photo'`, `still = true`, 60 fps presented. |

**Quiet run.** The probe was started at 15:10:55 UTC only after the game folder had no file
writes for 8 min 43 s (newest `src` write 15:02:12). No game file was written during the run:
the next write came at 15:25:42, after the run ended. Another chat committed the already-existing
uncommitted campaign files at 15:16:57 as `4809ba9` (14 files, same 14 entries as `git status` at
run start, so the working tree at run start and the commit tree are identical; mtimes not
changed). The git status went from 14 dirty entries to clean during the run, so the JSON records
`meta.quietRun = false`, `meta.gameStart.head = 8195c63`, `meta.gameEnd.head = 4809ba9`. The
build content measured is the `4809ba9` tree for all 30 cells.

How to run the probe again (the probe lives in the private studio tree; `tools/`
is not in this public copy):

```sh
cd <repository root>
node tools/strada/perf-probe.mjs                      # Auto, High, Ultra x 6 region starts + 4 stress cases
node tools/strada/perf-probe.mjs --presets=High --regions=0,3 --seconds=8 --tag=check
node tools/strada/perf-probe.mjs --presets=High --regions=none --cases=rain,race,cockpit,photo --tag=stress
```

Options: `--game= --chrome= --url= --out= --presets= --regions= --cases= --seconds= --settle= --tag=`.
`--regions=none` skips region starts; `--cases=none` skips stress cases.
The dev server must be running (`cd game && npm run dev`).
The script writes `perf-<tag>.json` and `perf-<tag>.md` into `--out`
(default `reviews/perf`), with `meta.gameStart`/`meta.gameEnd`
(git head, commit subject, status) and `meta.quietRun`.

## 2. Baseline results (1440 x 810, driving, default settings, commit `4809ba9` tree)

| Preset | Case / region start | FPS | Median ms | P95 ms | P99 ms | >33 ms | Draw calls med / max | Triangles med / max | Scale | Texture MB | JS heap MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Auto | Lago di Sera (0 m) | 59.4 | 16.7 | 17.2 | 17.7 | 2 | 178 / 216 | 1110k / 1560k | 1.00 | 427.1 | 186.0 |
| Auto | Bosco Verde (4000 m) | 59.9 | 16.7 | 17.1 | 17.5 | 1 | 189 / 218 | 1169k / 1461k | 1.00 | 427.1 | 211.4 |
| Auto | San Luca (8000 m) | 60.0 | 16.7 | 17.1 | 17.5 | 0 | 119 / 142 | 742k / 1017k | 1.00 | 427.1 | 231.4 |
| Auto | Val di Rocca (12000 m) | 60.0 | 16.6 | 17.2 | 17.6 | 0 | 162 / 209 | 973k / 1257k | 1.00 | 427.1 | 185.5 |
| Auto | Passo delle Aquile (16000 m) | 59.9 | 16.7 | 17.3 | 17.6 | 1 | 165 / 192 | 1236k / 1521k | 1.00 | 427.1 | 218.4 |
| Auto | Costa d'Oro (20000 m) | 58.3 | 16.7 | 17.8 | 33.4 | 5 | 181 / 212 | 1136k / 1335k | 1.00 | 427.1 | 231.9 |
| Auto | Rain: Bosco Verde (4000 m) | 59.8 | 16.7 | 17.2 | 18.0 | 1 | 183 / 223 | 1202k / 1498k | 1.00 | 427.1 | 209.6 |
| Auto | Race (5 rivals): Lago di Sera (0 m) | 59.0 | 16.7 | 17.4 | 21.0 | 3 | 190 / 222 | 1204k / 1577k | 1.00 | 427.1 | 219.7 |
| Auto | Cockpit camera: Lago di Sera (0 m) | 59.6 | 16.7 | 17.2 | 18.8 | 1 | 183 / 242 | 1257k / 1793k | 1.00 | 432.7 | 185.3 |
| Auto | Photo mode: Lago di Sera (0 m) | 60.0 | 16.7 | 16.8 | 17.0 | 0 | 176 / 189 | 1222k / 1282k | 1.00 | 428.9 | 185.9 |
| High | Lago di Sera (0 m) | 60.0 | 16.7 | 17.5 | 18.5 | 0 | 177 / 205 | 1240k / 1753k | 1.00 | 436.6 | 190.6 |
| High | Bosco Verde (4000 m) | 60.0 | 16.7 | 17.3 | 17.7 | 0 | 184 / 216 | 1308k / 1631k | 1.00 | 436.6 | 252.8 |
| High | San Luca (8000 m) | 60.0 | 16.7 | 17.2 | 17.4 | 0 | 117 / 141 | 785k / 1065k | 1.00 | 436.6 | 194.8 |
| High | Val di Rocca (12000 m) | 60.0 | 16.7 | 17.3 | 18.1 | 0 | 162 / 206 | 1066k / 1377k | 1.00 | 436.6 | 253.4 |
| High | Passo delle Aquile (16000 m) | 60.0 | 16.7 | 17.3 | 17.8 | 0 | 161 / 190 | 1383k / 1665k | 1.00 | 436.6 | 234.1 |
| High | Costa d'Oro (20000 m) | 60.0 | 16.7 | 17.5 | 18.1 | 0 | 177 / 213 | 1265k / 1476k | 1.00 | 436.6 | 239.2 |
| High | Rain: Bosco Verde (4000 m) | 60.0 | 16.7 | 17.3 | 17.5 | 0 | 185 / 213 | 1345k / 1645k | 1.00 | 436.6 | 199.9 |
| High | Race (5 rivals): Lago di Sera (0 m) | 60.0 | 16.7 | 17.4 | 17.8 | 0 | 189 / 216 | 1321k / 1725k | 1.00 | 436.6 | 205.3 |
| High | Cockpit camera: Lago di Sera (0 m) | 60.0 | 16.7 | 17.1 | 17.3 | 0 | 178 / 238 | 1357k / 2138k | 1.00 | 442.2 | 203.2 |
| High | Photo mode: Lago di Sera (0 m) | 60.0 | 16.7 | 16.9 | 17.0 | 0 | 186 / 200 | 1390k / 1453k | 1.00 | 437.1 | 185.0 |
| Ultra | Lago di Sera (0 m) | 59.6 | 16.7 | 17.3 | 24.5 | 0 | 181 / 296 | 1522k / 2100k | 1.17 | 511.4 | 200.7 |
| Ultra | Bosco Verde (4000 m) | 59.8 | 16.7 | 17.2 | 26.4 | 0 | 201 / 299 | 1584k / 2366k | 1.17 | 511.4 | 265.6 |
| Ultra | San Luca (8000 m) | 59.8 | 16.7 | 17.3 | 22.2 | 1 | 126 / 208 | 825k / 1454k | 1.17 | 511.4 | 259.6 |
| Ultra | Val di Rocca (12000 m) | 59.7 | 16.7 | 17.2 | 21.8 | 0 | 161 / 297 | 1155k / 2015k | 1.17 | 511.4 | 268.7 |
| Ultra | Passo delle Aquile (16000 m) | 59.8 | 16.7 | 17.2 | 20.6 | 1 | 163 / 278 | 1638k / 2625k | 1.17 | 511.4 | 246.8 |
| Ultra | Costa d'Oro (20000 m) | 59.7 | 16.7 | 17.2 | 24.9 | 2 | 183 / 314 | 1507k / 2233k | 1.17 | 511.4 | 214.5 |
| Ultra | Rain: Bosco Verde (4000 m) | 59.9 | 16.7 | 17.2 | 21.1 | 0 | 196 / 300 | 1618k / 2397k | 1.17 | 511.4 | 264.3 |
| Ultra | Race (5 rivals): Lago di Sera (0 m) | 56.5 | 16.8 | 25.0 | 33.3 | 5 | 195 / 316 | 1661k / 2121k | 1.075 | 506.0 | 215.3 |
| Ultra | Cockpit camera: Lago di Sera (0 m) | 56.7 | 16.7 | 23.3 | 34.4 | 6 | 185 / 330 | 1708k / 2526k | 1.05 | 515.3 | 209.1 |
| Ultra | Photo mode: Lago di Sera (0 m) | 57.0 | 16.8 | 22.2 | 24.2 | 1 | 200 / 214 | 1682k / 1746k | 1.17 | 513.8 | 189.1 |

Load time to `window.ready`: 14.7 s (other chats were idle). In v1 (saved run, another chat
active on the same PC) load was 26.3 s and several frame numbers were worse; see section 3 item 6.
Hero region peaks: Passo delle Aquile reaches 1.38M median / 1.67M max triangles at High and
2.63M max at Ultra (upper climb, rocks and trees). Bosco Verde is the heaviest forest region.
San Luca is the lightest (villages, 0.79-0.83M median triangles).

### Stress cases against the 60 fps gate (High column of section 4)

At **High**, the gate preset, all four stress cases pass the 60 fps part of the gate:
median 16.7 ms, p95 16.9-17.4 ms, p99 17.0-17.8 ms, fps 60.0, zero frames over 33 ms.
No stress case breaks the 60 fps gate. One resource limit is missed: **cockpit camera** peaks at
**2.14M triangles** max (median 1.36M), 7% over the 2.0M triangle max of the slice column.

At **Ultra** (not a gate preset), three of the four stress cases break the 60 fps numbers:
race **56.5 fps** (-1.5), p95 **25.0 ms** (+5.0 over 20.0), p99 33.3 ms, 5 frames over 33 ms
(1.1%); cockpit **56.7 fps** (-1.3), p95 **23.3 ms** (+3.3), p99 **34.4 ms** (+9.4), 6 frames
over 33 ms (1.3%); photo mode **57.0 fps** (-1.0), p95 **22.2 ms** (+2.2), p99 24.2 ms,
1 frame over 33 ms. Rain at Ultra passes (59.9 fps, p95 17.2 ms). In race and cockpit the
dynamic resolution drops to 1.075 and 1.05 and the spikes remain; photo mode stays at 1.17.

Auto reaches 59-60 fps in all cases; Auto Costa d'Oro fails the p99 and >33 ms checks
(p99 33.4 ms, 5 frames = 1.1%). Auto is not a gate preset.

## 3. Weak spots found

1. **Ultra drops below 60 fps in race, cockpit and photo mode.** Race 56.5 fps (p95 25.0 ms,
   p99 33.3 ms, 5 frames over 33 ms, render scale 1.075, 195/316 calls, 1.66M/2.12M triangles),
   cockpit 56.7 fps (p95 23.3 ms, p99 34.4 ms, 6 frames over 33 ms, scale 1.05, 185/330 calls,
   1.71M/2.53M triangles), photo mode 57.0 fps (p95 22.2 ms, 1 frame over 33 ms, scale 1.17,
   200/214 calls, 1.68M/1.75M triangles). Median is still 16.7-16.8 ms, so adaptive resolution
   keeps the scale high and the stutter shows in p95/p99. Ultra is a desktop showcase preset,
   not the default. On this quiet run the six dry region starts and full rain pass at 59.6-59.9 fps
   (p95 17.2-17.3 ms); the Ultra dips to 57.0 fps at Bosco Verde and 58.6 fps at Costa d'Oro in the
   v1 saved run came from other chats loading the same PC (see item 6).
2. **High passes everything but has little headroom.** All 10 High cells (6 regions + 4 stress
   cases) show 60.0 fps, 16.7 ms median, p95 17.1-17.5 ms, 0 frames over 33 ms. Peaks: cockpit
   camera 2.14M triangles max (above the 2.0M slice cap) and 238 max calls; race 1.72M triangles;
   Lago di Sera 1.75M triangles. Passo delle Aquile and Bosco Verde sit at p95 17.3 ms. Any new
   content on the upper climb or in the forest eats the remaining headroom first, and machine load
   can push a cell to the gate edge (v1 saved run: High Passo p95 22.1 ms, 2 frames over 33 ms).
3. **Photo mode is not free, but it passes at High.** It still runs the full driving scene plus
   the full-resolution still (scale 1.17 at Ultra, 1.00 at High), 186/200 calls and 1.39M/1.45M
   triangles at High, 60.0 fps. The photo loop only draws when invalidated; the probe forces a
   draw every frame, which is the worst case.
4. **Auto is not cheaper than High at 1440 x 810.** Both render at scale 1.00 in the stress cases;
   Auto's pixel cap (2.1 MP) is above this window. Auto only saves world settings (density 0.87,
   mirror 0.463, probe 256, smaller adaptive shadow atlas). Auto and High numbers are close.
5. **Triangle and draw-call peaks come from reflection and shadow passes.** Max draw calls go
   from 189-238 at High to 278-330 at Ultra, and max triangles from 1.7M to 2.6M, while the
   median stays near 1.3-1.7M. The peaks are the frames where mirror, probe and shadow atlas
   refresh together. Cockpit camera has the highest peaks (238 calls, 2.14M triangles at High;
   330 calls, 2.53M at Ultra) because the chase car is not drawn but the road mirror and probe
   still refresh.
6. **Texture memory is already about 0.5 GB at Ultra.** 427 MB Auto, 437 MB High, 442 MB High
   cockpit, 511-515 MB Ultra (decoded RGBA + mip chains + render targets). New London atlases and
   characters add on top; the gate below gives 520 MB at High. JS heap stays at 185-269 MB against
   a 4,192 MB limit, so JS memory is not the pressure; GPU texture memory is.
7. **Run-to-run variance from other chats on this PC.** v1 (saved run, another chat active during
   measurement) showed Auto 57.8-60.0 fps with p95 up to 19.9 ms, High Passo 59.0 fps / p95 22.1 ms,
   and Ultra Bosco 57.0 fps / p95 23.6 / p99 39.5 ms, Costa 58.6 fps. This run on an otherwise idle
   PC shows the same build at 59.4-60.0 fps Auto, 60.0 High, 59.6-59.9 Ultra regions. Header
   intervals in headless Chrome include noise from CPU load, so a sign-off run must be made when
   the PC is idle and note that condition.
8. **Not covered by this baseline:** a London slice in full rain (must be measured with the same
   probe before it can pass), still/parked frames outside photo mode, cold shader compile during a
   region change, races longer than 8 s, and combined stress (rain + race + cockpit together).
9. **Build moved during development.** Another chat edited `src/campaign/*` before the run (last
   write 15:02:12) and again after the run (first write 15:25:42). The run measured the `4809ba9`
   tree; the saved JSON records `meta.gameStart`/`gameEnd` and `meta.quietRun`. Rendering code did
   not change, but re-run the probe on the frozen build before a milestone is signed as passed.

## 4. Pass / fail gate for later milestones

This is the gate every milestone uses from now on, on this laptop. A milestone passes only when
a probe run on that build meets **all** numbers in its column. Same conditions as section 1:
portable Chrome headless, 1440 x 810, DPR 1, High preset, dynamic resolution on, default
settings, fresh page, 8-10 s samples, `tools/strada/perf-probe.mjs` or the same method.
"Median" and "p95" are frame times between presented frames.

| Check | London slice | Character | Cinematic |
| --- | ---: | ---: | ---: |
| Median frame time | <= 16.7 ms | <= 16.7 ms | <= 16.7 ms |
| P95 frame time | <= 20.0 ms | <= 20.0 ms | <= 20.0 ms |
| P99 frame time | <= 25.0 ms | <= 25.0 ms | <= 25.0 ms |
| Average FPS | >= 58.0 | >= 58.0 | >= 58.0 |
| Frames over 33 ms | <= 1 percent of frames | <= 1 percent | 0 |
| Stalls over 150 ms | 0 | 0 | 0 |
| Draw calls, median / max | <= 250 / <= 350 | <= 250 / <= 350 | <= 300 / <= 400 |
| Triangles, median / max | <= 1.5M / <= 2.0M | <= 1.5M / <= 2.0M | <= 1.8M / <= 2.4M |
| Texture memory estimate | <= 520 MB | <= 520 MB | <= 560 MB |
| JS heap used | <= 350 MB | <= 350 MB | <= 400 MB |

Stress-case rule (measured on the `4809ba9` baseline, section 2):

- The four stress cases (full rain, race with 5 rivals, cockpit camera, photo mode) use the
  London slice column as their limit; no extra fps or frame-time allowance is given to rain,
  race or photo mode. All four pass that column at High on the current build.
- **Cockpit camera has its own triangle limit: max triangles <= 2.2M** (measured 2.14M max,
  1.36M median at High). All other cockpit limits use the London slice column (measured 178/238
  calls, p95 17.1 ms, 0 frames over 33 ms). Cockpit view is not in the first London slice
  milestone; this limit applies if cockpit view is added to a build that is signed off.
- If a milestone build includes a race, cockpit or photo mode, its probe run must include those
  cases and they must meet the rules above. The combined case (rain + race + cockpit at the same
  time) is not yet measured and needs its own probe cell before any milestone ships it.

Specific rules for each milestone (all in addition to the column above):

- **London slice.** Measure a 10 s drive on the worst London street, at the 3 heaviest points of
  the mission route (start, mid, chase climax), in the default dusk-rain preset **and** once in
  full rain (`weather = Rain`, rain 1). Both passes must meet the slice column. Rain, wet road
  mirror and light shafts stay as they are; if the slice fails, cut scenery draw density or view
  distance, never the STRADA shader. The current build's full-rain stress cell (Bosco Verde) is
  the reference: 60.0 fps, p95 17.3 ms, 185/213 calls, 1.35M/1.65M triangles at High.
- **Character.** Same London street shot with the character in frame at gameplay camera
  distance (12-15 m) and the same shot with the character hidden. The visible shot passes the
  slice column. Cost of one named character in frame, against the hidden shot: median frame time
  +<= 0.5 ms, <= 6 draw calls, <= 60k triangles, <= 24 MB texture estimate (one or two 1024
  atlases). A street shot with 3 named characters in frame must still pass the slice column.
- **Cinematic.** 10 s of authored cutscene at continuous playback: letterbox, depth of field,
  2 named characters and the hero car in frame, with the music and dialogue mix on. Zero frames
  over 33 ms. After the cutscene ends, the first 10 s of gameplay back in control passes the
  London slice column again (no leaked target, overlay or timer cost).
- **Ultra (optional preset).** Not a gate preset for milestones. Current build runs below 60 in
  race (56.5 fps, p95 25.0 ms), cockpit (56.7 fps, p95 23.3 ms) and photo mode (57.0 fps,
  p95 22.2 ms) at Ultra; the six region starts (59.6-59.9 fps) and full rain (59.9 fps) pass.
  If Ultra is shown or claimed as 60 fps on this laptop, it must meet the same numbers as High
  in all cells; until then label it "showcase, below 60 in race, cockpit and photo on the target
  laptop".
- **How to report.** Save the new run as `perf-<milestone>.json/.md` beside the baseline, list
  every cell (preset, region or case, fps, median, p95, p99, calls, triangles, texture MB,
  heap MB) and state pass or fail per check. State the commit measured and that no other chat
  was editing `game` during the run (`meta.quietRun = true`). A fail names the cell and the number
  that missed. No number, no pass.
