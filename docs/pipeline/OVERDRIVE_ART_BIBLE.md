# PROJECT OVERDRIVE Art Bible v1

Status: design document only, v1, approved 2026-12-21 (Aryan decisions recorded in section 10). No code or asset change. Browser-first WebGL/Three.js game built on STRADA (MIT, commit `49c6e86`). Target picture: `scratch/strada/repo/media/Strada.png`. Read with: `ART_DIRECTION.md`, `UI_DIRECTION.md` (private studio records, not in this public copy), [CHARACTER_BIBLE.md](../../CHARACTER_BIBLE.md), [STORY_BIBLE.md](../../STORY_BIBLE.md), [GAME_DESIGN_DOCUMENT.md](../../GAME_DESIGN_DOCUMENT.md), [MISSION_DESIGN.md](../../MISSION_DESIGN.md), [STRADA_WEB_RENDERING.md](STRADA_WEB_RENDERING.md). Precedence: the canon docs own names, roles, story and colour anchors. This file owns the *look* rules. If a rule here fights canon, canon wins and tell the HEADMASTER. Colour values are RGB 0-255 unless marked as shader units. Owner key: **ENV** = map, light, weather, props. **VEH** = vehicles. **CHAR** = characters. **ANIM** = camera, cutscenes, sound. **UI** = HUD and menus. **QA** = checks. **ALL** = everyone.

## 1. Visual identity and the STRADA quality bar

One line: **a quiet, expensive film about a car on a wet road at the edge of night.** A shot is unmistakably Project Overdrive when four things are true together:

1. **One wet black road** takes most of the lower frame and mirrors the real scene (sky, trees, lamps, tail lights). Puddles sit in the road crown edges, not on the driving line.
2. **One clear key light** (low sun, or cool overcast sky, or one warm lamp pool). Warm light in a cool street. Never flat light from two sides.
3. **A grey, muted frame with one warm or red accent**: a sodium pool, a lit window, a red tail bar, a red coat. No rainbow of neons.
4. **The car reads first**: the eye goes to the car, then to the road ahead.

The STRADA quality bar we never drop (see `STRADA_WEB_RENDERING.md` sections 1-3):

- Keep the STRADA GLSL. Do not replace `roadFrag`, `common`, `skyFunctions`, `optics`, `air`, `motor`, `glazing`, `weather` or `vegetation` with stock Three.js materials.
- Keep the display-referred grade of `optics.js`: `c=(c-.345)*1.087+.351`, contrast x1.087, shoulder above .746, film grain .0073, saturation `.944+.062*dusk-.091*rain`.
- Keep the post order: air (AO + sun shafts) -> temporal resolve -> bright isolate (red tail mask) -> scatter -> final (bloom, vignette, sun veil, grade). No MSAA.
- Keep the wet road three: planar mirror, puddle threshold `smoothstep(.643,.783, water + .029*rain) * wet`, Fresnel reflectivity.
- Keep the car rig: paint clear-coat Fresnel, cube probe (256-512), two-lobe gloss, rain beads, analytic tail/head lamps with the red bloom mask.
- Keep the light rig palettes (section 6), 80 m streaming chunks, and the `fidelity.js` presets. Any simplification of these is a look break and needs the HEADMASTER.

## 2. Characters

Use the canon look and colour anchor of `CHARACTER_BIBLE.md` sections 3-13 and 17. No redesign, no new colours. Faces read at 20 studs; stylised realism, no cartoon.

| Person | Anchor RGB | Key garment | Light rule |
| --- | --- | --- | --- |
| Elias | slate grey 88,96,108 | grey jacket, dark shirt, worn boots, scar left hand | never the brightest thing in frame; still, half in shade |
| Isabella | deep red 140,26,32 | red coat (prologue, Paris memory), plain clothes in captivity | one warm edge light on the coat; the red is the frame accent |
| Nathan | racing green 18,54,42 | good jacket, cheap shoes, bright watch | lit warm and slightly too bright, like a stage |
| Marco | Vettori red 168,32,36 | red jacket, father's watch | matches his car; warm key from his car side |
| Chloe | silver 176,180,184 | silver jacket, dark trousers, tablet | cool indoor light, sharp and even |
| Daniel | workshop blue 36,62,102 | blue overalls, pencil behind ear, dirty hands | warm work-lamp light, low and local |
| Sophie | black 24,24,28 | black coat, short hair, plain watch | hard side light, true blacks, no fill on one side |
| Moretti | ivory 214,206,188 | ivory suit, no tie, silver hair, water glass | brightest soft thing in a dark room; centred, slow |
| Adrian | charcoal 52,54,58 | long coat, good shoes, folder | lit from a doorway behind; face half dark |
| Lucien | burgundy 94,26,32 | burgundy suit, vintage watch, coat on shoulders | warm, flattering, slightly too much light |
| Varga | olive 92,94,60 | olive field jacket, clean shirt, no symbols | flat, even, no rim, no decoration |

Rules: (1) One accent per frame. Isabella's red and Marco's red never appear as big blocks in one gameplay shot. (2) Skin gets the same key + cool ambient as the world (warm key, cool fill about 0.46,0.49,0.55). (3) Blacks keep detail at night: never crush a coat below 18,18,20. (4) No brand, slogan, real flag or real symbol on any garment (Story Bible section 12). (5) Heads turn to the camera inside 70 m and stop past 160 m (existing rule, keep in web).

## 3. Vehicles

**STRADA look (VEH keeps this).** Low, wide, smooth bodies with one dominating line; gloss paint with a clear-coat highlight and a soft secondary lobe; glass that shows the real cube-probe surroundings through a tint; rims with motion-blurred spokes; a continuous red tail bar; realistic rain beads and road spray.

- Body: hero car is in STRADA's band (120-165k tris with wheels, `STRADA_WEB_VEHICLES.md`). Traffic and rival-lite cars: 12-15k tris. No car under 15 studs (about 4.5 m) long.
- Paint: 12-colour palette and 3 finishes (gloss, satin/matte, worn) from `ART_DIRECTION.md` section 8 and `VisualConfig.paint`. Keep STRADA's `finish` attribute (material id + occlusion) so `motor.js` stays untouched. Map the 12 Overdrive colours onto STRADA's `colours` array.
- Clear-coat: highlight `pow(ndh, 523)` + `pow(ndh, 2450)`; cube-probe reflection on paint and glass, probe 320 px High (256 Medium, 512 Ultra). A car with no reflection looks plastic: reject it.
- Glass: tint 150,165,180; cabin visible through the pane (seats, wheel) as in `glazing.js`; no opaque black glass.
- Lamps: headlight 255,241,214 (warm white), tail 255,48,44 with the red bloom mask. Brake raises brightness, never changes colour. Every lamp has a lens mesh.
- Rims: silver 160,162,166, gunmetal 74,76,80 or black 26,26,28. Trim metal 0.35+.
- Dirt and damage: STRADA dirt film, mud, beads, dents and cracked glass stay on. Marked = bent panel or cracked lamp; heavy = smoke. Never gore.
- Marques: fictional only (Ashcroft, Vettori, Delacroix). Remove embossed STRADA names (VERONA, CORSA, Falco, Strale) before use.
- Story cars: Elias grey Ashcroft GT 124,126,130; prologue / Isabella red coupé 168,32,36; Nathan red street coupé; Marco red Vettori; Moretti ivory limousine; Ending B finale silver grand tourer. Cutscenes use the current paint.
- Night rule: the car is not the brightest object, except a garage hero shot. Never more than 4 full-`motor.js` cars in frame; far traffic uses the `LITE` path.

## 4. London

Identity: **grey, wet, warm pockets** (ART_DIRECTION 7.1). Dusk into night, rain, overcast sky, no sun disc. Slate, gunmetal and wet black road, with warm sodium and shop-window pools. Keep Victorian brick and stone, and Canary Wharf glass, apart by district, never mixed in one block.

- **Architecture:** terraced brick and stucco 4-6 storeys with bay windows, sash windows, parapets, slate roofs and chimney stacks with pots; ground floor is a shopfront, pub or door. Glass towers only at Canary Wharf (The Shard 368 studs scale, lit crown). One building = one of 7 facade tones (dark brick, stock brick, stone, portland, concrete, render, slate). No blank boxes.
- **Materials:** slate stone 78,76,74; London brick 92,66,58; stock brick 124,96,74; portland/limestone 198,188,166; modern concrete 148,148,146; glass 150,170,185 (reflectance 0.10); painted metal 48,50,54; bare metal 120,122,126.
- **Road surfaces:** wet asphalt 28,29,33 (reflectance 0.12); edge lines 78 mm at |x| = 3.937 m, centre cycle 9 m; single yellow kerb line; drains at the gutter; zebra, stop line, arrows, tyre wear. Pavement 146,144,138; cobble 120,112,104.
- **Street furniture:** warm sodium lamps 255,196,120 (fixture + lens always visible, never a glow without a lamp), LED white 235,240,255, shop windows 255,214,170, phone box, post box, bus shelter, bench, bollards, railings, planters, bin, hydrant, street name plate, red signal or dark lens (one lamp lit, never three). Maximum 8 visible lamp pools; only the 4 nearest cast shadows.
- **Warm window rule:** about 30 percent of window panes lit, mixed per pane; never a whole row lit or dark.
- **Story set pieces (one accent each):**
  - *The Half Light* (north row): oxblood and cream frontage, brick shell, two warm windows, sign `THE HALF LIGHT` cream on oxblood, wall lamps 255,190,120, two stools and chalkboards. Oxblood 94,26,32 is the ruling.
  - *Daniel's garage* (west row): concrete shell, ribbed roller door, dark open bay with a lit strip, sign `DANIEL'S GARAGE`; interior warm work lamps, clean epoxy floor with bay lines, two-post lift, tool board, paint shelf, tyres. One warm ceiling light + floor reflection.
  - *Docklands film stage* (PR-01): wet concrete apron 150x96, warehouse, crate lane 12.4 wide, gantry, one 12x12 neon pool at 240, light stands; night + rain.
  - *Rail yard* (L-02): ballast beds, three tracks, buffers, signal gantry, two warm floodlight masts, old carriages, `RAIL YARD 9` shed. Wet rails catch light.
  - *Police impound, Adrian's yard, docks, city depot:* chain link, containers, sodium or work lamps, wet tarmac; no new colours.
  - *Canary Wharf tunnel* (L-07): cool ceiling strips 200,216,255 + two warm gas lamps; tunnel shade multiplies ambient by 0.452 (STRADA `under` rule).
- Landmarks (Big Ben, Westminster, London Eye, Shard, St Paul's, Tower Bridge, Tower of London): silhouette and lit windows only, 300+ studs off the road, never on a racing line, never fighting near blocks for texels.

## 5. Materials and surfaces (keep STRADA's shaders)

| Surface | Base colour | Roughness / wet note | Shader |
| --- | --- | --- | --- |
| Wet asphalt | 28,29,33 (shader base .321,.317,.318) | wet = damp*(1-inside*.442); puddle formula in 1 | `roadFrag` |
| Puddle | mirror of scene | `smoothstep(.643,.783, water + .029*rain) * wet` | `roadFrag` |
| Lane paint | white 78 mm, worn mask | worn by `chip`/fields, low reflectivity | `roadFrag` |
| Stone / brick / concrete | 4 table values above | `hardFrag` / facade shader, damp sheen on top | `hardFrag` |
| Metal / guardrail | 120,122,126 | W-beam, sky reflection, scuffs | `hardFrag` |
| Glass (building / car) | 150,170,185 / 150,165,180 | probe or mirror reflection, tinted transmission | `motor`/glazing |
| Rubber | 22,22,24 | reflectance 0.02 | `motor` |
| Foliage | STRADA greens via `botany`/`treeline` | two-sided translucency, wind, no flat billboard colour | `vegetation` |
| Snow, rock, duff | STRADA `alpine`, `schist`, `slate`, `bosco` | world-fixed, wet-dark at rain | `surface`/`alpine` |

Rules: one material per surface type across the map; no Plastic on a hero surface; no new shader when an existing STRADA one fits; textures are data maps (1024 px tiling), never a substitute for the shader; every surface gets the same `common` light, fog and shadow so nothing floats. No mirror-mesh parts on the road: reflection is a surface property.

## 6. Lighting and weather

Palettes from STRADA `LightRig` (shader units) and `VisualConfig` (RGB):

| Setting | London dusk rain | Paris evening | Italy afternoon |
| --- | --- | --- | --- |
| Sun elevation | hidden, overcast | low, 0.062 rad (3.55°) | 0.206 rad (11.8°) |
| Key light | sky only (rain cover 0.974, key x0.067) | 1.22, 0.639, 0.32 | 1.09, 0.94, 0.71 |
| Bounce / ambient | 66,72,86 | 62,60,66 | 86,92,104 |
| Mist / fog tint | 118,126,144 (thick .00082+.00581*rain) | 196,176,158 | 226,214,196 |
| Specular scale | 0.9 | 0.7 | 0.5 |
| Grade | contrast 0.10, sat -0.05, tint 214,222,238 | contrast 0.12, sat +0.04, tint 255,242,226 | contrast 0.14, sat +0.06, tint 255,246,232 |
| Bloom | 0.5, threshold 1.4 | 0.55, threshold 1.5 | 0.3, threshold 1.8 |
| Sun shafts | off in rain | on when sun is in frame | on |

- **Key rules:** one key light per scene, shadows on, warm key + cool fill, fixed exposure per city preset (no auto exposure swings), light bloom only above 1.4.
- **Dusk / night:** 19:05 London default; deep blue-grey sky, warm pools only from fixtures, wet specular everywhere. Neon is small (a sign, a window, a tube), never a wash over a wall. Reflected neon lives in puddles and glass, not on paint panels.
- **Rain:** `Rain` = rain 1, cover 0.974. 17,736 instanced streaks in a 32 m cell; streaks fade with distance and tunnel shade; capillary rings on standing water; rain beads on paint and glass; wipers sweep the wet mask. Rain never hides the lane lines or the car silhouette.
- **Fog and mist:** distance haze `1-exp(-dist*thick)`; thicker in forest (+.00197) and rain (+.00581); sight 844 m Auto, 988 m High.
- **Light shafts (the target-picture look):** only when the sun is low and visible through trees or mist. Shadow-map ray march (up to 74 m) + radial scatter from the sun position, scaled by forest cover and dusk. Off at night, off in full rain, off in tunnels (STRADA: facing < -0.67 or rain > 0.945 disables shafts). London's overcast rain gets soft haze, not shafts; use shafts for the golden-hour valley road (target picture), Paris and Italy.
- **Headlights:** warm cone 255,241,214 on road, fog and walls; tail 255,48,44 with red bloom; brake brighter only. Car lamps are analytic, not Light objects.
- **Do not add:** lens flare stacks, rainbow bloom, coloured fog, more than one shadow sun, or fog driven by frame time.

## 7. Animation and cinematics

- **Gameplay chase:** 12 m back rising to 15 m at speed, 4.5 m high, FOV 70 -> 85 with speed; camera looks into the turn; never enters a wall. No blur, no chromatic aberration, no vignette on the driving camera; motion blur off by default.
- **Garage hero:** 40 degrees off the front quarter, 8 m high; the car fills 60 percent of frame; do not move the frame while text is read.
- **Roll-by:** 6-10 m off the side, low, focus on the wheel line and road reflection.
- **Cinematic language (ANIM):** camera moves on one line per shot (push, track, crane), never a free orbit. Cut on motion. One establishing wide, one detail (lamp, hand, wheel), one face. 2.39:1 letterbox bars only in cutscenes; skip prompt after 3 s; end on a playable frame where possible. Depth of field is allowed in cutscenes only, then restore the gameplay grade. Slow motion at most twice per chapter; the gantry fall and the glass atrium are the two allowed set-piece slow motions. Crash violence is off screen or at a distance; no blood, no body (Story Bible 3, 10).
- **Motion rules:** a cutscene never swaps the player's car paint. HUD hides while `CinematicActive`. Cuts avoid rapid full-screen flashes (no flashing above 3 Hz).

## 8. Audio atmosphere

- **Engine (ANIM/audio owner):** four layers: idle, low, mid, high, plus a damage layer. Roughness rises with damage (marked = rough, heavy = knock). Shift cut gaps 0.09-0.24 s (from STRADA powertrain). Tyre squeal on slip, rain hiss on tarmac, tunnel echo in L-07.
- **World:** London rain on roof and glass, light wind, distant traffic bed, far siren (never close enough to confuse with a police unit), dock machinery at Docklands, rail-yard creaks at L-02, bar murmur behind The Half Light door.
- **Mix rules:** engine and dialogue are never masked; music ducks 6 dB under dialogue; police siren carries direction and distance; no loud jump-scare stings.
- **Music mood:** restrained, low strings and synth pulse, a single melodic motif that returns; no pop lyric track in the driving loop. Ending B opens the score for the first time; Ending A is quiet and cold.
- **Licence:** no music track without a licence row (section 10). The two STRADA bundled mp3s are replaced and do not ship (Aryan decision, 2026-12-21). Use CC0 or CC BY 4.0 music with a credit row.

## 9. Performance rules (60 fps on the 32 GB laptop)

Target: 60 fps at 1080p on the 32 GB laptop (AMD Radeon Pro 5300M class), High preset as the look default; adaptive scale protects the frame.

| Item | Rule |
| --- | --- |
| Preset | High: render scale 1.0, pixel cap 4.02 MP, mirror 0.64, probe 320 px, shadow atlas 2304 px, draw density 1.0, sight 988 m. Auto may drop to Medium on slow frames. |
| Frame budget | 16.6 ms total; adaptive resolution steps 0.025, floor per preset; frame limit option on |
| Textures | world tiles 1024 px; atlases and sky LUTs up to 2048 / 4096; max 2048 for a new London atlas; decoded set about 250-330 MB (Medium+). No 4096 hero colour map without the HEADMASTER |
| Geometry | hero car 120-165k tris; traffic 12-16k tris; building block under 16k tris, under 25k per district instance; tree LOD0 under 6k tris |
| LODs | near/far foliage swap by dither (no double layer); 3 LODs per hero car and character; sign and prop atlas single draw; 80 m road chunks ahead 13 / rear 7 at High, scaled by preset |
| Reflections | mirror refreshed every frame or every other frame by speed; cube probe one face per frame; shadow atlas split over two frames; shafts 10-22 taps only at High+, fewer below |
| Lights | one sun shadow; max 4 shadow casters total; max 8 local light pools in view; far lamps analytic only |
| Draw calls | merge static street kit per district; instances for all repeating props; no shadow pass on transparent FX |
| Weather | rain 17,736 quads is the cap; cut density, not streak length, on Low/Auto |
| Measure | every perf claim needs a frame-time reading on the target laptop and the phone floor, before and after |

Budget break = a bug. Lower a preset, never the STRADA shader. The measured baseline and the pass/fail gate for the London slice, a character and a cinematic are in [OVERDRIVE_PERF_BASELINE.md](OVERDRIVE_PERF_BASELINE.md). A milestone that misses that gate does not pass.

## 10. Licence rules for any asset or font we bring in

1. **Free only, in writing.** Allowed: MIT, Apache-2.0, CC0, CC BY 4.0 (with credit), SIL OFL (fonts). Never: CC BY-NC, CC BY-ND, paid stores, anything without a licence file or product record. No paid service or asset. No AI-generated images or textures in shipped assets for now (Aryan decision, 2026-12-21); use CC0 photography and CC0 textures. If AI art is ever wanted, Aryan decides first.
2. **Row before use.** Every external asset or font gets a row in `docs/knowledge/assets/licences.md`: date, asset, source URL, licence, files/ids, checker, note. No row, no asset.
3. **Credit line in the game.** Keep the MIT notice for STRADA ("Leonxlnx and Strada contributors"), Three.js 0.180.0 and qrcode-generator. Add a credit line for each CC BY asset and author. STRADA `art/*.py` and `public/` assets are MIT and free to ship or regenerate.
4. **No real brands.** No real car marque, logo, shop name, phone number or person. Fictional marques only (Ashcroft, Vettori, Delacroix); shop names made up; any photo card gets its real names removed. No real flag, ideology or symbol.
5. **Fonts.** Roblox `Gotham` is not licensed for the web. The Overdrive font is **Inter** (SIL OFL 1.1, `https://github.com/rsms/inter`), recorded in the licence table: one family, two weights (Regular 400, SemiBold 600), no italic. Keep the OFL notice with the game.
6. **Music.** The two STRADA bundled mp3s (`Afterglow.mp3`, `Highline.mp3`) are replaced and do not ship: they are not proven free for a paid game (Aryan decision, 2026-12-21). Use CC0 or CC BY 4.0 music with a credit row. No licensed track without a written licence row and Aryan's approval.
7. **Unreal assets.** Nothing from `UnrealProject/Content` (London map, UE materials) is used on the web. The Unreal project stays frozen and untouched.

## 11. Quick QA checks (one screenshot per check)

1. One key light; shadows fall one way; warm lights have fixtures.
2. Road is wet as the preset says and mirrors the scene; lane lines readable in rain.
3. Grade is one per city; HUD stays readable under it; no colour-only meaning.
4. Car reads as a car at 60 km/h and in the garage shot; paint reflects the road.
5. Every character matches the colour anchor and look table in section 2.
6. London reads as London in one shot: terrace roofline, lit windows, wet street.
7. Each story set piece has its one accent and sign text correct.
8. No unlicensed asset, font, track or real brand in frame.
9. 60 fps average on the target laptop at High; no preset drops the STRADA shaders.
10. Any effect with no stated reason is a fail.
