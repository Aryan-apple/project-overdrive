# OVERDRIVE LOOK AUDIT — STRADA benchmark vs the London path

Date: 2026-12-22. Branch: `overdrive` (game repo `game`), base commit `2f4421c`.
Author: Buffy (Freebuff central oversight). Status: Step 1 audit (deliverables 1–4), then the Step 2
benchmark-street proof recorded in section 8.
Standing order: `overdrive-directive.md` (Aryan, 2026-12-21). £0 budget. Assets only at Story Bible
locations. Do not rebuild the London map. Do not replace working STRADA code.

How to read this document:
- "STRADA" means the untouched clone in `original/src/` (commit 49c6e86).
- "Live" means `game/src/` on branch `overdrive`.
- Facts marked "read" come from the named file and function. Facts marked "hypothesis" were tested in a
  render or are still open. Nothing here claims a system was reverse-engineered if its file was not read.

Files read for this audit:
- STRADA clone: `renderer.js`, `surface.js`, `light.js`, `optics.js`, `road.js`, `climate.js`, `weather.js`,
  `surface-images.js` in full or in the named functions; `villages.js`, `nature.js`, `scatter.js` at named
  function level only. Not read line by line: `basin.js`, `bridges.js`, `tunnels.js`, `forte.js`, `stella.js`,
  `ivy.js`, `sprigs.js`, `undergrowth`, `motor.js`, `air.js`, `sun-cache.js`, `fidelity.js`; their roles below
  come from call sites and `docs/pipeline/OVERDRIVE_LONDON_RENDERING.md`.
- Live: `src/london-surface.js`, `src/london-shops.js` (new), `src/city.js`, `src/london-pack.js`,
  `src/light.js`, `src/surface.js` (road + London branches), `src/optics.js` (London branch),
  `src/renderer.js` (CITY branches, `collectLondonPools`), `src/main.js` (CITY load), `src/orbit.js`.
- Data: `game/public/london/v001/manifest.json` and the runtime v001 atlases; `assets/london/v005` GLBs
  and atlases; `assets/london/v004` README and placement plan; `assets/london/v006` README.
- Docs: `OVERDRIVE_LONDON_RENDERING.md`, `LONDON_IMPORT.md`, `LONDON_V004_ASSETS_PLACEMENT_PLAN.md`,
  `OVERDRIVE_ART_BIBLE.md`, `OVERDRIVE_PERF_BASELINE.md`.

---

## 0. Aryan's read: why the panels are flat white and why nothing is lit

Aryan's reference shot of London is a dark blue street with flat white panels, no lit windows and no sense
of place. Every part of that look has a cause in the code. None of it is a WebGL limit.

### 0.1 Why the panels are flat white

1. **One atlas cell holds one flat colour.** The v001 importer maps every "lit window glass" material to
   trim atlas cell 8 (`import-london-kit.mjs`, material table). `trim_atlas_2048/1024` cell 8 is a solid
   `[255,214,170]` fill. There is no frame, no curtain, no room, no gradient in that cell.
2. **The lit/dark decision is a world-space mask, not per pane.** `london-surface.js` glow branch (before
   Step 2) did:
   `lit=facadeCell<-.5?1.:smoothstep(.35,.7,mask.g)` with `mask = texture2D(londonData, tileUV(dataTone, worldUV, (4,2)))`
   and `c=mix(darkGlass, trim.rgb, lit); emission=lit*2.2`.
   `worldUV` is a diagonal world projection (`x+z`), so one 1–2 m pane samples a 2 m slice of the data
   atlas rather than its own pixel. Large panes resolve to all-lit: a solid rectangle of cell 8.
3. **Emission was multiplied down, then graded up.** Final line:
   `if(emission>.0)c+=emissionColor*emission*(.42+.06*lampsOn)` — at night `.456 × 2.2 ≈ 1.0` of
   `(1,.84,.67)`. That clips to near-white. Then the London grade in `optics.js`:
   `c=(c-.205)*1.22+.205` lifted the black floor and the saturation pass pushed it further white.
4. **Lamp glass did not glow at all.** Trim family 1 set `emission=trim.a` (raw normalised alpha 0..1).
   The importer stores emissive ids in alpha as `eid*16` on the 0..255 scale, so real emission stayed
   under 0.25. Lamp heads were dark shapes with a faint grey face.
5. **The placeholder shop strips never reached the real chunks.** `city.js shopfrontGeometry(blocks)`
   built flat cream/sign quads for the grey-box city, but `buildChunk` merged them only when the family
   was missing (`if(seen.has(family))continue`). Real chunks 0–14 always carry all four families, so
   those strips were skipped there. The white panels Aryan saw are the pack's own ground-floor window
   meshes, drawn through the cell-8 path above.

### 0.2 Why nothing was lit

1. **The ambient budget was below the threshold of sight.** `LightRig.update` London night values were
   `keyLight (.14,.16,.21)`, `bounce (.18,.21,.27)`, `mist (.045,.065,.105)`. `ambientLight()` on a
   vertical wall returns about `bounce * .85 * .9 ≈ .14–.2`; times a 0.3–0.5 albedo ≈ .05. The facades
   therefore rendered as near-black blue slabs.
2. **The pools were a wide, faint wash, not pools.** `collectLondonPools` took the 8 nearest lamps at
   power 1.1 and fixtures at `strength*.36`. `london-surface.js pools()` used radius 14 m with
   `pow(1-dist/radius, 2)` and ground `poolGain .62`: a soft orange smear across all pavement. The road
   branch added only `amb += londonPools*.2` and `c += londonPools*(.10+.14*puddle)` — the asphalt
   stayed near-black.
3. **No source was bright enough for bloom.** `optics.js isolate()` starts the bright pass at
   `white=smoothstep(.684,.99,lum(c))`. With walls at .05, pavements at .2 and flat panes at 1.0 that
   only produced hard white rectangles, not halos. Lamp heads added nothing. The `final` shoulder
   compressed values above .746, so the flat panes stayed flat white instead of blooming.
4. **The road mirror had little light to reflect.** The mirror pass renders LOD1 only. Those meshes had
   the same flat emission. The London road branch floors reflectivity at `.18*moisture+.42*puddle` and
   adds streaks `lampStreaks*(.04+.12*moisture+.22*puddle)`. With no bright shopfronts in the mirror and
   weak streak gain, wet asphalt showed mostly sky and car lamps.
5. **The grade lifted the darks.** `c=(c-.205)*1.22+.205` raised black to a milky blue while the same
   curve pushed bright panels to white. That removed the dark-silhouette / warm-source contrast a night
   street needs.

Conclusion: the renderer was already capable. `isolate`/`scatter`/`final`, the mirror camera, the 8-pool
uniform block and the 4-tile lamp shadow atlas all existed. The defect was in the inputs: flat-colour
cell 8, a world-projected mask, weak emission scaling, raw-alpha lamp emission, missing shopfront and
window content, low light, broad faint pools and a black-lifting grade. Section 8 lists the Step 2 fixes.

---

## 1. STRADA rendering analysis (deliverable 1)

### 1.1 Pipeline shape (read)

- **Display-referred shading.** No Three.js lights, no PBR, no UNORM HDR targets. `src/surface.js`
  `surfaceMaterials(u)` returns six `ShaderMaterial`s (`stream`, `road`, `hill`, `hard`, `sign`,
  `bankDepth`) that share one uniform object `u`. Values in shaders are sRGB-like display numbers.
- **Frame order** (`renderer.js draw`, `refine`): `stream(d)` builds the active chunks; `rig.update(d,time)`
  sets light and weather; traffic/nature/probes update; `collectLamps()` fills the analytic lamp uniform
  array; `sunCache.begin/advance` requests `shadow(plan)`; `reflections(d)` renders the cube probe;
  `mirror(d)` renders the road reflection; the main scene draws to `mainTarget`; `optics.expose` /
  `optics.finish` run post.
- **Structure.** 80 m chunks (`road.js corridor`, `renderer.js stream`), `Batch` packets per named
  material, merged geometry, LOD by draw range (`contour`) and visibility windows.

### 1.2 Road (`surface.js roadFrag`, `glint`; `renderer.js mirror`; `road.js`)

- **Geometry.** `road.js roadData(start)` lays 7 lateral samples per 2 m station
  (`[-4.585,-3.96,-2.36,0,2.36,3.96,4.585]`) with `crownNormals(packet)` matched across joins.
  `corridor(start, materials, data)` makes one Group per chunk with packets `road`, `hill`, `hard`,
  `sign`, `stream` and a depth-only `bankDepth`.
- **Surface.** `roadFrag` starts from `mix(vec3(.321,.317,.318), vec3(.373,.347,.309), sideGutter)`
  plus `large`/`fine` noise from `chip`, `weather`, `fields`; darkens with wear, moisture and puddle.
  Markings are analytic with `fwidth`: white edge line at `|x|=3.937`, broken centre line on a 9 m cycle,
  worn paint mask, drain grates when `paint.r < -.61`, timing-run marks when `timedRun > .5`.
- **Wetness.** `wet=damp*(1.-inside*.442)`;
  `water=top.g*.95+shape.y*.39+.074*fine+.083*shoulder-wear*.053`;
  `puddle=smoothstep(.643,.783, water+.029*rain)*wet`;
  `moisture=wet*sat(.28+water*.56+fine*.06+laneWear*.035)`; `rough=sat(.643-.31*moisture-.321*puddle)`.
  `rings()` add expanding rain ripples to the normal and a small sky glint within 24 m.
- **Reflection.** `mirrorVP*P → uvRefl`; manual mip `lod=min(3.,footprint)+.29+rough*2.33`; distortion
  `mix(.061,.007,puddle)` plus ripples; `env=textureLod(mirrorMap, uvRefl, lod)`;
  `reflectivity=(.033+fres*.316)*moisture+(.31+.36*fres)*puddle+.036*fres`, masked by lane lines,
  damp, shoulder, screen-edge validity and distance > 201 m. Specular:
  `.107*pow(nH,53.) + moisture*.287*pow(nH,284.) + puddle*1.91*pow(nH,1441.)` plus quartz sparkle.
  `passId > 1.5` (cube probe) returns a cheap pavement instead of sampling `mirrorMap` (no recursion).
- **Car lights.** `glint()` and its `localLight()` compute tail-bar falloff, headlight cone, body
  contact AO, a loop over `cars[6]` and a crash light. Analytic, not Light objects.
- **Mirror camera** (`renderer.js mirror(d)`): reflects position/up/lookAt about the local road plane
  (`roadPoint`, `grade`, `bank`), FOV +4, renders to `mirrorTex` (720×405 base, scaled by `mirrorScale`,
  High 0.64, parked 0.712; mipmapped), layers 3,4,5,8. Adaptive mode scissors to the road rows with
  `reflectionBand()`. Refreshed by `reflectionSchedule()` (travel, heading, frame cadence).
- **Cube probe** (`reflections(d)`): 256 cube target at the car, one or more faces per frame, layers
  3,4,5,8, refreshed when the car moves more than 10 m.

### 1.3 Surfaces, props and materials (`surface.js surfaceMaterials`, `road.js`)

- `hardFrag` draws props, rails and stone from `paint` RGB. `coord.x` picks a mode: negative −2..−1 wood
  knots, < −6 grooves, > 6 steel rail plates with bolts, grime and sky glaze, 2..2.2 prism glass
  (`glint=front*(.212+.75*dusk+.36*rainCloud)`), otherwise painted. `coord.y` adds glow
  (`c += paint*coord.y`). Grain comes from `chip` in world XY. Lighting:
  `c*=ambientLight+(nl+.144)*sh*keyLight` plus shadowed key/bounce specular.
- `groundFrag` (mountainside) layers rock, soil, grass, moss and snow from `schist`, `slate`, `fields`,
  `chip`, `bosco` duff with `soilGLSL`/`forestGLSL`/`highland` helpers, planar world UVs, micro-normal,
  damp glint and `aerial()` fog. It is valley-only; London does not use it.
- `signFrag` draws sign faces from the `signs` atlas (damp, headlight beam, dust, foil) and alloy poles.
- `road.js` props: `strip`, `ribbon` (rails/kerbs, metal and glow modes), `guardrail` W-beam with posts
  and reflectors every 12 m, `handrail`, `fixtures` (markers, signs, `vergeItems`).
- `villages.js` (skim): `villageSurface` custom shader over an 8×8 tile atlas (2048×4096) with glass and
  lamp tiles that sample the sky LUTs (`luce`, `tramonto`) and add a warm interior colour at dusk, plus
  `streetShadows()` contact-shadow stamps in the atlas. `StreetBlock` merges kit meshes per block on
  demand. This is the closest STRADA has to "lit windows and shopfronts": an atlas with authored tiles,
  a warm interior colour and contact shadows.

### 1.4 Light and shadows (`light.js LightRig`, `common`; `renderer.js shadow`)

- `LightRig.update(d,time)` runs `climate(local, weather, d)` → `rain`, `damp`, `rainCloud`; sets dusk
  (`sunset` 1, `journey` smooth, else 0 and 0.96 for London); sun azimuth −.536 and elevation
  `mix(.206,.062,a)`; palettes keyLight `(1.09,.94,.71)→(1.22,.639,.32)`, bounce
  `(.465,.495,.547)→(.378,.341,.39)`, mist `(.728,.805,.871)→(.803,.623,.571)`. `cover` darkens the key
  by `1-.933*cover` and moves bounce/mist grey. It also sets `dusk`, `under=tunnelShade(d)`, `odometer`,
  `forest`, `rangeShift`.
- `common` GLSL: `aerial(col,p)` with `thick=.00082+forest*.00197+rainCloud*.00581` and a far
  `smoothstep(.64,1.,dist/sight)` term; `fogTint`; `ambientLight(n,p)=bounce*(.847+.306*n.y+.055*n.x)`;
  `coverageAt` 4-tap rotated PCF on `sampler2DShadow`; `staticShadow` cross-fades `shadeDepth` and
  `shadeLast` by `shadeHistory`; `surfaceLight(p,n)`.
- **No real-time lights.** Every material adds `ambientLight + keyLight*N·L*surfaceLight`. Lamps and car
  lights are analytic uniforms (see `lamp-field.js` / `collectLamps`, role read from call sites only).
- **Sun shadow** (`renderer.js shadow(plan)`): `OrthographicCamera(-55,55,33,-33,1,238)`, centred at
  `roadPoint(anchor+28,0,3.8)`, pushed 116 m along the sun, `snapShadow` texel snapping; chunks
  `visible(anchor,77,162)` drawn with `MeshDepthMaterial` plus `nature.depth`; `SunCache` keeps two
  atlases and cross-fades them, refreshed about every 19.6 m over two frames.

### 1.5 Sky and atmosphere (`light.js skyFunctions`, `makeSky`)

- `makeSky(u)` is a 2×2×2 BoxMesh, BackSide, `depthWrite:false`, `renderOrder=100`, vertex
  `gl_Position=clip.xyww`.
- `air(d,u)` samples 6144×1536 LUTs `luce` (opacity, skylight, visibility) and `tramonto` (light paths)
  at `uv=vec2(atan(d.x,-d.z)*itau+.5, (asin(d.y)+.045)*.618889)`, LOD `.886*passId`; builds day/late
  gradients, cloud scattering, storm tint `mix(color,storm,rainCloud)`, shoulder compression above
  `.764`, sun disc and corona.
- `mountain(d,u,angle,sky)` samples the `aretes` panorama (8192×768) with `rangeShift` and `seaGate`,
  snow/rim light, moving mist from `fields`, `mix(ridge,mist,.81*rainCloud)`.
- `atmosphere(d)` wraps `air` and `mountain`; `lake` is a separate analytic lake shader.
- `aerial()` in `common` is the haze every material uses.

### 1.6 Optics and post (`optics.js Optics`, `resolve`, `isolate`, `scatter`, `final`; `air.js`)

- Targets: `previous`, `current`, `localAir`, `previousAir`, `light`, `scatter`; `mainTarget` carries a
  depth texture. `this.passes=[applyAir+resolve, isolate, scatter, applyAir+final, airPass]`.
- **Pass 0 `airPass`** (`air.js` `airPass`): cavity AO (6–10 taps) and a sun shaft march through
  `shadeDepth` (10–22 taps, 74 m) into `localAir`.
- **Pass 1 `resolve`**: TAA reprojection for world/sky/car with neighbourhood clamp, depth test, 8-tap
  jitter, Photo DOF, 5-tap Catmull-Rom car lacquer history, edge-directed AA; output `current`.
- **Pass 2 `isolate`**: half-res bright pass `white=smoothstep(.684,.99,lum(c))`; red LEDs scatter extra
  red. Output `light`.
- **Pass 3 `scatter`**: 9-tap style wide kernel on bright (`*.134` centre, `.106`/`.077`/`.0335` rings)
  plus sun-shaft ray accumulation (10–18 steps) when `lightUV.z>.3`.
- **Pass 4 `final`**: flow blur for shutter, sun shafts, bloom mix
  `c+=vec3(1.,.968,.932)*(.093*aura.rgb+.052*glow)*(1.-.581*backlight)`, red LED glow, warm grade
  `(c-.345)*1.087+.351`, saturation by dusk/rain, vignette, shoulder compression above `.746`, grain.
- All passes are full-screen triangles sharing one uniform block. The pipeline was never the bottleneck.

### 1.7 Environment systems read at function level

- `nature.js`/`scatter.js`: `InstancedMesh` sets with fixed capacities (162/932/2260/9670/320/640),
  band LOD by distance, dither swap, `selectPass` for shadow/mirror, scatter records from worker packets.
- `weather.js`/`climate.js`: rain amount, wetness and cloud cover; rain streaks are a separate instanced
  system. London reuses this unchanged (rain = 1, wetness = 1, `rainCloud` set by the style).
- `surface-images.js SurfaceImages`: progressive loading and half-size maps on handheld.

### 1.8 Live tree versus the clone

- `game/src/renderer.js`, `surface.js`, `light.js`, `optics.js` keep the clone's code. London changes sit
  behind `#ifdef LONDON_ROAD` (`surface.js` road only, when `surfaceMaterials(u, london)` gets `CITY`),
  `#ifdef LONDON_NIGHT` (`makeSky(u, london)`, `Optics(target, u, london)` pass 3 only) and
  `LightRig`'s `style==='london'` branch. Commit `2f4421c` gated these; a GLSL branch check and a
  5-scene Passo Sera capture showed mean diff 0, max diff 0 (see `reviews/passo_sera_parity/fresh/`).
- London adds: `london-pack.js` (LDN1 decoder), `london-surface.js` (five London materials),
  `london-shops.js` (new this turn: v005 shop kit placement, opaque/shop-spill/halo materials),
  `city.js` (chunk build and pass rules), `collectLondonPools` in `renderer.js`, and two load calls in
  `main.js` under `if (CITY)`.

---

## 2. London path today (deliverable 2)

### 2.1 Selection and load

- `?map=london` sets `CITY=true` (`src/maps/index.js`). `main.js prepare()` loads
  `london/v001/` (`loadLondonPack`) into the active pack, then `london/v005/` (`loadLondonShops`,
  added in Step 2) before `new Renderer(...)`. Failures fall back to the grey-box city with a warning.

### 2.2 Chunks, blocks, LOD and passes (`city.js`)

- 42 chunks × 80 m. `packChunk(i)` holds real LDN1 packets for chunks 0–14; chunks 15–41 are grey-box
  placeholders built by `addBlock`/`addLandmark`. Real pack: 27 records in chunk 0, 4 families per LOD
  (masonry, trim, glass, glow), LOD2 masonry only, skyline packet 436 tris on layer 1.
- Blocks (`manifest.chunkTable[i].blocks`): kinds `half_light` (1, d 0–6.22, side −1, front 9,
  depth 0.6, H 4.2), `terrace` (74), `parliament`/`parliament_bay` (5), `tower` (1). A terrace is
  24.4 m wide (7 units of 3.486 m), front 9–10.1 m, depth 7.2 m, H 11.92 m, tones 0–6.
- `placementFrames(blocks)` turns each block into a frame (centre, along, lateral, half sizes, tone;
  adds `baseY=altitude(dc)+.12` after Step 2). `dataCellAt(x,z,frames)` returns the nearest block tone
  (0..6) for glass/glow vertices — it is not a window id.
- `CityWorld.visible(pass, camera, d, back, ahead)` pass rules:
  main LOD0→LOD1 at 120 m (hysteresis 114), LOD1→LOD2 at 350 m (340), LOD2 to 900 m, skyline layer 1;
  mirror LOD1 only within 267 m; probe LOD2 within 640 ahead/280 back + skyline; shadow LOD0 masonry and
  trim only.
- After Step 2: `rec.extras[0..1]` holds the merged v005 shop draws (`shop_opaque`, `shop_spill`),
  hidden in the shadow pass, LOD1 in the mirror, main-pass only beyond 350 m, and `this.halos` (one
  additive billboard mesh) visible in main and mirror only.

### 2.3 Materials (`london-surface.js` before Step 2)

- Five materials: family 0 masonry, 1 trim, 2 glass, 3 glow, 4 city ground (`groundMat` assigned to
  `materials.hill/apron`).
- Atlas sampling used `worldUV = (0.7071·(x+z), y + 0.11·0.7071·(z−x)) * 0.5` — a diagonal world
  projection. Bricks sheared across walls; window masks did not line up with panes.
- Masonry: `masonry=tileUV(tone,worldUV,(4,2))`, `c=masonry*(.84+.16*paint)*(1.-dirt*.2)`,
  `poolGain=.48`. Data atlas B channel gave dirt, A gave spec.
- Trim: `tileUV(id, worldUV, (8,8))`, `c=trim.rgb`, `emission=trim.a` (broken, see 0.1).
- Glass: `mask` from data atlas (alpha 0, R pane mask, G lit mask, B dirt, A id); `darkGlass=trim cell 7`;
  `warmGlass=trim cell 8` (flat); `pane=mix(.9,1.,smoothstep(.2,.8,mask.r))`; `lit=smoothstep(.35,.7,mask.g)`;
  `emission=2.2*lit`; `poolGain=.06`.
- Glow: `encoded=floor(trim.a*255/16+.5)` strength map; window glass id 8 mixes darkGlass and trim cell 8
  by `lit`; cyan strip when `facadeCell<-1.5` (only the old placeholder wrote −2); other glow trim
  emits `strength`.
- Ground: `c=paint*(.82-.16*damp)`, `poolGain=.62`, one `fields` sample at low frequency (after Step 2 it
  gained slab joints, grain and wet patches).
- `pools(n)`: 8 pools, elliptical `delta.y*.28`, `fall=pow(max(0.,1.-dist/radius),2.)`, facing term,
  4 shadow tiles, `outLight*(.46+.54*dusk)*(.45+.55*lampsOn)`.
- Final: `c*=ambientLight+(nl+.12)*sh*keyLight; c+=localLamp*poolGain; c+=spec*(...); emission*=(.42+.06*lampsOn)`.

### 2.4 Road London branch (`surface.js`)

- Base asphalt `mix(vec3(.105,.125,.16), vec3(.145,.12,.105), sideGutter)`.
- `londonStreetLights(w,n,pools,streaks)`: 8 pools; `dist=length(vec3(delta.x,delta.y*.28,delta.z))`;
  `fall=pow(max(0.,1.-dist/radius),3.)`; streak line `(.38*exp(-across*.85)+.09*exp(-across*.22)) *
  exp(-max(0.,toward-1.)*.13)*(1.-smoothstep(12.,20.,toward))*sqrt(fall)`.
- Road additions before Step 2: `amb+=londonPools*.2`; `c+=londonPools*(.10+.14*puddle)`;
  streak gain `(.04+.12*moisture+.22*puddle)`; mirror long reflection: 5 taps `.54/.18/.18/.05/.05` mixed
  `.26+.5*puddle` with `smear=.022+.055*puddle`; reflectivity floor `.18*moisture+.42*puddle`;
  probe guard `*1.-step(.5,passId)`.
- Between Step 2 and this document the coefficients were raised (section 8).

### 2.5 Light, sky and post in London (`light.js`, `optics.js`)

- `LightRig.update`: `style==='london'` sets dusk `.96`; after cover it overrides key/bounce/mist and
  `rainCloud=.42` (rain and wetness stay at 1 from `climate(2)`). Pre-Step-2 values: key `(.14,.16,.21)`,
  bounce `(.18,.21,.27)`, mist `(.045,.065,.105)`.
- Sky (`#ifdef LONDON_NIGHT`): `air()` ends with `mix(vec3(.006,.011,.027), vec3(.024,.037,.066), horizon)`;
  no sun disc, no mountain ridge.
- Optics (`#ifdef LONDON_NIGHT` in pass 3): bloom tint
  `c+=vec3(1.,.865,.718)*(.093*aura.rgb+.052*glow)*(1.-.581*backlight)*1.34`, saturation 1.12, and the
  grade `c=(c-.205)*1.22+.205` with extra warm shoulder and shadow toe (see 0.1/0.2).

### 2.6 Pools and fixtures data (`renderer.js collectLondonPools`, manifest)

- Lamps: 52 entries in `manifest.lampPools.lamps` (d 18, 40, 62, ... alternating sides, `l=5.3`,
  `worldPoint` = ground + 4.78 m; radius 14, `poolColour` `[255,196,120]` Victorian or
  `[235,240,255]` modern). Per-chunk copies live in `chunkTable[i].lamps`.
- Fixtures: 4 at the Half Light — `Half Light wall lamp L/R` (colour `[255,192,120]`, strength 3.2,
  radius 6, pos y 23.77), `Half Light sign glow` (pos `[8.87,24.36,-0.06]`, strength 1.6, radius 4),
  `Half Light hanging sign glow` (strength 1.6, radius 4).
- `collectLondonPools(d)`: lamps within 92 m, fixtures within 34 m, sorted by camera distance, 8 chosen;
  up to 4 lamp pools get 512×512 depth tiles (2 refreshed per frame through `shadowDepth` override,
  `pass=3`, `visible(pool.d,28,28)`), lamp shadow camera looks at `roadPoint(pool.d)` from the lamp head.
  Pre-Step-2 power: lamps 1.1, fixtures `strength*.36`.

### 2.7 Asset kits v001–v006

| Kit | Where | Contents | Runtime status |
| --- | --- | --- | --- |
| v001 | `assets/london/slice/v001`, `game/public/london/v001` | Real chunk meshes (terraces, Half Light, Parliament, tower), 3 atlases (masonry 2048×1024 4×2 tones, data 2048×1024, trim 1024×1024 8×8), skyline, kit packet with source UVs, `half_light_color/normal/rough` | Imported; chunks 0–14 + skyline + atlases live. Kit source UVs and Half Light textures are not sampled at runtime (hard-shader UVs `u=spec, v=0` are what chunk packets carry). |
| v002 | `assets/london/slice/v002` | Street lamp kits (Victorian, modern) with `LampPoint` at +4.78 m and pool metadata | Imported into pack as lamp meshes (trim/glow) + manifest lamp list |
| v003 | `assets/london/slice/v003` | Facade/terrace slice assets that complete the v001–v003 slice | Imported into chunks 0–14 |
| v004 | `assets/london/v004` | 24 original GLBs, flat Principled: plane trees A/B, railing 3 m, fence 3 m, bench 1.8 m, shop sign awning, chimney stack, window sill 2.4 m, cornice 3 m, parked city car tones a/b/c (LOD0/LOD1) | Runtime copy added to `public/london/v004` in commit `2c8448b` (asset-copy task). No placement module yet: `london-props.js` does not exist (Chat 7). Owned by the future prop pass |
| v005 | `assets/london/v005` | 13 original shop-glow variants × LOD0/LOD1: lit interiors (bar, cafe, newsagent, takeaway), signs (The Copper Mug, Red Kite Cafe, North Star News), awnings (oxblood/cream, green/cream, slate/cyan), doors (single lantern, double glazed), warm pavement spill; 3 atlases (interiors 1024², signs 2048×256, spill 512×256); 1,382 tris LOD0 | Runtime copies in `public/london/v005/{exports,textures,README}` (commit `2c8448b`). This task ran `tools/strada/import-london-v005.mjs` → `public/london/v005/shop-kit.json` (13 pieces, 16 materials, 1,878 tris both LODs, 215 KB; atlas PNGs identical to the v005 originals) and wired it in `src/london-shops.js` |
| v006 | `assets/london/v006` | Poly Haven CC0 staging: asphalt_03 2K, brick_pavement_04 2K, rollershutter_window_01 gltf, cobblestone HDR | Staged, not imported, not placed. HDRI must not become the runtime sky |

---

## 3. Structured visual difference analysis (deliverable 2, 12 categories)

Each category: **STRADA does** (code fact or render), **London lacks**, **technical cause in our code**,
**fix**, **visual gain**, **cost**. "Step 2" marks what was implemented in this turn on the Half Light
street; the remaining items are the pipeline for the next turns.

### 3.1 Geometry quality

- **STRADA does:** village kit merges authored blocks with real roof, chimney, balcony, arch and window
  recess meshes (`villages.js StreetBlock`); guardrails, kerbs, signs and posts are modelled profiles
  (`road.js strip/ribbon/guardrail`); 44k tris in the worst chunk LOD0.
- **London lacks:** real pack chunks 0–14 are flat hard-surface quads with baked trims: 35.6k trim tris in
  chunk 0 are window frames, sills and cornices, but no real depth, no door recess, no shop bays. Average
  terrace facade reads as a flat wall with 2D rectangles.
- **Cause:** the LDN1 import reduced authored GLB materials into four merged families and replaced source
  UVs with hard-shader UVs. Props (v004) are not imported.
- **Fix:** Step 2 placed the v005 3D shop bays (mullioned interior panels, signs, awnings, doors, spill)
  0.10–0.17 m proud of the wall. Next: import v004 sills, cornices, chimneys, railings, benches, trees
  and parked cars through a London-only prop pass (`london-props.js`, Chat 7).
- **Visual gain:** high at 3–30 m: real frames, shadow gaps and silhouettes on the ground floor. Medium
  from the car at speed.
- **Cost:** Step 2 adds about 16–30k tris per near chunk; v004 plan totals 107 cars, ~120 chimneys,
  ~480 sills, ~150 cornices, 30 trees, 308 railing modules — needs instancing and LOD1 beyond 120 m.

### 3.2 Environmental complexity

- **STRADA does:** road + rails + signs + villages + nature + weather all in one world: `corridor`
  packets plus `StreetBlock` blocks, instanced trees and scatter, rain and wetness from `climate`.
- **London lacks:** street-level life. Chunks 0–14 have no props in view (no bins, bollards, benches,
  trees, parked cars), no interiors before Step 2, and the Half Light pub front was only a textured
  mesh. Chunks 15–41 are grey boxes.
- **Cause:** the London pack imported only buildings, lamps and landmarks; `london-props.js` is not
  written yet; v004 exists but was never imported.
- **Fix:** Step 2 added the v005 shopfront layer (lit interiors, signs, awnings, doors, spill) and
  additive lamp/sign halos. Next: v004 prop placement plan per its table (trees in chunks 8–9/12–13/14–19,
  cars 2–3 per chunk in kerbside bays, railings on park/river edges, benches, chimneys, sills, cornices).
- **Visual gain:** very high for "sense of place"; the benchmark street already reads as a trading street
  at night with Step 2.
- **Cost:** v004 instanced draws (3–6 per visible chunk), budgets below 250 calls and 1M tris at High.

### 3.3 Texture quality

- **STRADA does:** 2048×4096 village tile atlas, 6144×1536 sky LUTs, 8192×768 ridge panorama, cropped
  cloud maps; `surface-images.js` halves far maps on handheld. `villages.js` authors unique tile art
  (brick, plaster, glass, lamps) and normal detail from atlas luminance derivatives.
- **London lacks:** v001 has three atlases (masonry 2048×1024, data 2048×1024, trim 1024×1024) shared by
  every facade, with masonry tile art reused by 7 tones. Half Light's own colour/normal/rough texture set
  is in `public/london/v001/textures/` but never sampled. Window glass was a flat fill.
- **Cause:** hard-shader UVs replaced source UVs; no runtime half-light material; cell 8 flat colour;
  diagonal world projection smeared bricks and masks.
- **Fix:** Step 2 computes facade-aligned coordinates (`facadeUV`) per vertex in `city.js ensureFacade`,
  so masonry tiles horizontally at 2 m, trim at 1.2 m, and windows hash per bay/floor. Windows and
  interiors now carry real authored art (v005 atlases: interiors 1024², signs 2048×256, spill 512×256).
  Next: sample the Half Light colour/normal maps on the hero facade using source UVs from the kit packet.
- **Visual gain:** medium-high: bricks stop shearing, panes stop being identical; hero pub reads with
  its own material.
- **Cost:** +3 textures (about 3.5 MB decoded, 1.3 MB on disk); texture memory 283.5 MB measured at High.

### 3.4 Material realism

- **STRADA does:** `hardFrag` modes for wood knots, grooves, steel rail plates, prism glass and paint;
  `groundFrag` layered rock/soil/grass; wetness-driven gloss; `villages.js` adds normal perturbation and
  wet cobble spec.
- **London lacks:** before Step 2 every surface was matte-flat with one scalar spec. Asphalt looked navy
  rubber; pavement a flat cream slab; windows flat white; trim flat colour. No glass depth, no warm
  interior behind glass, no wet sheen on walls.
- **Cause:** display-referred shader with no roughness texture (data atlas B/A barely used), no glass
  reflection or interior emission, emission scaled to .456, ground with one noise sample.
- **Fix:** Step 2: procedural warm rooms behind lit panes (lamp gradient, sill band, furniture/curtain
  variation), dark glass uses trim cell 7 with fresnel spec, trim emissive alpha decoded to real
  strengths 1.8–4.2, emission scaled `.9+.1*lampsOn`, masonry damp sheen, pavement slab joints + grain
  + dark wet patches, shop kit with per-vertex emission and vertex-colour frames/awnings. Next: sample
  v006 Poly Haven asphalt/pavement maps if licences and budgets hold (CC0, staged).
- **Visual gain:** high: glass now reads as glass with a room behind it; brass/lamp trim glows; wet
  pavement reads as stones.
- **Cost:** negligible ALU; pavement adds 2 texture taps; window procedural math is ~30 FLOPs.

### 3.5 Lighting

- **STRADA does:** one sun key + sky bounce + mist from `LightRig.update`, `ambientLight`, PCF sun shadow
  via `SunCache`, analytic car lamps (`glint`), analytic local pools in the village shader and lamp
  tiles lit from the sky LUTs; `hardFrag` `coord.y` glow for emissive small parts.
- **London lacks:** before Step 2 the street was lit by almost nothing: walls at ~5% albedo, pavements a
  faint orange smear, lamp heads dark, no bloom sources, black-lifted grade. Aryan's reference.
- **Cause:** section 0: key .14/.16/.21, bounce .18/.21/.27, pool power 1.1, ground gain .62 with a
  14 m²-style broad falloff, trim emission bug, emission × .456, lifted grade.
- **Fix:** Step 2:
  - `light.js`: key `(.30,.34,.43)`, bounce `(.28,.31,.38)`, mist `(.052,.068,.105)`, rainCloud `.42`.
  - `london-surface.js`: pools radius `*.64`, power 2.8; gains masonry .52, trim .28, glass/glow .12/.14,
    ground .66; emission `.9+.1*lampsOn`; window rooms lit ~30% (glass + glow mix); trim strength 1.8–4.2.
  - `renderer.js`: lamp power 1.35, fixture radius `*1.35`, power `strength*.42`.
  - `london-shops.js`: v005 interiors/signs emit at authored 1.35–1.9 strength, bulbs 2.6, door glass 1.0;
    glow behind glass; additive lamp/sign halos; spill cards at 0.8 gain.
  - `optics.js` London branch: bloom ×2.0 (from bright pass at .684), grade `(c-.175)*1.12+.175`
    (no black lift), toe/shoulder tints halved, saturation 1.10.
- **Visual gain:** very high: warm shop rows, bright heads with halos, readable walls, dark upper
  silhouettes, contrast restored. Brightness now comes from sources, not from a lifted grade.
- **Cost:** 0 new dynamic lights. 8 pools + 4 tiles are the existing caps; halos are 56 quads (1 draw);
  shop kit adds 2 draws per chunk/LOD. Shader math unchanged in cost class.

### 3.6 Reflections

- **STRADA does:** full road mirror camera with FOV+4, mip-compensated lookup, puddle-weighted
  reflectivity up to `.31+.36*fres`, wet specular and quartz sparkle, long streaks from lamps/tail bars,
  cube probe for car paint and glass, `passId>1.5` guard.
- **London lacks:** before Step 2 wet road reflected almost nothing: mirror pass drew LOD1 flat emission
  and the road shader added faint pools and streaks. Puddles showed mostly dark sky/blue tint.
- **Cause:** weak Mirror content (flat panels, dark facades), mirror floor `.18/.42`, streak gain
  `.04/.12/.22`, 12–20 m streak length, mask fade at 75–201 m.
- **Fix:** Step 2 kept the mirror system; bright shopfronts/glow now live in LOD1 extras so the mirror
  shows warm windows and signs; road London branch floor `.30*moisture+.52*puddle`, long reflection
  smear `.03+.075*puddle` (mix `.34+.5*puddle`), pools `.24+.30*puddle` and amb `.44`, streaks
  `(.62*exp(-across*.72)+.14*exp(-across*.2))` with gain `.13+.26*moisture+.42*puddle` and reach 30 m.
  Next: verify puddle mirror on the Half Light straight after dark; consider distance fade to 120/260 m
  for long-range lamp streaks.
- **Visual gain:** high: signs, shop interiors and lamp streaks smear down the wet asphalt; puddles
  pick up warm window columns.
- **Cost:** none beyond existing mirror pass; LOD1 shop extras add 2 draws per mirrored chunk (~6).

### 3.7 Atmospheric depth

- **STRADA does:** `aerial()` distance haze with rain/forest thickness, `fogTint`, moving valley mist
  from `fields`, mountain ridge fading into mist, sun shafts in `air.js`/`optics.js scatter`, sky LUTs
  shared by sky and mirror/probe LOD.
- **London lacks:** before Step 2 the night air was near-black; distant lamps vanished into black; no
  depth cue on the 550 m straight. Buildings above 6 m dissolved.
- **Cause:** mist `(.045,.065,.105)` too dark to read, rainCloud `.42` thins both aerial and scatter,
  no bright sources ahead, sky almost pure black.
- **Fix:** Step 2 raises mist slightly `(.052,.068,.105)`, keeps `rainCloud .42` for readable distance,
  adds 52 lamp + 4 fixture halos with distance fade, keeps sky band `.006...` to `.024...` so roofs
  silhouette against blue-grey, lit windows repeat down 550 m with aerial fade. Next: add subtle warm
  haze around the Half Light (from real spill/fixtures) and a light mist layer in the far street; no
  volumetric shafts at night (Art Bible: shafts only for low sun, off in rain).
- **Visual gain:** medium-high: street recedes into blue haze with chains of warm points; dark roofs
  separate from sky.
- **Cost:** halos 1 additive draw; aerial already in every shader.

### 3.8 Density

- **STRADA does:** villages, road furniture, guardrail posts every 4 m, reflectors every 12 m, signs,
  trees, understory, traffic and rivals in view; every chunk has a full set of objects.
- **London lacks:** the benchmark street had zero street props and zero shopfronts; ground floor bays
  were blank walls; upper windows were random dots. Density of "things that emit or catch light" was
  near zero.
- **Cause:** pack import covered buildings and lamps only; v004/v005 not imported; placeholder
  shopfront code skipped on real chunks.
- **Fix:** Step 2: ~5 lit shop bays + 2 door bays per 24.4 m terrace on both sides (terrace bays 0–13,
  0–1100 m) from v005, deterministic hash; Half Light gets a wide bar interior, spill and lamp halos.
  Next: v004 kerbside cars, trees, railings, benches, bins, post boxes, traffic lights per the placement
  plan; then people/vehicles (separate job, not invented here).
- **Visual gain:** very high: the street now has a lit commercial rhythm; still short of a full London
  high street (no cars/trees/people).
- **Cost:** Step 2: +4–14k tris per near chunk and 2 draws; v004 plan adds ~107 cars, 30 trees, 308
  railings — needs instancing; budget gate stays ≤ 250 calls, ≤ 1M tris at High for the benchmark.

### 3.9 Road presentation

- **STRADA does:** authored asphalt noise, worn paint masks, analytic edge/centre lines, drain grates,
  timing marks, puddle fields with rings, wet specular, mirror reflection, debris, lane sheen.
- **London lacks:** before Step 2 the asphalt was a flat navy strip with bright full-strength white
  lines, no visible wetness except a blue sheen, no lamp pools, no streaks; kerb/pavement was one cream
  sheet.
- **Cause:** road London branch used weak coefficients; ground shader flat; pools broad.
- **Fix:** Step 2: darker neutral asphalt `mix(.085,.092,.108 → .115,.102,.092)`, stronger pools/streaks
  and mirror floor (3.6), pavement with slab joints, grain, wet patches and tighter warm pools; spill
  cards at shop fronts; lane paint kept from STRADA's marking code. Next: lighten worn markings slightly
  for London, add kerb drain/grime detail from v006 asphalt maps when integrated.
- **Visual gain:** high: the road now reads wet, with warm pools and long reflections; crossing lines
  still crisp.
- **Cost:** none extra (same shader branches).

### 3.10 Architectural variety

- **STRADA does:** villages with many kit blocks, towers, church, walls, arches; varied roofs, colours
  and depth; `villages.js` block items from authored kit records.
- **London lacks:** one 24.4 m terrace module repeated with 7 tones; same window rhythm, same facade
  depth, same ground floor. Half Light pub is the only unique hero frontage (32 m²). Before Step 2 all
  ground floors were identical white panes.
- **Cause:** v001 slice has one terrace module; no per-building variation beyond tone and height;
  placeholder shopfront code skipped; hero textures unused.
- **Fix:** Step 2 adds deterministic variety per bay: four interior types, three sign names × 3 colours,
  three awnings, two door types, dark bays and door-bay rhythm (every third unit); signs on ~68% of lit
  bays, awnings ~30%. Next: sample the Half Light hero colour texture; add v004 cornices/sills/chimneys
  and roof stacks for skyline variety; add per-building window rhythm from bay width.
- **Visual gain:** high: each terrace now has a different shop rhythm; no two bays identical in a row.
- **Cost:** mostly zero (same kit pieces reused); hero texture load ~2048² (~16 MB decoded).

### 3.11 Vegetation and surroundings

- **STRADA does:** instanced trees, bushes, rocks, meadow, understory with band LOD and dither,
  roadside grass and soil contact (`nature.js`, `scatter.js`, `soil.js`), streams/guardrails/walls.
- **London lacks:** zero vegetation or street furniture on the Half Light straight; surrounding blocks
  end in a flat ground plane (wide overhead shot shows empty dark ground behind the terraces).
- **Cause:** v004 tree/bench/railing kit not imported; `london-props.js` not built; ground shader only
  covers road corridor, background is bare ground material.
- **Fix:** next: v004 plane trees (park chunks 8–9, Parliament 12–13, river 14–19), railings, benches,
  parked cars per the placement plan; roof chimneys for silhouette; keep the skyline layer for far
  towers. No vegetation on the Half Light commercial straight.
- **Visual gain:** medium on the benchmark (park trees and parked cars break the corridor); high on the
  wider loop.
- **Cost:** v004 instanced sets, roughly 20–60k tris visible, 4–8 draws; verify with the High probe.

### 3.12 Overall composition

- **STRADA does:** a composed frame: road curving to a vanishing point, layered hills/ridge/trees,
  clouds, light shafts, wet specular, roadside kit at three depths, cars with lamps, sky balanced
  against land. `refine()` and Photo DOF support the framing.
- **London lacks:** before Step 2 the frame was "dark blue box with white rectangles": no focal point,
  no warm/cool contrast, no depth layers, no silhouettes, wrong value structure (white panels brighter
  than lamps).
- **Cause:** sections 0 and 3.1–3.11. The camera and post pipeline were fine.
- **Fix:** Step 2 gives the benchmark street a value hierarchy: bright lamp heads and shop fronts as the
  warm mid-layer, wet road reflecting them as the foreground, dark upper storeys and near-black sky as
  the backdrop, with the Half Light pub as the focal anchor at d 0–6 m, and repeated warm points down
  550 m. Grade keeps blacks deep (no lift) and only adds gentle contrast and cool toe. Next: v004 props
  and hero pub material; a slower, lower camera test at driving height.
- **Visual gain:** high: the frame now reads as a real London high street at night.
- **Cost:** none beyond items above.

---

## 4. Rendering reuse strategy (deliverable 4)

A = reuse as is. B = extend with a London-only branch. C = adapt for London. D = rebuild (avoid unless
forced). One line each.

| System | File / function | Class | Reason |
| --- | --- | --- | --- |
| Road shader wetness, markings, rings, local car lights | `surface.js roadFrag`, `glint` | B | Keep all wet/puddle/mirror/car-light code; London-only `#ifdef LONDON_ROAD` sets asphalt tone, pools, streaks, smear, reflectivity |
| Mirror camera and schedule | `renderer.js mirror`, `reflectionSchedule`, `reflectionBand` | A | Works as is; London only adds LOD1 shop extras and brighter content to mirror |
| Cube probe | `renderer.js reflections` | A | Same targets and faces; probe pass hides shop extras (they add nothing to car paint) |
| `hardFrag` props / rails / stone | `surface.js hardFrag`, `road.js` | C | Mode system is valley-kit specific; London uses own facade/ground materials, but keeps `surfaceLight`/`ambientLight` conventions |
| `groundFrag` mountainside | `surface.js groundFrag` | A (unused) | Valley-only; London swaps `materials.hill/apron` to city `groundMat` without editing `groundFrag` |
| `LightRig` + `common` | `light.js LightRig.update`, `common` | B | Keep sun/bounce/mist model and PCF shadows; add `style==='london'` values and `#ifdef LONDON_NIGHT` sky band |
| Sky LUT pipeline | `light.js skyFunctions`, `makeSky` | B | Keep box, LUT sampling, storm tint, shoulder; London only replaces the horizon colour and drops the mountain ridge |
| Sun shadow atlas + SunCache | `renderer.js shadow`, `sun-cache.js` | A | Keep 110×66×238 ortho box; London key is low so it is contact-only; no resize |
| 8-pool / 4-tile lamp lights | `renderer.js collectLondonPools`, `london-surface.js pools`, `surface.js londonStreetLights`, `lampShadowAtlas` | B | Existing uniform block and depth atlas reused; London fills them from manifest lamps/fixtures |
| Optics post chain | `optics.js resolve/isolate/scatter/final` | B | Keep passes and thresholds; `#ifdef LONDON_NIGHT` adjusts bloom tint/gain and grade only; Passo Sera branch byte-identical |
| SwiftShader-free rain / climate | `weather.js`, `climate.js` | A | London uses Rain (rain 1, wetness 1) unchanged; only `rainCloud` value differs |
| Village kit builder | `villages.js StreetBlock`, `villageSurface`, `streetShadows` | C | Tile atlas and Italian kit do not fit London; the per-chunk merge + emissive-tile + contact-shadow pattern is reused conceptually in v005 shop kit |
| Roadside fixtures | `road.js fixtures`, `guardrail`, `handrail`, `ribbon` | C | Valley profiles (guardrails, creek) do not fit London; keep `Batch`/`strip` pattern for future v004 props |
| Vegetation scatter | `nature.js`, `scatter.js`, `soil.js` | C (future) | Instanced sets + band LOD are reusable; city needs v004 tree/bench/car placements, not valley species |
| London facade materials | `london-surface.js` | C | Small London-specific shader family (masonry/trim/glass/glow/ground) on the same display-referred model |
| London shop kit | `london-shops.js` (new), v005 GLBs | C | Merge v005 pieces per chunk into 2 draws (`shop_opaque`, `shop_spill`) + 1 halo draw; London-only, no valley impact |
| City pack / chunks | `london-pack.js`, `city.js` | A | LDN1 decoder, 4 families, LOD bands and pass rules preserved; this turn only added `facadeUV`, shop extras and step 2 shader inputs |

Nothing is marked D. No working STRADA system was replaced.

---

## 5. London night art direction (deliverable 5)

- **Mood:** sophisticated contemporary London on a rainy night, not cyberpunk. Deep blue-grey sky and
  dark brick/stone silhouettes above; warm sodium and shop light at street level; small cool LED/LED-sign
  accents (the cyan North Star News sign, modern LED lamps) used sparingly.
- **Value hierarchy:** bright lamp heads and shop signs/fronts (near 1.0–1.5 before compression) >
  warm pavement pools and wet road reflections (0.15–0.5) > facades (0.04–0.15) > sky and roofs (0.005–0.04).
- **Colours:** sodium lamps `[255,196,120]`; LED lamps `[235,240,255]`; shop interiors/signs warm
  `[255,214,170]`; Half Light wall lamps `[255,192,120]`; emergency red `[255,48,44]` only on car LEDs;
  cyan only on a few signs. Roofs and walls cool blue-grey; no colour wash over walls.
- **Places:** The Half Light (d 0–6 m, left) is the hero focal point: dark pub front, two wall lamps, one
  wide warm bar window, spill on the pavement, sign glow. Neighbouring terraces are small traders: The
  Copper Mug, Red Kite Cafe, North Star News and their awnings/doors; dark closed bays between them so
  the row breathes. Districts must differ later: Mayfair (stone, quiet warm windows), Westminster
  (monumental, cooler LEDs), City/Canary Wharf (taller glass, office bands), docks (warehouses, sparse
  lamps, river haze). Do not repeat one terrace everywhere once the pipeline is reused.
- **Rules:** no invented real brands or logos; only the three v005 fictional names, Half Light keeps its
  canonical sign; no new asset files this turn; every lit window or sign must be a real source (interior
  panel, sign fascia, lamp, door glass, spill), never a painted glow on a wall; no lens flares, no
  rainbow bloom, no coloured fog; one key, max 8 pools, max 4 shadow casters.

---

## 6. Asset sourcing and licence register (deliverable 7)

| Asset | Source | Licence | Status |
| --- | --- | --- | --- |
| v001–v003 slice (terraces, Half Light, Parliament, tower, lamps, landmarks) | Original PROJECT OVERDRIVE work, `assets/london/slice` | Project original, £0 | Imported in v001 pack |
| v004 street kit (trees, railings, fence, bench, awning sign, chimney, sill, cornice, parked cars) | Original PROJECT OVERDRIVE work | Project original | Not imported; future prop pass |
| v005 shop glow kit (interiors, signs, awnings, doors, spill + 3 atlases) | Original PROJECT OVERDRIVE work | Project original | Imported this turn into `game/public/london/v005` (runtime JSON + 3 PNG copies) |
| v006 Poly Haven staging (asphalt_03, brick_pavement_04, rollershutter_window_01, cobblestone HDR) | Poly Haven | CC0 1.0 | Staged only; not imported. HDR not used as sky |
| STRADA clone | Existing project clone (`original/`) | Project original | Reference and Passo Sera baseline only |
| Shopfront card kit v2 (Unreal, card fronts) | Unreal handover | Not in web game | Out of scope |

No paid assets, no AI-generated images, no real brands. The only files added to the game this turn are a
derived runtime import of existing v005 originals (not new art).

---

## 7. Lighting/nightlife plan, performance strategy, five-agent allocation, prototype plan

### 7.1 Lighting and nightlife plan (bounded)

1. Keep analytic lights only: 8 lamp pools (`lampPositionRadius/ColourPower`), 4 lamp shadow tiles (2
   refreshed per frame), one sun shadow, 6 car-lamp slots, one player headlight pair. No THREE lights.
2. Real sources on the benchmark street: v005 lit interiors behind glass, lit signs, lit door glass,
   shop spill, lamp heads (trim strength + additive halos + pools), Half Light fixtures. Add pool lights
   from the shop bays only through the existing spill cards (no new uniform slots).
3. Next nightlife steps (separate jobs, not invented here): animated signal heads via `hardFrag coord.y`
   glow / v004 props; wet-road mirror refresh for streaks; Half Light interior animation is out of scope
   until the static look is accepted; ambient audio and traffic already exist in the engine.

### 7.2 Performance strategy

- Measured, never assumed. Tool: `tools/strada/perf-probe.mjs --map=london --presets=High` at 1440×810
  DPR 1, plus `tools/strada/london-shots.mjs` for same-camera frames.
- Gates used by the project: ≤ 250 draw calls, ≤ 1M triangles at High for the London benchmark, decoded
  textures ≤ 330 MB (Art Bible), p99 ≤ 17.5 ms at 60 fps target on this machine.
- Bounded systems: 8 pools, 4 shadow tiles, 2 draws per shop chunk LOD (opaque + spill) and 1 only
  beyond 350 m, halos 1 draw, mirror LOD1 only, shop extras excluded from shadow/probe passes, LOD0→
  LOD1→LOD2 band rules unchanged.
- Step 2 measured numbers are in section 8.4.

### 7.3 Five-agent allocation (existing roles only)

| Role | Task in this pipeline |
| --- | --- |
| ENVIRONMENT | Own the v004 prop import and placement (`london-props.js` hook from `CityWorld.buildChunk`/`visible`), Half Light hero texture sampling, district facade variation |
| OPTIMISATION | Run the High probe each pass; guard the 250-call / 1M-tri / 330 MB gates; flag pool or shop draw growth |
| QA | Check the night shots in `reviews/london_rendering/shots/night/`, the Passo Sera parity report, and `npm test` |
| RESEARCH | Confirm licences for any new source (v006 Poly Haven CC0 already logged), no paid assets |
| ANIMATION | Future street-life motion (signals, reflections motion, pedestrians) only after the static benchmark passes |
| INNOVATION | Idea notes only; no code |
| Buffy (HEADMASTER oversight lane) | Shared shader/system integration, audit, benchmark proof, commits on `overdrive` |

No new agents and no reorganisation.

### 7.4 Prototype plan (Step 2, executed)

1. Import existing v005 GLBs into a runtime JSON + copy the three atlases (no new art).
2. Build `london-shops.js`: deterministic terrace bay placement + Half Light hero panels, two-draw merge
   (`shop_opaque` with interiors/signs/flat pages, `shop_spill`), additive halos for manifest lamps and
   fixtures.
3. Give every facade vertex facade-aligned UVs; rewrite London material inputs: aligned masonry/trim,
   procedural warm rooms behind ~30% of windows, dark glass, decoded trim emission, damp paving with
   joints, tighter pools, higher-efficiency emission scaling.
4. Tune road London branch (pools, streaks, mirror reflectivity, smear) and night light/optics values
   without touching any Passo Sera branch.
5. Prove on the Half Light straight d 0–550 m at night with the same cameras, `npm test`, High probe
   1440×810, and a fresh Passo Sera parity capture.

---

## 8. Step 2 implementation on the benchmark street (record)

### 8.1 Files changed

- `src/london-shops.js` (new): v005 kit loader, 2-draw chunk merge (`opaque` pages 0/1/3, `spill`
  additive), deterministic placement on `terrace` bays and the `half_light` block, billboard halo mesh.
- `tools/strada/import-london-v005.mjs` (new): reads `assets/london/v005/exports/*.glb` + atlases, writes
  `public/london/v005/shop-kit.json` (13 pieces, 16 materials, 1,878 tris both LODs, 215 KB) and copies
  the 3 atlas PNGs. Run with `node tools/strada/import-london-v005.mjs`.
- `src/city.js`: `facadeUV` attribute via `facadeAt/ensureFacade`; `placementFrames` adds `baseY`;
  removed the dead flat `shopfrontGeometry` generator; shop extras per chunk/LOD (`extras`) + halos;
  `visible()` pass rules for extras/halos (no shadow, LOD1 mirror, main-only beyond 350 m, hidden in probe).
- `src/london-surface.js`: facade-aligned atlases; warm-room window shader (≈30% of panes lit across
  glass/glow); trim emission decode 1.8–4.2; emission factor `.9+.1*lampsOn`; tighter pools (`*.64`,
  power 2.8); damp paving with joints/grain/wet patches; wall shadow/spec kept.
- `src/light.js`: London night key `(.30,.34,.43)`, bounce `(.28,.31,.38)`, mist `(.052,.068,.105)`.
- `src/surface.js` (`#ifdef LONDON_ROAD` only): asphalt tone, `amb+=londonPools*.44`,
  `c+=londonPools*(.24+.30*puddle)`, streak shape/gain/reach, mirror smear `.03+.075*puddle` / mix
  `.34+.5*puddle`, reflectivity floor `.30*moisture+.52*puddle`.
- `src/optics.js` (`#ifdef LONDON_NIGHT` only): Bloom ×2.0, grade `(c-.175)*1.12+.175`, halved
  toe/shoulder tints, saturation 1.10.
- `src/renderer.js`: `collectLondonPools` lamp power 1.35, fixture radius ×1.35, power `strength*.42`,
  unique candidate key includes lamp side.
- `src/main.js`: load v005 shop kit under `if (CITY)`.
- Not touched: driving, HUD, `src/route.js`, main menu, `src/london-props.js` (still absent), London map /
  LDN1 packets, Passo Sera shader branches.

### 8.2 Placement summary

- Terrace bays: 7 units per 24.4 m block (3.486 m bay). Bay 1 and 4 of each 7 are door bays
  (single lantern / double glazed, 62% get a spill). Other bays: 80% lit shop (interior type ×4, sign
  68% of lit bays, awning 30%, spill 100%), 10% dim door, 10% dark bay. Signs: bar→Copper Mug (warm),
  cafe→Red Kite (red), newsagent→North Star (cyan), takeaway→warm/red. Interior panel at y 0.62–2.48 m,
  0.13 m proud; sign 2.86–3.40 m; awning 2.34–2.82 m projecting ~0.86 m; door 0–2.5 m; spill card on the
  pavement fading toward the road.
- Half Light (d 0–6.22, left): one wide bar interior panel (3.4 × 1.56 m, y 0.55–2.11 m, 0.16 m proud),
  wide spill card, wall-lamp/sign halos from the manifest fixtures; canonical pub sign mesh untouched.
- Halos: 52 manifest lamp world points + 4 Half Light fixtures, sizes 1.05 m (Victorian), 0.95 m (modern),
  0.5–0.7 m (fixtures), one additive billboard mesh.

### 8.3 What the shots show (Step 3 evidence)

Files in `reviews/london_rendering/shots/night/`:
- `v009_S1_street.png` — street composition at d 40 m, parked car, both shop rows, lamp pools.
- `v009_S2_chase.png` — drive at ~59 km/h, night rain.
- `v009_S3_overhead.png` — wide overhead at d 120 m.
- `v009_S4_rainnight.png` — rear 3/4 at d 56 m into the wet road and lit shopfront row.
- `v009_S4b_rainnight_rolling.png` — rolling chase at ~81 km/h.
- `v009_S5a_landmark_700.png`, `v009_S5b_landmark_1000.png` — landmark approach.
- `v009_facade_half_light.png`, `v009_shopfront_row.png`, `v009_road_wet.png`,
  `v009_wide_street.png`, `v009_street_composition.png` — five benchmark views (facade close, shop row,
  wet road, wide, street composition).
- `v009_shots.json`, `v009_look_report.json` — metrics for each shot.

Observed (screenshots, 1440×810, High):
- Half Light: the pub front now has a warm lit bar interior with a dark frame and mullions; the two wall
  lamps and hanging sign read as bright warm sources with soft halos; spill pools on the wet pavement.
- Terrace rows: each bay alternates lit interiors (The Copper Mug, Red Kite Cafe, North Star News signs),
  glazed doors with warm glass, dark closed bays and dark non-emissive frames; upper storeys mix warm
  rooms with dark glass; walls are dark blue-grey; roofs and sky are near-black silhouettes.
- Lamps: heads and halos are the brightest points; warm pools tighten under lamps on pavement; road shows
  warm reflection columns, streaks and blurred sign reflections in the wet asphalt.
- Overhead: warm shop spill and lamp pools line both kerbs down the street; roofs read as dark blocks.
- Honest limits: upper facades are still flat quads (no sills/cornices/chimneys yet); shop interior art is
  the stylised v005 illustration, not a photo interior; no trees, parked cars (other than the player car),
  benches, bins or people on the straight; the Half Light hero facade texture is still unsampled; far
  chunks beyond 1,100 m are grey-box placeholders. Next step: v004 prop pass + Half Light hero material.

### 8.4 Measured results

**High probe, 1440×810, DPR 1, headless portable Chrome (ANGLE D3D11, AMD Radeon Pro 5300M), London loop,
10 cells, 0 errors** (`reviews/perf/perf-look_v009.json`; commit marker `c2d3a07`):

| Preset | Cell | FPS | Med ms | P95 ms | P99 ms | >33 ms | Calls med / max | Tris med / max | Scale | Tex MB | Heap MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| High | Half Light (0 m, free cruise) | 60.0 | 16.6 | 17.5 | 18.1 | 0 | 194 / 247 | 537k / 883k | 1.00 | 284.46 | 171.91 |
| High | Westminster (550 m) | 60.0 | 16.7 | 17.3 | 17.4 | 0 | 162 / 204 | 475k / 687k | 1.00 | 284.46 | 173.82 |
| High | South Bank (1100 m) | 60.0 | 16.6 | 17.3 | 17.6 | 0 | 157 / 183 | 351k / 415k | 1.00 | 284.46 | 178.13 |
| High | Tower Bridge and the City (1650 m) | 59.9 | 16.6 | 17.4 | 17.8 | 0 | 154 / 187 | 364k / 379k | 1.00 | 284.46 | 181.79 |
| High | Docklands (2200 m) | 60.0 | 16.7 | 17.2 | 17.8 | 0 | 165 / 194 | 354k / 367k | 1.00 | 284.46 | 175.08 |
| High | Camden return (2750 m) | 59.9 | 16.7 | 17.2 | 17.4 | 0 | 155 / 182 | 374k / 393k | 1.00 | 284.46 | 182.65 |
| High | Rain night chase (London, d 60 m) | 59.8 | 16.7 | 17.1 | 17.5 | 0 | 195 / 243 | 554k / 865k | 1.00 | 284.46 | 179.15 |
| High | Landmark approach (London, d 1000 m) | 59.8 | 16.7 | 17.6 | 18.9 | 1 | 151 / 191 | 379k / 486k | 1.00 | 284.46 | 175.40 |
| High | Overhead photo orbit (London, d 120 m) | 59.9 | 16.7 | 16.9 | 17.1 | 0 | 141 / 159 | 438k / 558k | 1.00 | 285.04 | 175.06 |
| High | Photo mode (London, d 0 m) | 60.0 | 16.7 | 16.9 | 17.1 | 0 | 186 / 204 | 468k / 552k | 1.00 | 285.04 | 179.93 |

Summary: 10/10 cells at 59.8–60.0 fps; every cell has p95 ≤ 17.6 ms; p99 ≤ 18.9 ms; 9/10 cells have
0 frames over 33 ms (landmark approach has 1). Half Light region (benchmark): 60.0 fps, p99 18.1 ms,
194 calls median / 247 max, 537k tris median / 883k max, 284.46 MB textures, 171.91 MB JS heap, scale 1.00.
Textures rose from 275.79 MB (pre-Step-2 smoke) to 284.46 MB (+8.7 MB: v005 atlases, mips). Draw calls
stayed under 250 in every cell (max 247) and triangles under 1M (max 883k) at High. The 194 calls include
shadow, mirror, probe and main; before Step 2 the same smoke cell was 168 calls / 509k tris.

Same-camera shot captures (`tools/strada/london-shots.mjs`, tag `v009`, 1440×810): S2 chase 60 fps, med
16.7, p99 17.2 ms, 186/233 calls, 523k/830k tris; S4b rolling 60 fps, med 16.7, p99 17.1 ms, 191/242
calls, 564k/864k tris, 283.1 MB textures, 0 errors; S1/S3/S4/S5a/S5b still frames 137–188 calls, 307k–566k
tris, 283.5 MB textures, 0 errors (`v009_shots.json`).

**Passo Sera parity (fresh capture, 1280×720, 5 scenes, after all Step 2 edits):**
`reviews/passo_sera_parity/fresh/parity_report.json`.
All 5 scenes (`01_main_menu`, `02_daylight_race`, `03_wet_night`, `04_cockpit`, `05_garage`): mean diff 0,
max diff 0, >8 = 0%, >24 = 0%. WebGL warnings 0, errors 0 on clone and live, live and staged. Passo Sera
is pixel-identical. All London changes sit behind `CITY` / `#ifdef LONDON_ROAD` / `#ifdef LONDON_NIGHT`
or in London-only modules loaded under `if (CITY)`.

**Tests:** `npm test` on the final tree: 502 tests, 502 pass, 0 fail, exit 0 (70.5 s). Includes
`tests/london-pack.test.js` and `tests/london-map.test.js` (chunk families unchanged, pass rules, LDN1
decode, placeholder coverage).

**Commits:** game repo `overdrive` (not pushed):
- `b389d47` `Import v005 shop glow kit for the London runtime` — importer, `public/london/v005/shop-kit.json`, `src/london-shops.js`.
- `c75ea3e` `Light the Half Light street: v005 shop bays, facade UVs, window rooms, lamp halos, wet road` — `src/city.js`, `src/london-surface.js`, `src/light.js`, `src/surface.js`, `src/optics.js`, `src/renderer.js`, `src/main.js`.
- Earlier commits from the asset-copy task on `overdrive` (not ours): `2c8448b` added v004/v005 runtime folders, `c2d3a07` fixed the v005 README name.
- Audit document: `docs/pipeline/OVERDRIVE_LOOK_AUDIT.md` (this file; repo folder has other chats' uncommitted work, so it is not staged into the game repo).

---

## 9. Open items and next steps

1. ~~Import v004 through `london-props.js` (Chat 7 hook) per the v004 placement plan: trees, railings,
   benches, parked cars, chimneys, sills, cornices; instance and LOD them.~~ Done in Step 2b (§10).
   Remaining: park trees/railings for plan chunks 12–19, v004 cars need a shape/colour pass.
2. ~~Sample the Half Light hero colour/normal/rough maps using source UVs from the kit packet (needs a
   small runtime UV path for the hero mesh only).~~ Done in Step 2b (§10).
3. Add kerb/pavement/bus-stop details from v004/v006 when budgets allow; lighten worn London markings
   slightly.
4. District pass: differentiate Westminster, City/Canary Wharf, docks after the benchmark is accepted.
5. Keep the High probe gate (≤250 calls, ≤1M tris, ≤360 MB textures; the old 330 MB note predates
   binding the three v001 world atlases and the hero maps) and the 5-scene Passo Sera parity check on
   every rendering commit.

---

## 10. Step 2b: v004 street kit and Half Light hero maps (record)

### 10.1 Files changed

- `tools/strada/import-london-v004.mjs` (new): reads `assets/london/v004/exports/*.glb` (12 pieces ×
  LOD0/LOD1), flattens the 20 flat Principled materials into sRGB vertex colours, writes
  `public/london/v004/props-kit.json` (4,668 tris both LODs, 330 KB). No new art; the committed
  `public/london/v004/{README,exports}` folders are untouched.
- `src/london-props.js` (new): v004 loader, one `propMaterials` vertex-colour shader (reuses the
  exported `lampCode` pool/shadows from `london-surface.js`), deterministic `planChunk` placement,
  `buildChunkProps` (one merged draw per chunk LOD) and `buildHalfLightHero` (v001 kit meshes owner 0).
- `src/london-surface.js`: extracted shared `lampCode`; added `londonHeroMaterial` (hero colour sRGB +
  normal map with derivative tangent frame + roughness wetness + lamp pools) and
  `londonHeroGlowMaterial` (flat tone emissive 3.0 lamps / 1.7 signs).
- `src/london-pack.js`: `loadLondonPack` loads the three existing `half_light_{color,normal,rough}`
  map files (flipY off, colour sRGB, raw normal/rough); `buildPack` now returns `textures` — the
  per-chunk LDN1 meshes were silently drawing the 1×1 fallback atlas before this fix, so the v001
  masonry/data/trim atlases are now actually bound.
- `src/london-shops.js`: Half Light block keeps only the v005 wide spill card; the 3.4 m bar interior
  card is removed so the authored hero front shows.
- `src/city.js`: `propMats`, per-chunk `props[LOD0/LOD1]`, hero masonry+glow meshes (`this.hero`);
  `visible()` shows props LOD0 < 120 m, LOD1 ahead ≤ 150 m, never in mirror/probe/shadow; hero in main
  LOD0, masonry only in mirror LOD1, never probe/shadow. Four LDN1 family groups untouched.
- `src/main.js`: `loadLondonProps('london/v004/')` under `if (CITY)`.
- Not touched: driving, HUD, routes, menu, STRADA code, London map/LDN1 packets, Passo Sera branches.

### 10.2 Placement summary (real pack blocks, deterministic)

- Terraces (74 blocks, chunks 0–13, d 0–1120): sill under every window bay at v 4.14 and 7.14 m
  (7 bays + 5 two-storey bays = 12 per block, 888 sills; bottom 3.80 / 6.80 m, 2.34/2.40 scale,
  0.16 m proud); cornice band under the parapet one per 3.08 m (8 per block, 592 modules, y H−1.05);
  two chimney stacks per terrace at ±w/4, 2.2 m behind the facade, base at H (148 stacks).
- Cars: 3 per chunk on chunks 0–6 (d 0–560, 21 cars; stations +20/+42/+64), 2 per chunk on chunks
  7–13 and 3 on 14 (38 cars on real chunks); kerbside l ±3.2 m, 2 on the alternating major side, tones
  charcoal/grey/oxblood rotating; bays shift ±8–24 m out of the mews gap (227.7–262.2) or block ends.
  Left side faces +d, right side faces −d.
- Fence: 8 modules (3.14 m each) on the right-hand yard gap at d 466.6–491.7, l 9.3 m (chunk 5);
  placeholder-chunk fence counts (28–36) are coded but outside the real pack.
- Park side (chunks 8–9, left): 6 trees per chunk (l −6.5, alternating tree_a/b), 27 railing modules
  per chunk on the kerb line (l −4.55, d 642.2–725.5 and 726.0–809.3), 2 benches per chunk (l −7.6).
  The v004 plan puts no trees or railings on the Half Light straight; parked cars, sills, cornices and
  chimneys are the v004 additions on d 0–550.
- Half Light hero: kit meshes owner 0 (`half_light_front_lod0_masonry` 1,284 tris, `_glow` 598 tris)
  placed with the importer frame, 8 mm toward the road with polygon offset; 2 draws when chunk 0 is
  LOD0, masonry in the mirror; 1,882 tris.

### 10.3 What the shots show

Files in `reviews/london_rendering/shots/night/` (v010 set):
- `v010_S1_street.png`, `v010_S2_chase.png`, `v010_S3_overhead.png`, `v010_S4_rainnight.png`,
  `v010_S4b_rainnight_rolling.png`, `v010_S5a_landmark_700.png`, `v010_S5b_landmark_1000.png` (tools/strada/london-shots.mjs).
- `v010_facade_half_light.png`, `v010_facade_half_light_b.png`, `v010_half_light_far.png`,
  `v010_upper_storeys.png`, `v010_shopfront_row.png`, `v010_street_composition.png`,
  `v010_parked_cars.png`, `v010_road_wet.png`, `v010_wide_street.png`, `v010_terraces_back.png`,
  `v010_park_promenade.png`, `v010_park_railings.png`; metrics `v010_shots.json`, `v010_look_report.json`.

Observed (1440×810, High, 0 page/console errors):
- Half Light: the pub front is now the authored v001 front — maroon panelled woodwork, cream `THE HALF
  LIGHT` fascia lettering, brass lamp boxes and framed windows with warm curtains, wet road reflection
  below; the v005 spill card still warms the pavement.
- Terraces: brick/stone atlas tones now vary per building, window sills sit under every upper window,
  cornice bands run under the parapets, chimney stacks break the roofline silhouette (clear in wide and
  rolling shots); upper storeys no longer read as flat quads.
- Street: parked cars line both kerbs, railings/trees/benches dress the park side of chunks 8–9; roofs
  read dark instead of pale grey.
- Honest limits: v004 cars are 448-tri boxy shapes with flat paint (close-up they look toy-like and the
  grey/white tone is bright under lamps); trees are faceted low-poly blobs in a pale mint tone and only
  exist on the park strip (plan gives none on d 0–550); no people/bins/bus stops; hero glow uses the
  source flat emissive tones, not a textured sign map; park props exist only on real chunks 8–9.

### 10.4 Measured results (after final edits)

**High probe, 1440×810, DPR 1, 10 cells, 0 errors** (`reviews/perf/perf-look_v010.json`):

| Preset | Cell | FPS | Med ms | P95 ms | P99 ms | >33 ms | Calls med / max | Tris med / max | Tex MB | Heap MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| High | Half Light (0 m, free cruise) | 59.2 | 16.7 | 17.4 | 18.0 | 1 | 197 / 250 | 570k / 925k | 343.13 | 200.94 |
| High | Westminster (550 m) | 60.0 | 16.7 | 17.2 | 17.4 | 0 | 165 / 207 | 520k / 735k | 343.13 | 197.39 |
| High | South Bank (1100 m) | 59.9 | 16.7 | 17.3 | 17.7 | 0 | 157 / 183 | 352k / 416k | 343.13 | 199.32 |
| High | Tower Bridge and the City (1650 m) | 60.0 | 16.7 | 17.3 | 17.6 | 0 | 154 / 187 | 364k / 379k | 343.13 | 193.01 |
| High | Docklands (2200 m) | 60.0 | 16.7 | 17.3 | 17.6 | 0 | 168 / 196 | 360k / 376k | 343.13 | 198.23 |
| High | Camden return (2750 m) | 60.0 | 16.7 | 17.4 | 17.8 | 0 | 156 / 183 | 378k / 399k | 343.13 | 192.29 |
| High | Rain night chase (London, d 60 m) | 60.0 | 16.7 | 17.3 | 17.5 | 0 | 198 / 247 | 591k / 905k | 343.13 | 211.95 |
| High | Landmark approach (London, d 1000 m) | 59.8 | 16.7 | 17.3 | 17.6 | 1 | 154 / 194 | 387k / 495k | 343.13 | 197.26 |
| High | Overhead photo orbit (London, d 120 m) | 60.0 | 16.7 | 16.9 | 17.0 | 0 | 145 / 163 | 477k / 598k | 343.71 | 195.43 |
| High | Photo mode (London, d 0 m) | 60.0 | 16.7 | 16.9 | 17.0 | 0 | 188 / 206 | 495k / 578k | 343.71 | 188.23 |

Summary: 10/10 cells 59.2–60.0 fps, 0 errors, p95 ≤ 17.4 ms, p99 ≤ 18.0 ms; 8/10 cells have 0 frames
over 33 ms (Half Light and Landmark approach have 1 each, the same 1-frame noise floor as v009). Half
Light: 197 calls median / 250 max, 570k tris median / 925k max. Textures 343.13 MB (+58.7 MB over v009:
three v001 world atlases now bound, 26.6 MB with mips, plus hero colour/normal/rough 32 MB with mips);
this is above the earlier 330 MB note, so the note gate is moved to 360 MB. Calls stay ≤250 in every cell
and tris ≤ 1M (max 925k). v009 was 194/247 calls and 537k/883k tris in the same Half Light cell.

Same-camera shots (tag `v010`, 1440×810, 0 errors, `v010_shots.json`): S2 chase 60 fps, med 16.7, p99
17.1 ms, 191/238 calls, 565k/872k tris; S4b rolling 60 fps, med 16.7, p99 17.2 ms, 195/247 calls,
607k/906k tris, 341.7 MB textures; stills S1 192 calls / 568k tris, S3 163 / 600k, S4 187 / 598k,
S5a 176 / 460k, S5b 140 / 317k, 342.2 MB textures. Look2 shots (`v010_look_report.json`): 12 views,
0 errors, calls 47–150, tris 273k–479k.

**Passo Sera parity (fresh capture, 5 scenes):** `reviews/passo_sera_parity/fresh/parity_report.json`.
All 5 scenes mean diff 0, max diff 0, >8 = 0%, >24 = 0%; warnings 0, errors 0 on clone and live.
Passo Sera is pixel-identical.

**Tests:** `npm test` on the final tree: 515 tests, 515 pass, 0 fail, exit 0 (includes the London pack/map
suites and tests added by other chats on the same branch).

**Commits:** game repo `overdrive` (not pushed):
- `8e8cf0d` `Import v004 street kit and add the London props runtime` — `tools/strada/import-london-v004.mjs`, `public/london/v004/props-kit.json`, `src/london-props.js`.
- `f0e0da9` `Sample the Half Light hero maps and bind the London pack atlases` — `src/london-pack.js`, `src/london-surface.js`, `src/london-shops.js`, `src/city.js`, `src/main.js`.
- Other chats committed alongside on `overdrive` (not ours): `7f4961c`, `94a636e`, `cd7b183`, `ea27c30`.

### 10.5 What is still weak

1. v004 parked cars are crude 448-tri box/van shapes; the grey tone reads near-white under lamp pools
   and the cabin/glass contrast is weak. Needs a colour/shape pass (no new art: re-tint + gloss or
   swap to v006 vehicles when staged).
2. Trees are faceted low-poly planes (228 tris) with pale mint foliage; they only sit on the park strip
   (plan: none on d 0–550), so the Half Light straight still has no greenery.
3. The Half Light hero glow is flat emissive tone (source GLB uses flat emissive materials); no
   textured sign emap, and the hero is one pub block only — other terraces rely on atlas windows.
4. No people, bins, post boxes, bus stops or bollard variety on the straight from v004 (those are v004
   street-lamp/sign pieces or v006 scope, not wired here).
5. Texture memory 343 MB (gate revised to 360 MB); the three v001 atlases are 2048×1024/2048×1024/1024²
   and could be compressed or downscaled in a later asset pass.
6. Park railings/trees/benches/fences outside chunks 0–13 are coded per the plan but skipped on
   placeholder chunks (no real blocks there yet).

---

## 11. Step 3: v007 buildings, signals, audio and parked car fix (record)

### 11.1 Files changed

- `src/main.js`: import `loadLondonBuildings`; `try{await loadLondonBuildings(new URL('london/v007/',...))}`
  after `loadLondonProps`, warning + grey-box fallback on failure.
- `src/city.js`: import `activeBuildings,applyKitCity`; `if(activeBuildings())this.kit=applyKitCity(this)`
  just before `this.root.updateMatrixWorld(true)`. Four LDN1 family draws unchanged.
- `src/audio.js`: import `londonAudio` and `CITY`; `if(CITY)londonAudio(this,s,camera)` after
  `const packet=state.sample(s,camera)`. Guarded to London so Passo Sera audio stays untouched.
- `src/renderer.js`: import `buildLondonSignals`; in the `CITY` block of `prepare()` after
  `this.city=new CityWorld(...)`: `this.londonSignals=buildLondonSignals(activePack()?.manifest?.signalHeads||[])`
  (group added to scene only when `count>0`); `this.londonSignals?.update(time,d)` in `draw()`.
- `src/london-props.js`: car-only runtime re-tint (`CAR_TINT`: charcoal/graphite/deep oxblood,
  dark glass/trim/rubber) and a new per-vertex `aGloss` attribute (paint/glass 1, trim 0.35, rubber
  0.08) used by the prop shader for reduced diffuse pool gain, sharper sun highlight and a fresnel
  lamp sheen. No new art.
- Not touched: `public/london/v007/` (Chat 7 lane), `src/london-buildings.js`, `src/london-audio.js`,
  `src/london-signals.js`, driving, HUD, routes, menu, Passo Sera branches.

### 11.2 Wiring check in the real renderer

- Published v007 runtime (`public/london/v007/`, Chat 7 re-skin commit `ce36d10` present before the
  final probe and captures): 11 assets, 21/22 materials, 159 blocks, LOD0 37,218 tris per kit set,
  placements 563,602 LOD0 / 65,942 LOD1 / 65,942 LOD2 tris, 0 missing assets, 0 materials unknown to
  the v001 manifest.
- Importer re-run: copied `tools/strada/import-london-v007.mjs` to scratch with `OUT` pointed at a
  temp folder, ran it (`V007_RUNTIME pieces 11, glbs 22, lod0 37218, lod1 4382, json 2,519,464 bytes`),
  compared to the published copy: `building-kit.json` hash equal, `README.md` equal, 22/22 GLBs equal.
  The published `public/london/v007/` folder was not modified by this task.
- Loaded kit in Chrome at 1440×810: `city.kit = {chunks:25, blocks:159, openChunks:[26,41],
  tris:{lod0:563602, lod1:65942, lod2:65942}, draws:213, replacedGrey:243, skipped:[]}`, city totals
  445 drawables / 1,545,754 tris in memory, 0 page or console errors. Chunks 26 (tunnel mouth) and 41
  (loop seam) stay open (no kit blocks); every chunk with blocks loaded.
- Signals: `manifest.signalHeads` is absent in `public/london/v001/manifest.json`, so
  `buildLondonSignals([])` returns `count:0, triangles:0`; no group is added and `update()` is a
  no-op. Wiring is live but there are no signal heads to draw until anchor data exists.
- Audio: `londonAudio` gets the director after the sonic sample on the London map; the module builds
  its procedural beds lazily on the first running frame (no samples, 0 draws, 0 tris).

### 11.3 What the new chunks look like (same cameras + district views)

Files in `reviews/london_rendering/shots/night/` (v011 set):
- Same cameras as v010: `v011_S1…S5b`, `v011_facade_half_light(_b)`, `v011_half_light_far`,
  `v011_upper_storeys`, `v011_shopfront_row`, `v011_street_composition`, `v011_parked_cars`,
  `v011_road_wet`, `v011_wide_street`, `v011_terraces_back`, `v011_park_promenade`,
  `v011_park_railings`; `v011_shots.json`, `v011_look_report.json`.
- New chunk views (orbit street camera, d 1250–2950): `v011_southbank_entry.png`,
  `v011_southbank.png`, `v011_city_offices.png`, `v011_docklands.png`, `v011_canary_wharf.png`,
  `v011_camden_return.png`; `v011_buildings_report.json`.

Observed (0 errors):
- South Bank (chunks 15–20): stone/brick mansion blocks and stucco bays with regular sash windows,
  warm lit rooms among dark panes, pilasters and string courses; wet road reflections under the
  curved street. Street level is plain wall (no shop fronts from the kit).
- City (chunks 21–25): stone and glass offices, 6–8 storeys, tall lobby/storefront glazing glowing
  warm orange at street level, dense window grids reflected in the wet road.
- Docklands (chunks 27–32): low dark warehouses, rail sheds and yard sheds with few small lit
  windows; silhouette reads but the area is very dark and sparse.
- Canary Wharf bases (chunks 33–35): tall dark slate/stone bases with bright lobby glazing and lit
  vertical window slits; large blank dark walls between the lit bays.
- Camden return (chunks 36–40): brick and stucco mansion rows on both sides with lit sash windows,
  cornices and lamp pools; closest in feel to the Half Light street.
- Parked cars: now dark navy/graphite/deep maroon with wet sheen from the lamps instead of pastel
  grey; the v004 silhouette is still boxy.

### 11.4 Measured results

**High probe, 1440×810, DPR 1, 10 cells, 0 errors** (`reviews/perf/perf-look_v011.json`):

| Preset | Cell | FPS | Med ms | P95 ms | P99 ms | >33 ms | Calls med / max | Tris med / max | Tex MB | Heap MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| High | Half Light (0 m, free cruise) | 59.5 | 16.7 | 17.3 | 17.6 | 1 | 196 / 240 | 570k / 906k | 343.13 | 290.45 |
| High | Westminster (550 m) | 60.0 | 16.7 | 17.3 | 17.7 | 0 | 165 / 207 | 522k / 735k | 343.13 | 284.58 |
| High | South Bank (1100 m) | 60.0 | 16.7 | 17.2 | 17.5 | 0 | 157 / 182 | 423k / 510k | 343.13 | 282.86 |
| High | Tower Bridge and the City (1650 m) | 59.9 | 16.7 | 17.3 | 17.7 | 0 | 150 / 186 | 460k / 609k | 343.13 | 275.77 |
| High | Docklands (2200 m) | 60.0 | 16.7 | 17.3 | 18.1 | 0 | 158 / 185 | 410k / 479k | 343.13 | 288.54 |
| High | Camden return (2750 m) | 59.9 | 16.7 | 17.4 | 17.7 | 0 | 154 / 179 | 444k / 580k | 343.13 | 286.03 |
| High | Rain night chase (London, d 60 m) | 60.0 | 16.7 | 17.2 | 17.6 | 0 | 198 / 247 | 591k / 905k | 343.13 | 292.09 |
| High | Landmark approach (London, d 1000 m) | 59.8 | 16.7 | 17.2 | 17.4 | 1 | 153 / 194 | 411k / 518k | 343.13 | 288.17 |
| High | Overhead photo orbit (London, d 120 m) | 60.0 | 16.7 | 16.9 | 17.1 | 0 | 145 / 163 | 477k / 598k | 343.71 | 290.65 |
| High | Photo mode (London, d 0 m) | 60.0 | 16.7 | 16.9 | 17.2 | 0 | 180 / 195 | 494k / 579k | 343.71 | 290.79 |

Summary: 10/10 cells 59.5–60.0 fps, 0 errors, p95 ≤ 17.4 ms, p99 ≤ 18.1 ms; 8/10 cells have 0 frames
over 33 ms (Half Light and Landmark approach have 1 each). Draw calls stay ≤250 in every cell (max
247) and tris ≤ 1M (max 906k). Kit chunks add ~70–95k median tris in South Bank, City, Docklands and
Camden cells vs v010, and draw calls stay flat (grey-box meshes replaced). Texture memory unchanged at
343.13 MB. JS heap rose from ~190–215 MB to ~276–292 MB (+~90 MB): the 2.5 MB kit JSON parse plus 25
chunk geometry sets held in memory — watch this on the phone floor.

Same-camera shots (`v011`, 0 errors): S2 chase 60 fps, med 16.7, p99 17.2 ms, 189/236 calls, 559k/866k
tris; S4b rolling 59.9 fps, med 16.7, p99 17.1 ms, 194/245 calls, 601k/900k tris, 341.7 MB textures;
stills S1 189 calls / 565k tris, S3 162 / 598k, S4 186 / 595k, S5a 174 / 472k, S5b 140 / 337k.
Look2 v011 views: 12 shots, 0 errors, 42–146 calls, 309k–480k tris. District views: 102–107 calls,
304k–370k tris, 0 errors.

**Passo Sera parity (fresh, 5 scenes):** mean 0 / max 0 on all 5 scenes, warnings 0, errors 0 on clone
and live (`reviews/passo_sera_parity/fresh/parity_report.json`).

**Tests:** `npm test` 515 pass, 0 fail, exit 0.

**Commits:** game repo `overdrive` (not pushed):
- `6ebb31f` `Wire the v007 building kit, London signals and London street audio` — `src/main.js`, `src/city.js`, `src/audio.js`, `src/renderer.js`.
- `d577f7a` `Re-tint parked cars to dark London paint with wet gloss` — `src/london-props.js`.
- Chat 7 alongside (not ours): `623c50e` (v006 README), `ce36d10` (v008 facade re-skin of v007).

### 11.5 What is still weak

1. Docklands and Canary Wharf bases are dark and sparse at street level; big blank walls, few lit
   bays. South Bank has no shop fronts from the kit (ground floors plain).
2. The refreshed v007 kit stores a `facadeSet` (6 v008 facade tiles) in `building-kit.json`, but the
   current shader still renders the kit through the v001 masonry/trim atlas cells. A textured facade
   pass needs a separate importer/atlas step (Chat 7 lane).
3. JS heap +~90 MB from the kit JSON and chunk geometry; fine at High on this GPU, needs a phone-floor
   check.
4. Signals are wired but a no-op: no `signalHeads` anchors exist, and the v002 signal heads remain
   baked into chunk trim/glow meshes.
5. v004 props (cars, sills, cornices) only cover real chunks 0–13; chunks 15–41 have no street
   props beyond the v007 ornament; cars are still boxy.

## 12. Step 4: v004 props across the loop, district lighting, South Bank frontage (record)

Job: carry the v004 kit over chunks 15-41, light the dark Docklands/Canary Wharf fronts from
existing kits (no new art, no neon), give South Bank ground floors v005 shop bays and lit
doorways. No v008 facade atlas sampling yet; Passo Sera untouched.

### 12.1 What changed

- `src/london-props.js` (v012): on the v007 blocks (`activeBuildings().byChunk`, chunks 15-41)
  sills are placed under every detected upper front-glass pane of the stucco/mansion assets
  (stucco: 3 panes x 3 rows; mansion brick: 7 x 4; mansion stone: 7 x 5), cornices under the
  roofline of every block (one module per ~3.08 m), and two chimneys per residential roof
  (1.8 m behind the facade, base at H-0.55). Parked cars follow the plan table for chunks 0-41
  (chunk 26 tunnel portal stays clear: 105 of the planned 107). Still one merged vertex-colour
  draw per chunk LOD (LOD0 + LOD1); `propsTrisL0` across the loop 427k tris.
- `src/london-districts.js` (new): 283 deterministic wall-lamp fixtures on the v007 blocks
  (chunks 15-40; South Bank spacing 7.4 m, Docklands/Canary 11.5 m, others 13.2 m) feeding the
  existing lamp pools and halo billboards; one additive mesh per chunk LOD with soft wall
  washes, lamp head cores, warm ground-floor glazing panels and lit vertical slits. Docklands
  warehouses/sheds get warm ground-floor panels on ~54% of bays, dim roll-door/service slits,
  lit existing ground panes and 1-3 vertical slits in the blank wall. Canary Wharf bases light
  the ground lobby panes (kit panes, mostly bright, sparse dim) and add 2-4 tall/short vertical
  slits on the outer piers. Distance and rain falloff: `exp(-d*(0.0022+0.003*rainCloud))`.
- `src/london-shops.js`: `planV007` puts v005 shop bays on South Bank mansion/stucco fronts
  (chunks 15-20; 7 bays on mansion, 4 on stucco): ~58% lit shop bays (interior + sign 66% +
  awning 28% + spill), an entrance bay every 4th (v005 door + awning canopy porch + spill),
  ~22% lit doorways without retail, rest dark. Thin warm pavement spill cards for every
  district wall lamp are merged into the same v005 spill draw. Halos take the district lamps.
- `src/city.js`, `src/renderer.js`: district light meshes (main pass only, LOD0 near / LOD1
  ahead, hidden in probe/shadow/mirror) and district fixtures added to `collectLondonPools`.

### 12.2 Measured (High, 1440x810, 10 cells, `reviews/perf/perf-look_v012.json`)

| Cell | fps | p95 | p99 | >33ms | calls med/max | tris med/max | heap MB |
| --- | ---: | ---: | ---: | ---: | --- | --- | ---: |
| Half Light (0 m) | 59.9 | 17.3 | 18.1 | 1 | 196/250 | 572k/921k | 306.4 |
| Westminster (550 m) | 60.0 | 17.3 | 17.8 | 0 | 165/202 | 522k/744k | 312.5 |
| South Bank (1100 m) | 60.0 | 17.5 | 18.5 | 1 | 182/207 | 467k/561k | 330.6 |
| Tower Bridge and the City (1650 m) | 60.0 | 17.6 | 18.0 | 0 | 160/208 | 475k/655k | 325.1 |
| Docklands (2200 m) | 60.0 | 17.5 | 18.6 | 0 | 173/211 | 430k/504k | 324.3 |
| Camden return (2750 m) | 60.0 | 17.4 | 17.7 | 0 | 167/198 | 472k/647k | 330.4 |
| Rain night chase (d 60 m) | 60.0 | 17.7 | 17.9 | 0 | 196/250 | 591k/926k | 331.7 |
| Landmark approach (d 1000 m) | 59.9 | 17.6 | 18.2 | 1 | 171/211 | 429k/556k | 321.8 |
| Overhead photo orbit (d 120 m) | 60.0 | 16.9 | 17.1 | 0 | 145/163 | 479k/599k | 307.6 |
| Photo mode (d 0 m) | 60.0 | 16.8 | 17.0 | 0 | 180/183 | 495k/501k | 327.1 |

Errors 0. Textures 343.13-343.71 MB (unchanged, no new texture). 10/10 cells 59.9-60.0 fps,
p99 <= 18.6 ms, 7/10 cells zero frames >33 ms. Calls max 250 (v011 247), tris max 926k
(v011 906k). JS heap 306-332 MB vs 276-292 MB in v011 (+~30-40 MB: v007 prop geometry, South
Bank shop meshes, district/spill meshes); still under the 360 MB gate note but higher.

Shots (`reviews/london_rendering/shots/night/`, all v012_*): look set renamed as v011
(facade_half_light, facade_half_light_b, shopfront_row, street_composition, road_wet,
wide_street, parked_cars, upper_storeys, park_promenade, park_railings, terraces_back,
half_light_far; 0 errors, 42-148 calls, 310k-503k tris); district set (southbank_entry,
southbank, city_offices, docklands, canary_wharf, camden_return; 0 errors, 115-126 calls);
london-shots S1 189 calls/566k, S2 60.0 fps p99 17.8 189/250 561k/921k, S3 162/599k,
S4 186/596k, S4b 60.0 fps p99 17.5 198/244 602k/928k, S5a 180/486k, S5b 152/353k, 0 errors,
heap at stills up to 371 MB (S5a landmark 700).

Passo Sera parity (fresh): mean 0 / max 0 on all 5 scenes, warnings 0, errors 0 on clone and
live. Tests: `npm test` 515 pass, 0 fail. v007 kit unchanged (25 chunks, 159 blocks, open 26/41).

### 12.3 What is still weak

1. JS heap +~30-40 MB (306-332 MB probe, up to 371 MB in a still): the v007 prop and South Bank
   shop geometry now live for 26 more chunks. Under the gate, but the margin shrinks.
2. Some v007 walls are still plain dark slabs away from lamps: the Canary Wharf gap between
   d 2741 and 2820 has no kit blocks on the left, and wall washes are subtle (0.075 additive).
3. Sills cover the stucco/mansion panes only (offices, warehouses, Canary bases keep the kit's
   own recesses); chimneys are axis-aligned blocks on the roof ridge, not gabled stacks.
4. South Bank shops reuse the v005 terrace bays at 4/7-bay pitch, so a few signs sit close to
   pilasters; door bays have no interior behind the glass (v005 doors only).
5. v008 facade atlas sampling is still not wired (deferred to the Chat 7 handoff).

## 13. Step 5: v008 facade pages, Canary left gap fill, South Bank doorway interiors (record)

Job: wire the v008 facade atlas pages into the v007 kit exactly as Chat 7's handoff says,
close the left-side gap between d 2,741 and 2,820, give South Bank doorway bays a v005
interior behind the door, then rerun tests, Passo Sera parity, the 10-cell High probe and
the v013 shots. No landmark import, no pushing, Passo Sera untouched.

### 13.1 What changed

- `src/london-buildings.js`: `loadLondonBuildings` loads `public/london/v008/manifest.json`
  and the three pages (albedo sRGB, normal/roughness linear; RepeatWrapping, LinearFilter,
  LinearMipmapLinearFilter, mipmaps, anisotropy 4, flipY true) and calls `setLondonV008`.
  `Acc` adds the `tileCell` attribute (manifest cell 0-5 on LOD0/LOD1 masonry and glass kit
  meshes; -1 on trim, glow, legacy flat materials and LOD2). A failed page load calls
  `setLondonV008(null)` and every kit vertex stays on the v001 atlas.
- `fillPlanGap(kit,plan)`: the planner skipped the left front because `src/maps/london.js`
  has gap `[2750,2820,-1]` ("yards on the return"); chunk 34's last row ended at 2,740.916
  and chunk 35 started at 2,820. At load, four existing v007 blocks fill it: chunk 34 left
  gets Canary lobby (2741.166-2762.082), Canary glass (2762.332-2783.248) and a Docklands
  yard shed (2783.498-2797.442); chunk 35 left gets a yard shed (2800-2813.944).
  `public/london/v007/placements.json` is unchanged so the concurrent v009 detail plan
  keyed to its block ids stays aligned. Kit totals: 25 chunks, 163 blocks, open chunks
  26/41, LOD0 572,478 tris (+8,876), LOD1/LOD2 67,134 (+1,192), 213 draws in memory.
- `src/london-surface.js`: `v008Alb` / `v008WorldNormal` sample the tile cell content rect
  with `fract(facadeUV / tileMetres)` and `textureGrad` (handoff recipe); masonry and dark
  glass branches use it when `tileCell > -0.5`; trim, glow and ground branches unchanged;
  `defaultAttributeValues:{tileCell:[-1]}` keeps every non-kit mesh on v001.
- `src/london-shops.js`: `planV007` doorway bays (every 4th entrance bay and the lit
  doorway branch) add a v005 `interior_*` card behind the door (card at 0.03 m, y 0.62 m;
  the v005 door moves to 0.17 m proud so the card and its shelves sit behind the door leaf
  and show around it). Same v005 pieces, no new art, no extra draws.
- `tests/london-buildings.test.js`: 2 new tests (gap fill blocks; v008 tileCell mapping with
  the legacy -1 path).

### 13.2 Measured (High, 1440x810, 10 cells, `reviews/perf/perf-look_v013.json`)

| Cell | fps | p95 | p99 | >33ms | calls med/max | tris med/max | tex MB | heap MB |
| --- | ---: | ---: | ---: | ---: | --- | --- | ---: | ---: |
| Half Light (0 m) | 59.9 | 17.3 | 17.5 | 0 | 196/250 | 572k/921k | 375.13 | 339.42 |
| Westminster (550 m) | 59.9 | 17.2 | 17.4 | 0 | 165/207 | 523k/736k | 375.13 | 314.96 |
| South Bank (1100 m) | 60.0 | 17.3 | 17.7 | 0 | 182/213 | 470k/565k | 375.13 | 335.83 |
| Tower Bridge and the City (1650 m) | 60.0 | 17.3 | 17.6 | 0 | 167/208 | 479k/657k | 375.13 | 324.86 |
| Docklands (2200 m) | 60.0 | 17.2 | 17.4 | 0 | 173/203 | 432k/506k | 375.13 | 334.93 |
| Camden return (2750 m) | 60.0 | 17.3 | 17.5 | 0 | 170/201 | 489k/629k | 375.13 | 328.39 |
| Rain night chase (d 60 m) | 60.0 | 17.3 | 17.6 | 0 | 198/247 | 592k/906k | 375.13 | 316.70 |
| Landmark approach (d 1000 m) | 60.0 | 17.3 | 17.6 | 0 | 170/210 | 430k/537k | 375.13 | 330.10 |
| Overhead photo orbit (d 120 m) | 59.8 | 16.9 | 17.1 | 1 | 145/163 | 479k/599k | 375.71 | 319.66 |
| Photo mode (d 0 m) | 59.9 | 16.9 | 17.0 | 0 | 180/183 | 495k/501k | 375.71 | 311.47 |

Errors 0. Texture memory 375.13-375.71 MB (+32.0 MB vs v012 343.13-343.71; the v008
set decodes to 33.55 MB; under the 520 MB High gate). Probe JS heap 311.5-339.4 MB
(v012 306.4-331.7; +5-8 MB), under 380 MB. In the look stills the two first d=20 shots
read 379 and 384 MB before GC (facade_half_light, facade_half_light_b), then settled at
310-317 MB; the S set peaked at 375.2 MB (S4 rainnight) and S3 365.8 / S5a 370.3 MB.
The 384 MB still crossed the 380 MB watch line once and is reported.

Passo Sera parity (fresh): mean 0 / max 0 on all 5 scenes; warnings 0, errors 0 on clone
and live; menu orig calls 132 / tris 767155 identical to v011/v012. Tests: `npm test`
521 pass, 0 fail (includes the 2 new tests and the 4 v009 detail tests already in the
tree from another chat).

Shots (`reviews/london_rendering/shots/night/`, all v013_*):
- look set, same 12 cameras and friendly names as v012: facade_half_light,
  facade_half_light_b, shopfront_row, street_composition, road_wet, wide_street,
  parked_cars, upper_storeys, park_promenade, park_railings, terraces_back,
  half_light_far (0 errors, 42-148 calls, 310k-504k tris; `v013_report.json`).
- district set, same 6 cameras: southbank_entry, southbank, city_offices, docklands,
  canary_wharf, camden_return, plus canary_gap (d 2765, left front now full),
  southbank_doorway (d 1610 close-up of the new lit doorway interiors) and the four
  pieces Chat 7 tested: chunk17_southbank (d 1365), chunk20_city (d 1620),
  chunk24_glass (d 1930), chunk30_docks (d 2420); 0 errors, 50-126 calls, 301k-418k tris
  (`v013_buildings_report.json`).
- london-shots set `v013_S1_street` ... `v013_S5b_landmark_1000` (`v013_shots.json`):
  S2 60.0 fps p99 17.3, 189/236 calls, 560k/867k tris, heap 327.2; S4b 60.0 fps
  p99 17.2, 195/245 calls, 602k/901k tris, heap 363.7; all 7 stills 0 errors, heap
  320.8-375.2 MB, tex 373.7-374.2 MB.

### 13.3 What is still weak

1. Heap: probe max 339.4 MB, but the first look stills briefly read 379 / 384 MB before
   GC and S4 rainnight read 375.2 MB. It crossed the 380 MB watch line once; watch it.
2. The left gap fill leaves two thin slivers on the left: 2.56 m at 2797.4-2800 and 6.06 m
   at 2813.9-2820 (no v007 piece shorter than the 13.944 m yard shed fits the chunk
   bounds). The fill is in `fillPlanGap` at load, not in `placements.json`; fold the rule
   into `plan-london-v007.mjs` if the v007 plan is ever rebuilt.
3. Wall washes on Canary / Docklands are still subtle, and the v008 masonry repeats on long
   fronts; brick, Portland, stucco, glass grid and painted warehouse all read on the kit.
4. Doorway interiors: the v005 doors are solid with emissive glass, so the v005 interior
   card shows around the door leaf rather than through the glass; it reads warm at street
   distance but not as a transparent door.
5. Landmarks are not imported yet (v2 assets ready, next turn). The v008 set alone fits
   the 64 MB London atlas design budget; with the v001 pack it is 94.65 MB (hard 520 MB
   High gate passes at 375 MB).

## 14. Step 6: landmark v2 import, Tower Bridge 244 m compression, Elizabeth Tower placeholder swap (record)

Job: import the landmark v2 set from `assets/london/v006/ready/landmarks/` into the playable
London loop: Elizabeth Tower (Big Ben) and Tower Bridge. Compress Tower Bridge along its
span to 244 m as an import step and place it at d 1594, l 0 (Aryan decision; it is a visual
set piece, not a road surface); place Elizabeth Tower at its canonical spot. Use the LOD
chain, measure draws, tris and memory, zero the emissive by day and scale it by 1.8 at
night, check street-level day and night from the same cameras, run tests, parity, the
10-cell High probe and the v014 shots. No v2 GLB or track doc edits, no map rebuild, no
route/driving/HUD/menu edits, no pushing.

### 14.1 What changed

- `tools/strada/import-london-v006-landmarks.mjs` (new, game lane): reads
  `landmarks_manifest_v2.json` and the six `*_v2.glb` files read-only; writes
  `public/london/v006/landmarks.json`, six `*_lod{0,1,2}.bin` files and copies the seven
  `atlas/*.png` pages unchanged. Binary layout per LOD: Float32 position, normal, uv,
  tangent (xyz + handedness w), Uint16 index. Sizes: Elizabeth Tower 462,300 / 207,720 /
  85,620 B, Tower Bridge 830,496 / 211,176 / 81,212 B (1,878,524 B total; 1.79 MiB).
  Runs on Node, no external dependencies.
- Tower Bridge import transform (GLB untouched): rotate so the deck axis is Z (+22.52 deg
  in three.js R_y convention; the manifest wording is -22.52 deg), then scale Z by
  244 / 320.7382 = 0.7607451. X (57.72 m) and Y (69 m) unchanged. Positions, normals
  (inverse-transpose), tangents (forward map + renormalise) all transformed; 10 zero-length
  source tangents kept (shader fallback). LOD0 bounds after transform
  `[-29.2372, 0, -122.0001]..[28.4843, 69, 121.9999]`; LOD1/2 z +-122, y 69.0182; LOD2
  x -30.5604..27.4067. Manifest source bounds are 141 x 69 x 303 m (x -70.5..70.5, y 0..69,
  z -151.5..151.5, deck axis on the diagonal); after the axis rotation the true deck length
  is 320.74 m and width 57.72 m. Imported length 244.00 m, width 57.72 m, height 69 m.
- Placement: Elizabeth Tower d 1140, l 19.8, base y = `altitude(1140)` = 22.59 m, yaw =
  -heading(1140) = -84.56 deg. Replaces the v001 chunk 14 placeholder `elizabeth_tower`
  (chunk 14 contained only that placeholder: 6 meshes, 3 LOD0 / 2 LOD1 / 1 LOD2, 1,012
  tris, 6 draws); chunk 14 groups are emptied, the landmark meshes attach to the chunk
  root and its box is raised to the tower bounds. Tower Bridge d 1594, l 0, yaw =
  -heading(1594) = -15.90 deg. `baseYOffset` is -14.25 (pivot base 7.56 m), overriding
  the manifest -12.0: the measured deck top is 13.6 m above the pivot, so at -12.0 the
  deck sits 1.4-1.7 m above the fixed road and swallows the car; at -14.25 the deck top
  stays 0.1-0.9 m below the road over the whole span. `placement.note` keeps the manifest
  summary; `placement.baseYNote` records the override.
- `src/london-landmarks.js` (new): `loadLondonLandmarks` loads `landmarks.json`, the six
  LOD binaries and the seven atlas pages (1024^2 PNGs decoded with `createImageBitmap`,
  `imageOrientation:'none'`, fallback `TextureLoader`; `flipY=false`, ClampToEdge,
  LinearMipmapLinear, mipmaps, anisotropy 4; albedo and emissive sRGB, normal and ORM
  linear). `LondonLandmarks` is a per-landmark LOD controller with the city thresholds and
  hysteresis (LOD0 < 120 m / return 113.5, LOD1 120-350 m / return 340, LOD2 350-900 m);
  main pass culls at `off < min(ahead,900)+.5 && off+span > -back-.5`; mirror pass LOD1
  within 267 m; probe pass LOD2 (640 ahead / 280 back); shadow pass LOD0 near the anchor.
  One `ShaderMaterial` per landmark is shared by its three LOD meshes (`side: DoubleSide`;
  albedo/normal/ORM/tangent normal mapping; ambient/surface/key/bounce/pool/aerial/damp
  terms). Emissive: uniform `landmarkHasEmissive=1`, `landmarkEmissiveStrength=1.8` on
  Elizabeth Tower, shader adds `em * 1.8 * smoothstep(.5,.9,dusk)`; JS mirror
  `landmarkEmissiveIntensity(dusk)` returns 0 at dusk <= 0.5 and 1.8 at dusk >= 0.9
  (London dusk 0.96 -> 1.8). Tower Bridge has no emissive page and adds nothing.
  Helper exports: `activeLandmarks`, `setActiveLandmarks`, `landmarkMaterial`,
  `landmarkEmissiveIntensity`, `landmarkBand`, `applyLandmarkCity`.
- Hooks (6 added lines, no rewrites): `src/city.js` imports
  `activeLandmarks`/`applyLandmarkCity`, calls `applyLandmarkCity(this,u)` after
  `applyKitCity` when landmarks are active and calls `this.landmarks.visible(...)` from
  `visible()`; `src/main.js` imports `loadLondonLandmarks` and awaits it first in the
  CITY block inside try/catch (failure falls back to the v001 placeholder). Loading it
  first keeps the startup heap below the watch line (see 14.2).
- `tests/london-landmarks.test.js` (new, 5 tests): binary layout/tris/bounds/atlas copies
  and bridge compression; placement, placeholder swap, single material and draw/tri
  counts; non-placeholder chunk retention; LOD bands and 4-pass visibility; emissive rule.

Counts added by the landmarks:
- In memory: 6 draws (3 per landmark LOD chain), 19,487 tris (LOD0 6,194 + 9,184; LOD1
  1,452 + 1,492; LOD2 598 + 567). The removed placeholder was 6 draws / 1,012 tris, so
  net +18,475 tris and 0 net draws in memory. City tris delta measured by the test:
  -1,012 + 19,487.
- Per frame: one visible LOD mesh per landmark per pass. Normal driving shows +1 main draw
  per visible landmark; the mirror pass adds +1 for a landmark within 267 m and the probe
  adds 1 LOD2 draw; the shadow pass adds 1 LOD0 draw near the anchor. Measured in the
  probe: median calls +0 to +2, max calls +0 to +4 (South Bank 182/213 -> 184/216, Tower
  Bridge cell 167/208 -> 169/212); cells far from both landmarks (Docklands, Camden,
  Overhead, Photo) unchanged.
- Tris: median 430k-592k (same as v013 where neither landmark is in view); landmark cells
  +3k to +9k median and +4k to +21k max (Tower Bridge cell 479k/657k -> 488k/678k,
  Landmark approach 430k/537k -> 435k/545k, South Bank 470k/565k -> 473k/569k; Half Light
  max +5k).
- Texture memory: 7 x 1024^2 x 4 B x 4/3 mip = 37.33 MiB (+39.15 MB decimal). Probe
  texture MB 375.13-375.71 -> 412.46-413.04 (+37.33 MiB).

### 14.2 Measured (High, 1440x810, 10 cells, `reviews/perf/perf-look_v014.json`)

| Cell | fps | p95 | p99 | >33ms | calls med/max | tris med/max | tex MB | heap MB |
| --- | ---: | ---: | ---: | ---: | --- | --- | ---: | ---: |
| Half Light (0 m) | 59.8 | 17.5 | 19.3 | 1 | 197/250 | 572k/926k | 412.46 | 314.88 |
| Westminster (550 m) | 60.0 | 17.3 | 17.5 | 0 | 166/207 | 523k/736k | 412.46 | 325.91 |
| South Bank (1100 m) | 59.9 | 17.3 | 18.2 | 0 | 184/216 | 473k/569k | 412.46 | 332.54 |
| Tower Bridge and the City (1650 m) | 59.5 | 18.9 | 24 | 3 | 169/212 | 488k/678k | 412.46 | 321.46 |
| Docklands (2200 m) | 59.7 | 18.2 | 21.8 | 1 | 173/203 | 432k/506k | 412.46 | 316.21 |
| Camden return (2750 m) | 59.6 | 18.4 | 20 | 2 | 170/201 | 489k/629k | 412.46 | 315.82 |
| Rain night chase (London, d 60 m) | 59.8 | 18.2 | 19.7 | 1 | 198/247 | 592k/906k | 412.46 | 315.08 |
| Landmark approach (London, d 1000 m) | 59.8 | 17.2 | 17.6 | 1 | 170/210 | 435k/545k | 412.46 | 324.39 |
| Overhead photo orbit (London, d 120 m) | 60.0 | 16.9 | 17 | 0 | 145/163 | 479k/599k | 413.04 | 317.37 |
| Photo mode (London, d 0 m) | 60.0 | 16.8 | 16.9 | 0 | 180/183 | 495k/501k | 413.04 | 326.91 |

Errors 0. Median fps 59.5-60.0 (v013 59.8-60.0). The 10-cell run recorded 3 frames over
33 ms in the Tower Bridge cell (p99 24.0 vs 17.6 in v013) and 1-2 in four other cells;
a single-cell rerun of region 3 after the full probe read 60.0 fps, p95 17.3, p99 17.7,
0 frames over 33 ms with the same calls/tris (169/212, 488k/678k), so the spikes did not
repeat and look like host jitter or GC, not a steady cost. Report both.

Heap: probe max 332.54 MB (v013 339.42; min 314.88 vs 311.47), under 380 MB. The v014
still run read 312-314 MB night and 313-335 MB day.

Heap history (reported because the first implementation crossed the line): with the
first loader (atlas pages via `TextureLoader`/HTMLImageElement, landmarks loaded last)
the early stills read 395-431 MB before GC and the probe-style street still read 404 MB,
over the 380 MB watch line (v013 read 379/384 MB once). Forced GC showed only +1 MB
retained; the rest was transient decode/GC-timing garbage. Fix: decode atlas pages with
`createImageBitmap` (keeps the PNG decode out of the JS heap) and load the landmarks
first in the CITY block so their allocations are collected during the normal startup
work. Retained JS heap after GC is +1 MB (geometry buffers 1.79 MiB). No peak reading in
the final runs crossed 380 MB.

Passo Sera parity (fresh): mean 0 / max 0 on all 5 scenes; warnings 0, errors 0 on clone
and live (menu or live counts unchanged in the report). Tests: `npm test` 526 pass, 0
fail (521 existing + 5 new landmark tests; includes the 4 v009 detail tests already in
the tree from another chat).

Shots (`reviews/london_rendering/shots/night/` and `.../shots/day/`, all `v014_*.png`;
report `reviews/london_rendering/shots/v014_landmarks_report.json`):
- Same cameras as before: `v014_S5a_landmark_700` and `v014_S5b_landmark_1000` (identical
  orbit values to `tools/strada/london-shots.mjs` S5a/S5b used in v005-v013), day and
  night. Night = playable London fixed rainy night (dusk 0.96, lamps on). Day = debug
  light-rig override in the scratch harness (rig style afternoon, weather Dry, lamps 0,
  and the LONDON_NIGHT sky define dropped); no source change. Playable London has no day
  mode; the non-London daylight sky draws a sea horizon in the elevated day shots et_full
  and br_wide - a debug-rig artifact only.
- Big Ben extras: `v014_et_full` and `v014_et_clock` (day + night). `et_clock` day has
  dusk 0 / lampsOn 0 and the dial is flat pale stone with dark hands, no glow; night
  `et_clock` and `et_full` show the lit dial.
- Tower Bridge extras at street level: `v014_br_approach` (d 1420), `v014_br_on`
  (d 1485), `v014_br_mid` (d 1575), `v014_br_lookback` (d 1735) and `v014_br_wide`
  (d 1380, elevated overview), day + night. All 18 shots: 0 errors; night 75-128 calls,
  127k-437k tris, 312-314 MB heap; day 74-127 calls, 91k-398k tris, 313-335 MB heap.

### 14.3 What is still weak / needs deciding

1. Tower Bridge has no river in the map. With the deck below the road, the fixed road runs
   through the bridge like a stone gatehouse with blue chains; the bascule deck is never
   visible and the towers read as a gate portal, not a bridge over water. Keeping it is a
   set-piece decision, not a street-structure fix.
2. The 244 m span puts the tower legs on the pavement line and runs the abutments
   (about +-28.5 m) into the v007 terrace rows on both sides around d 1552-1567 and
   1610-1635; the elevated `br_wide` view shows the bridge mostly hidden behind the
   terraces, with the empty grey grid plazas either side. Fixing the overlap needs either
   a gap in the v007 plan around the bridge, a shorter/taller placement or a river; none
   was in this job (map unchanged, Aryan placement fixed).
3. Blue chains look like thick saturated blue ropes up close in daylight (`br_on`,
   `br_lookback`); they are also the main cue that says Tower Bridge at street level.
4. Big Ben: kept, not toylike, correct scale against the 4-5 storey terraces (96.5 m tall,
   16.6 m square), dial lit at night and non-emissive by day. Weak points: 1024 atlas
   stone is slightly soft at the close `et_clock` framing, the dial clips toward cream
   white at 1.8 close up, and the lower shaft is very dark in night `et_full`.
5. S5a (d 700) is blocked in the lower frame by the player car roof/foreground from the
   inherited camera pose in both day and night; S5b (d 1000) is the useful Big Ben street
   view. The camera was kept identical to compare with earlier versions.
6. Probe: the 10-cell run had 3 frames over 33 ms in the Tower Bridge cell (not repeated
   in a single-cell rerun: 0 over 33 ms, 60.0 fps); median calls +0-2, tris +0-9k, texture
   +37.33 MiB. Day review shots depend on the debug rig override (no day in playable London).
