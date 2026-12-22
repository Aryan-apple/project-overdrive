# Gameplay and Engine Systems Audit

Project: Project Overdrive (browser-first WebGL/Three.js racing game, open-source STRADA base)
Scope: gameplay and engine systems lane (read-only inspection + local tests)
Repo audited: game (branch `overdrive`, HEAD 0755c21; baseline 2f4421c)
Docs target: docs/pipeline/audit/GAMEPLAY_AUDIT.md
Date of audit: 2026-12-22

## 1. Summary

The gameplay stack (driving, chassis, traffic, race, contact, input, HUD, audio, loading) is large, heavily tuned, and well covered by unit tests. The core simulation runs at a fixed 120 Hz tick (TICK=1/120 in src/drive.js) with sub-stepping for fast contacts. No gameplay source files changed between baseline 2f4421c and HEAD 0755c21; the 24 commits since baseline are London rendering/asset work only. Passo Sera parity is preserved by gating London changes behind the CITY flag (src/maps/index.js).

Local build passes. Test suite runs 540 tests: 537 pass, 3 fail (all in the new, untracked tests/london-interiors.test.js). The two test files previously reported as failing on missing tools/coach-lod.mjs / tools/drive-preview.mjs do NOT fail in this repo; both files exist under game/tools/ and both test files pass (7 tests each).

## 2. Real test and check numbers

- Test command: node --test --test-concurrency=1 tests/*.test.js
- Result: tests 540, pass 537, fail 3, cancelled 0, skipped 0, todo 0, duration 162.9 s.
- Failing tests (all in tests/london-interiors.test.js, v009b rooms):
  - "v009b rooms: 7 variants, 14 GLBs, tri budgets..." - expected 1386, actual 1456 triangles.
  - "v009b room frame: 0.1 m grid, floor 0.1, ceiling 2.6..." - expected 21, actual 35.
  - "v009b placement plan: deterministic 152 rooms..." - expected 218, actual 228.
  These are London interior asset tests, not gameplay. They are untracked (new) tests; the implementation has not caught up to the asserted counts.
- npm run build: passes, 213 modules transformed, built in 4.30 s. Output JS 2,148.09 kB (gzip 706.56 kB). One chunk > 500 kB warning.
- npm run verify:route (tools/survey.mjs): passes, exit 0. Reports 6 sectors, seam angle 0 deg, cached road/soil counts.
- npm run verify:shaders (tools/glsl.mjs): could NOT run. Fails with ENOENT on glslangValidator (not installed in this environment). Not a code defect; tooling dependency missing.
- npm run verify:portable: not run (depends on portable build + glslangValidator).
- FPS at 1440x810: could not measure. No headless browser/Playwright run was performed; the game is WebGL and needs a real browser. The HUD exposes an FPS counter (prefs.fps) and the frame pacer (src/pacing.js) targets 60/30 Hz. Baseline claim of ~60 fps is plausible but unverified by this audit.

## 3. Driving and vehicle handling

Files: src/drive.js, src/chassis.js, src/motor.js, src/ride.js, src/thermals.js, src/contact.js.

- Fixed 120 Hz tick (TICK=1/120) with sub-stepping up to 8 steps in subdivisions() (src/drive.js). Contact solver advances ~20 cm per step. Good for stability.
- Three car setups (src/chassis.js setup[]): different wheelbase, grip, brakes, redline, gears. Car 0 is FWD (drive .34), cars 1/2 are RWD (drive 0).
- Powertrain models torque curve, clutch, boost, shift cuts, drag, rolling resistance, scrub, bent-panel drag, handbrake. Reverse requires brake hold > 0.39 s (reverseHold).
- Tyre model uses combined slip with friction circles per axle, ABS/TCS modulation, wet grip reduction (1.274 - 0.221*wet), brake fade.
- Stability control: yaw arrest, aim assist, steering assist scales by tour/sport assist mode. Reverse disables aim assist.
- Damage: bodyWear, alignment (max 5% steering pull), engineDamage, tyreDamage[4], WRECK_DELTA_V=15 m/s triggers wreck.
- notifyContact dedupes by hitHistory with cooldown; critical hits add 8 s penalty in trial/race, traffic hits 3 s, barriers 1 s.
- Recovery (recover()): searches backwards up to 21 steps of 2.65 m, avoids traffic and wrecks, resets chassis, applies 3 s penalty if racing. Sets cruiseLane to +/-1.786.
- Autopilot/cruise: pace()/cruiseControls() with passing logic, lane changes, braking for curves. Toggle via V key.
- Risk: subdivisions() breaks out of the outer loop only when this.step < budget; if budget is tiny, many ticks may accumulate. dt clamped to 0.1 s in main.js frame loop, so bounded.
- Risk: move() in contact.js clamps d to [0, LENGTH] for player, [-96, LENGTH+42] for traffic. London wraps at 3300 m; traffic on London may hit the LENGTH+42 clamp before wrap. Need to confirm London traffic uses wrap. stream() in traffic.js uses LENGTH and ahead/behind; on London LENGTH=3300. Traffic wrap not evident in traffic.js (no wrap() call). This is a potential London regression: traffic streams may not wrap around the loop. See section 7/14.

## 4. Camera and chase behaviour

Files: src/renderer.js (positionCamera), src/coach-lod.js, src/orbit.js, src/glance.js, src/incident.js, src/lens.js.

- Five camera indices (0-4): Chase, Wide, Hood, Bumper, Cockpit. defaultViews[] defines offsets. Camera 4 = cockpit (instruments hidden).
- positionCamera() handles orbit (photo/garage), glance (look around), cutaway (impact view via impactView), and driving views. Glance disables chase offset.
- Chase camera leads heading by lead=heading(d+12+speed*8)-a, yaw from camYaw (damped). FOV increases with speed and aspect ratio.
- Cockpit mode enables depth buffer, mirror reflections, cockpit update.
- Glance (look left/right/back) overrides chase position when enabled.
- Risk: cam.near switches to 0.077 in driving/cockpit modes; may cause z-fighting on very close geometry (mirrors, dashboard). Not verified visually.
- restore (coach-lod) restores shell draw range; cover (shell depth) visibility toggled. Risk: if restore is null, cover stays visible and may render depth incorrectly. Low risk, guarded by if(cover).

## 5. Race and mission logic

Files: src/race.js, src/trial.js, src/sectors.js, src/journey.js, src/classification.js.

- Race: 5 AI opponents (raceGrid) + player. 2 difficulty levels (Club/Pro) adjust reaction, power, grip, brake, top speed. AI uses pace() lookahead over 246 m in 6 m steps.
- AI planning every 0.078 s (nextPlan). navigate() handles throttle/brake/steering, wreck repair at 5 s, delay reactions.
- Scoring: scoreRace() commits finish times via crossing() (time interpolation), updates standings, pass counting (player overtakes).
- Trial (time trial): 6 sectors, ghost recording/playback, rival modes (Auto/Pace car/Off), penalties for impacts/recovery (+3 s), assisted pass after 3 fails.
- Missions: journey (scenic starts, bookmarks), sectors (sector times/peaks). Journey.option() provides bookmark distance.
- Risk: AI pace() uses curve(d) which on London wraps? curve is rebound to London.curve. Should be fine if London exports curve.
- Risk: Race finish detection t.d >= LENGTH uses LENGTH=3300 on London; race course is 24 km on Passo. On London, race is 3.3 km loop. Is that intended? The menu says "Six cars to Punta Stella" and km(24). On London the finish name and length change. RaceGrid distances (17.5 m grid) are tiny relative to 3.3 km loop; OK. But race UI labels "Passo Sera / 24 km" are hardcoded in menu.js (see section 11).
- Risk: resetRace sets s.l=1.67 and traffic to []. Good. But s.traffic is reassigned; nearby array not cleared here but resetTraffic clears nearby. Race path calls resetRace directly, not resetTraffic. nearby may retain stale refs until visible() runs. Low risk (visible() called in stepRace).

## 6. Traffic

Files: src/traffic.js.

- Streaming: creates cars ahead (984 m) and behind (660 m), maintains spacing. createCar with rng seeded by position.
- Traffic planning every 0.094 s. Speed planning uses curve, ranges (towns), following logic.
- Cruise control (autopilot): cruisePlan() with passing candidate logic, lane changes, braking for blocked cars.
- Traffic cars have physics (moveCar): steering, accel, wreck handling, barrier contact, vehicle contact.
- Risk: stream() uses min(LENGTH+34, start+ahead). On London (LENGTH 3300), ahead=984, so streams only ~4284 m total, less than a full loop. Traffic will not populate the far side of the loop. This may cause sparse traffic on London.
- Risk: maintain() removes cars with gap > ahead+45 or gap < -behind. On a closed loop, "behind" by 660 m may remove cars that are actually ahead via wrap. Traffic on London may flicker/disappear.
- Risk: No wrap() usage in traffic.js. London traffic likely broken or sparse. This is a real regression risk. Recommend testing London drive with traffic enabled.

## 7. Checkpoints and sectors

Files: src/sectors.js, src/drive.js (sector detection), src/route.js.

- Sector detection in Drive.tick: when d >= (sector+1)*STAGE, push split time, peak speed, increment sector. Finish when d >= LENGTH.
- On Passo: 6 sectors of 4000 m. On London: STAGE=550, LENGTH=3300 (src/maps/london.js). 6 sectors of 550 m. Sector count matches Passo (6). Good.
- London exports: LENGTH=3300, STAGE=550, finishName='The Half Light', sections (6 entries), wrap, chunks=42.
- Risk: Drive.sector increments up to 6; if d wraps on London, d only increases (clamp to LENGTH), so no wrap in drive distance. Good (drive d is linear 0..LENGTH, not wrapped). Traffic/route use wrap separately.

## 8. Collisions

Files: src/contact.js, src/rails.js.

- Convex hull collision (8 vertices per car) with SAT. Impulse resolution with restitution, friction, yaw. Records impacts for player notification.
- Barrier contact: road width lookup, curve-aware extent, slope-aware normal. Rails strike for sparks/damage.
- mechanicalDamage: tyre damage per axle, engine damage by zone. Triggered on dv > 1.35.
- Wreck threshold: deltaV >= 15 m/s sets wrecked=true, 8 s repair timer (3.1 s for AI).
- Risk: vehicleContact early-returns if |d diff| > 5.49 or |l diff| > 5.07. On London's tight 3300 m loop with wrap, d diff may be large across the seam (e.g., car at 3290 vs car at 10 = 3280 diff). Wrap is not applied in contact checks. This is a real London regression: collisions near the seam may be missed. Recommend adding wrap to distance checks.
- Risk: barrierContact uses clamp(s.d+progress, 0, LENGTH). On London, d can wrap; clamping to [0,3300] is fine but progress near seam may jump. Low risk.

## 9. Input

Files: src/input.js, src/touch.js, src/feedback.js.

- Keyboard: directions map (arrows/WASD, Space handbrake, Q/E look, B back). Commands: Escape pause, P photo, H HUD, C camera, V pilot, M sound, N next, F full, R recover, X/Z shift.
- Gamepad: standard mapping, dead zone 0.098, button mapping including settings/photo overrides.
- Touch: TouchDeck with preferences (steering mode, control size, reach). Pointer events.
- Global keydown ignores when target is input/textarea. Blur clears keys.
- Risk: readPads flag disables Gamepad API if it throws (embedded browsers). Good fallback.
- Risk: No input buffering for gear shifts; paddle requests require shift<=0. Fast double-press may drop a shift. Minor.

## 10. Audio hooks

Files: src/audio.js, src/engine.js, src/sonic-*.js, src/london-audio.js.

- AudioContext created on first user gesture (start()). Worklet motor synth with fallback to BufferMotor (AudioBuffer scheduling) if worklet fails.
- SonicState samples road surface, weather, traffic, sites. Reflections (delay lines) for tunnel/village/forest.
- Music: two decks with crossfade, track switching.
- londonAudio() called only when CITY (London-only beds/one-shots). Passo Sera audio unchanged.
- Risk: installMotor() worklet module loaded from blob URL; on file:// protocol uses data: URL fallback. Good.
- Risk: cue() checks navigator.userActivation.isActive for background-tab safety. Good.
- Risk: Motor synth processes 128-sample quanta; if audio thread stalls, queue can grow. BufferMotor has max 4 queued buffers. Acceptable.

## 11. HUD and menus

Files: src/hud.js, src/menu.js, src/settings.js.

- HUD: position, timer, rival gap, speed/gear/RPM dial, assists, tyre damage signal, minimap (compass), FPS counter.
- Menu: title, pause, garage, workshop, route, settings, controls, photo, race, trial, finish, splits, lookouts, viewpoint, lobby (duo), duoFinish.
- Title screen has map switcher (Passo Sera / London) via mapUrl() + location.assign. CITY flag drives aria-pressed.
- Risk: Menu hardcodes "Passo Sera" in multiple places: route kicker ("Passo Sera / 24 km"), race kicker ("Passo Sera / 24 km"), lookouts ("Passo Sera / 24 km"). On London, these labels are wrong (should say "London" and 3.3 km). This is a UI regression on London. Severity: medium.
- Risk: km(24) hardcoded in route/race/lookouts kickers. On London distance is 3.3 km. Cosmetic but misleading.
- Risk: labels.camera has 5 options (Chase/Wide/Hood/Bumper/Cockpit) but caps.camera=4 in settings (0-4). Consistent.
- Risk: settings caps include track: tracks.length-1 (1) and rival:2. OK.

## 12. Loading and game state

Files: src/main.js, src/boot.js, src/warmup.js, src/renderer.js (prepare).

- Strada.prepare(): loads London packs (landmarks, pack, shops, props, buildings, streetlife) with try/catch (warns, falls back to grey-box). Then Renderer.prepare() (async, reports progress). Then trial, audio surface maps, car select, prefs, reset.
- Save key: 'strada-passo-sera-1' in localStorage. Settings persist. Best time persists.
- State machine: Drive (mode drive/trial/race/pair), Trial, Journey, sectors, campaign (Framework).
- fatal() shows WebGL/context error message.
- Risk: Save key is Passo-specific ('strada-passo-sera-1') even on London. London progress/settings overwrite Passo save. Should use map-specific key. Severity: medium (data loss between maps).
- Risk: London pack loads are sequential try/catch; if one fails, others still attempt. Good degradation. But loadLondonStreetlife is v011 (latest); if missing, pavements sparse. Not fatal.
- Risk: Renderer.prepare() for London skips many Passo systems (nature, basin, riva, tunnels, villages, etc.) and sets them to no-ops. Good. But this.soil is set to noop after being constructed (SoilView). Minor.
- Risk: this.nature.depth=this.shadowDepth assigned in London branch. OK.

## 13. Engine reliability and error paths

Files: src/main.js, src/renderer.js, src/audio.js, src/campaign/*.

- WebGL context loss: not explicitly handled (no webglcontextlost listener found). If context is lost, game may freeze. Risk: medium. Recommend adding context loss recovery.
- frame() loop: if(document.hidden||this.lost||this.saving)return. this.lost is never set in reviewed code (no context loss handler). Dead code.
- Dynamic resolution: nextScale() adjusts autoScale based on frame timing; cooldown 1.06-3.39 s. Good.
- measure() tracks frame times, lag/fast counts. FPS computed over 1.16 s window.
- Error paths: asset loads use try/catch with console.warn. Audio worklet failure falls back to BufferMotor. Good.
- Risk: requestAnimationFrame loop has no try/catch around g.draw(). An exception in draw aborts the frame loop permanently. The try/finally in frame() only wraps measure, not draw. Actually draw is inside try{g.draw(...)}finally{...}. So an exception propagates out of frame() and kills the rAF chain. Risk: high if any draw-time exception. Recommend wrapping frame body in try/catch calling fatal().

## 14. Regressions between London and Passo Sera

Summary of map-specific risks found:

1. Traffic on London likely broken/sparse: traffic.js uses LENGTH=3300 but no wrap(); stream() only covers start+ahead. maintain() removes cars with gap < -behind (660 m). On a 3300 m loop, a car 2640 m ahead is also 660 m behind; may be removed incorrectly. Collision/vehicle contact near seam: d diff not wrapped, so contacts near 0/3300 boundary missed. Severity: high.
2. Contact distance checks not wrapped (contact.js). Severity: high.
3. Menu hardcodes "Passo Sera" and "24 km" on London. Severity: medium.
4. Save key not map-specific. Severity: medium.
5. HUD minimap (compass) uses route/altitude arrays; rebound to London. Should work if London exports altitude/sections. Need visual verification.
6. Race/trial on London: course is 3.3 km loop vs 24 km. Race UI says 24 km. Trial sector count 6 (550 m each). Probably OK mechanically but labels wrong.
7. chunks on London = 42 (Math.ceil(3300/80)). Passo = 300. Renderer.stream() handles CITY with modulo wrap. Good. Passo uses direct indices. Good.
8. wrap() exported only for London (Passo identity). Code that calls wrap() unconditionally (e.g., renderer.stream uses wrap(d) only if CITY). Good.

## 15. Weaknesses, bugs and risks ranked by severity

HIGH
- H1: No WebGL context-loss recovery; this.lost never set; an exception in frame() kills rAF permanently. (src/main.js frame())
- H2: London traffic: no wrap in traffic.js/contact.js; sparse/wrong traffic and missed collisions on the 3300 m loop. (src/traffic.js, src/contact.js)
- H3: Frame loop not wrapped in try/catch; fatal() unreachable on draw exceptions.

MEDIUM
- M1: Menu hardcodes "Passo Sera" and "24 km" on London. (src/menu.js)
- M2: Save key not map-specific; London overwrites Passo settings/best. (src/main.js)
- M3: verify:shaders cannot run without glslangValidator (environment). Not a code bug but blocks shader validation.
- M4: Main bundle 2.1 MB (one chunk > 500 kB). Performance/startup risk.
- M5: 3 failing tests in tests/london-interiors.test.js (v009b tri counts). New untracked tests; implementation behind assertions.

LOW
- L1: this.soil reassigned to noop after construction in London (minor).
- L2: cam.near=0.077 in driving modes may z-fight on close geometry (unverified).
- L3: Gear shift input buffering missing; fast double-press may drop a shift.
- L4: subdivisions() loop break condition could accumulate ticks under extreme load (bounded by 0.1 s clamp in frame).
- L5: Race finish uses LENGTH (3300 on London) so race is a 3.3 km sprint; intended? Unclear.

## 16. Improvements recommended (priority order)

1. Add WebGL context-loss handlers and wrap frame() in try/catch calling fatal(). (High, small)
2. Fix London traffic: apply wrap() in stream/maintain/moveCar distance checks and contact distance checks. Add London traffic tests. (High, medium)
3. Map-specific save key ('strada-passo-sera-1' vs 'strada-london-1'). (Medium, small)
4. Fix menu kickers to use CITY/map name and LENGTH-based distance. (Medium, small)
5. Install glslangValidator in CI/dev env to enable verify:shaders. (Medium, env)
6. Code-split the 2.1 MB bundle (dynamic import for London pack, cockpit, etc.). (Medium, large)
7. Reconcile london-interiors.test.js assertions with generated GLB tri counts (either fix generator or update tests). (Low, small)
8. Add London gameplay smoke tests (traffic count, collision near seam, sector count). (Low, medium)

## 17. What I could not verify

- FPS at 1440x810: not measured (no browser automation run). Build/runtime perf unverified beyond build time.
- Visual rendering of London vs Passo: not inspected (no screenshots).
- WebGL context loss behavior: not tested.
- verify:portable: not run.
- verify:shaders: not run (missing glslangValidator).
- The two previously reported failing test files (coach-lod, private-room on missing .mjs) do NOT fail here; both .mjs files exist and pass. The report may refer to a different worktree (the public tree, which lacks those files).

## 18. Files inspected (key)

src/main.js, src/boot.js, src/drive.js, src/race.js, src/traffic.js, src/contact.js, src/chassis.js, src/route.js, src/maps/index.js, src/maps/london.js, src/renderer.js, src/hud.js, src/menu.js, src/input.js, src/audio.js, src/engine.js, src/settings.js, package.json. Plus test run output and verify:route output.
EOF
echo "done"