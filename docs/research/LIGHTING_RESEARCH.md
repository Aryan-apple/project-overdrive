# Real-time urban lighting research

Question: how should a London street at day, dusk and night, in rain or after
rain, be lit on a web renderer without paying for dozens of real lights and
shadows?

## 1. Problem

**[Desk research]** London has many small warm light sources: sodium street
lamps, modern LED lamps, shop windows, lit upper windows, signal lamps, car
headlights and tail lights, plus an overcast sky. A browser renderer cannot
draw every lamp as a dynamic shadow-casting light. The frame must still read as
"grey, wet, warm pockets": cool slate streets with warm sodium pools, readable
car headlights and a dim or overcast sky
([OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md), section 6;
[OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 3).

The London map opens on an overcast day. A `Time of day` setting selects Day
(default), Dusk or Night
([`game/src/main.js`](../../game/src/main.js); [ARCHITECTURE.md](../../ARCHITECTURE.md),
"The London stage"). Day and Dusk use light weather (`weather = 1`, "After
rain"); Night uses rain (`weather = 2`, "Rain")
([`game/src/climate.js`](../../game/src/climate.js)).

The technical problems are:

1. which lights are real and which are faked;
2. how shadows are bounded;
3. how many local light pools can touch the road and buildings per frame;
4. how wet surfaces reflect the city;
5. how the look is graded for three times of day without breaking the Passo
   Sera baseline.

## 2. Options compared

| Option | Method | Strengths | Limits | Licence / terms | Outcome |
| --- | --- | --- | --- | --- | --- |
| Analytic lamp pools with bounded shadow casters | Shader evaluates up to 8 local lamp pools by uniform; 4 nearest pools cast into a 2 x 2 shadow atlas; sun shadow box kept at 110 x 66 x 238 m; Day / Dusk / Night styles over the same shader | Cheap, stable across GPUs, preserves the STRADA light shader; matches the current car and road shading | Only 8 pools influence a point; shadows only for 4 local lamps and the sun; needs hand-tuned colour and falloff | Project own work | Chosen |
| Dynamic lights per lamp | One Three.js spot/point light per visible lamp with shadow maps | Simple scene setup | Too many draw calls and shadow maps; breaks custom shader path; does not scale from 8 to 100 lamps | Three.js docs [S06] | Rejected |
| Baked lightmaps / light probes | Pre-bake street lighting and ambient occlusion into textures | Low runtime lighting cost | Static only; moving car and rain need dynamic lights; baking pipeline does not exist; big texture cost | Not evaluated | Not used |
| Screen-space or ray-traced reflections | Screen-space reflections or ray tracing for wet roads | Accurate dynamic reflections | Costly on target hardware; base engine already has a planar road mirror | Not evaluated | Not used |
| Photometric design from standards | Design light levels with CIE 115 / IES / BS 5489 guidance | Engineering credibility and a calibration reference | Game is display-referred, not a lighting design for a real road; no photometric units or real luminaires in engine | CIE, IES, BSI publications [S51][S52][S53] | Reference for plausibility only, not used for calibration |

Sources: Three.js SpotLight docs [S06]; Three.js WebGLRenderer docs [S03];
LearnOpenGL shadow mapping [S15]; CIE 115:2010 [S51]; Illuminating Engineering
Society [S52]; BSI road lighting code page [S53]; three.js r155 release notes
[S19] (built-in light intensity change, which the custom shader path avoids).

## 3. The base STRADA lighting model

**[Verified conclusion]** `game/src/light.js` supplies a `LightRig` and shader
uniforms for sun, key, bounce, mist and sky. The values are display-referred
RGB direction and colour vectors, not a physically calibrated sky model. Search
of `game/src/light.js` and `game/src/renderer.js` shows no Three.js light
objects in the driving path; light is evaluated in shader code.

**[Desk research]** The optical chain in `game/src/optics.js` applies air,
resolve, isolate, scatter and final grade. The base display-referred grade line
is `c=(c-.345)*1.087+.351`. Grade, bloom and shadow values are shared by all
maps; London changes them through its light style and a `LONDON_NIGHT` grade
branch rather than editing the base shader
([STRADA_WEB_RENDERING.md](../pipeline/STRADA_WEB_RENDERING.md);
[OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 3.3).

## 4. The London light styles

**[Verified conclusion]** Values read from
[`game/src/light.js`](../../game/src/light.js),
[`game/src/optics.js`](../../game/src/optics.js),
[`game/src/london-districts.js`](../../game/src/london-districts.js) and
[`game/src/main.js`](../../game/src/main.js) on public head `9218162`
(2027-01-02):

| Item | Day (default) | Dusk | Night |
| --- | --- | --- | --- |
| Style name in `light.js` | `londonDay` (`londonMode = 2`) | `londonDusk` (`londonMode = 1`) | `london` (`londonMode = 0`) |
| Weather | `weather = 1`, "After rain": rain 0, cover 0, damp 1 | `weather = 1`, "After rain": rain 0, cover 0, damp 1 | `weather = 2`, "Rain": rain 1, cover 0.974, damp 1 |
| Key light RGB | 0.52, 0.55, 0.60 | 0.58, 0.57, 0.62 | 0.30, 0.34, 0.43 |
| Bounce RGB | 1.00, 1.05, 1.13 | 0.42, 0.45, 0.54 | 0.28, 0.31, 0.38 |
| Mist RGB | 0.58, 0.61, 0.66 | 0.17, 0.18, 0.22 | 0.052, 0.068, 0.105 |
| Rain cloud factor (`rainCloud`) | 0.06 | 0.28 | 0.42 |
| Urban haze (`londonHaze`) | 0.8 | 1.25 | 0 |
| Sun elevation | `h = 0.66` | base curve | base curve |
| Bloom multiplier for lamp aura and glow | 0.42 | 1.15 | 2.0 |
| London grade branch (after the base grade) | `c *= .985`, `(c-.235)*1.05+.235`, saturation .97, roll-off above .86 | same as Day | `(c-.175)*1.12+.175`, saturation 1.10 |

Shared values across all three styles:

| Item | Value | Notes |
| --- | --- | --- |
| Lamp pools in view | 8 | `for(int i=0;i<8;i++)` in `game/src/london-surface.js` |
| Lamp pools that cast shadows | 4 nearest | 4 slots in `lampShadowVP` (`game/src/light.js`); pool slot selects a tile |
| Car lamps | 1 player pair + up to 6 nearby cars | Analytic lights in `u.cars[6]` |
| Squared falloff | `pow(1 - dist/radius, 2.8)`, elliptical height scale 0.28 | Road and wall pool falloff in `london-surface.js` |
| Shop window colour | 255, 214, 170 (RGB) | Window glow and shop glass |
| Lit windows | Fixed pattern per pane, not animated | Per-pane hash; `london-architecture.js` tests storey 0 below 0.58 and upper storeys below 0.37 |
| Sun shadow box | 110 x 66 x 238 m orthographic | `OrthographicCamera(-55, 55, 33, -33, 1, 238)` in `game/src/renderer.js`; not enlarged for London |
| Day shadow lift | `mix(sh, 1, .62 * smoothstep(1.5, 1.9, londonMode))` | Overcast day lifts cast shadows; facades stay mostly skylit |
| Rain streaks | 17,736 instanced streak quads in a 32 x 16 x 32 m cell | Same cap as base (`game/src/weather.js`, `capacity = 17736`) |
| Road mirror | Planar reflection, 720 x 405 base target, scaled by preset; LOD1 only within 267 m | `game/src/city.js`; `game/src/renderer.js` |
| Elizabeth Tower dial | Emissive intensity `1.8 * smoothstep(0.5, 0.9, dusk)` | `game/src/london-landmarks.js`: 0 by day, 1.8 at night |

**[Desk research]** London lamp colour and spacing follow the district
rollout recorded in
[OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
section 10, and coded in
[`game/src/london-districts.js`](../../game/src/london-districts.js):
South Bank warm 255/204/142 every 7.4 m; Mayfair edge 255/218/174 every 8.6 m;
City 206/224/255 every 11.2 m; Docks dim amber 255/194/124 every 13.0 m;
Canary Wharf cool 204/224/255 every 10.4 m; Camden warm 255/194/126 every
8.0 m. All use the same 8 pool slots and 4 shadow tiles.

**[Verified conclusion]** In the code, [`game/src/city.js`](../../game/src/city.js)
keeps one additive district-lighting draw per chunk LOD (main pass LOD0/LOD1
only), and [`game/src/london-surface.js`](../../game/src/london-surface.js)
evaluates window glow, lamp pools and the road surface. Day cuts pools and
lamp specular to 3% (`dayCut = 1 - .97 * smoothstep(1.5, 1.9, londonMode)`);
street-life interior glow uses the same day cut.

**[Desk research]** The art direction keeps glass towers and neon accents
limited to Canary Wharf and the City skyline; London rules forbid coloured fog,
rainbow bloom, lens flare and sun shafts
([OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 3.6). These are look rules, not physical limits.

## 5. Limits and unverified points

- **[Verified conclusion]** There is no photometric calibration. The project
  does not claim that the scene meets CIE 115, IES or BS 5489 illuminance or
  luminance levels. Standards are used only to check that warm lamps on a cool
  road, low glare and readable pools are plausible for a night street
  [S51][S52][S53].
- **[Desk research]** Lamp spacing, intensity and falloff are tuned by eye
  against the art bible and look audit. No lux/candela table exists in the
  public tree.
- **[Verified conclusion]** The sun shadow is soft. In Day the shadow is
  lifted toward 1 by `surfaceLight()`; the readable grounding shadows are the
  4 nearest lamp pools, not the sun.
- **[Verified conclusion]** Mirror reflection is a planar road reflection, not
  screen-space or ray-traced. It renders the world from a reflected camera into
  a 720 x 405 base target, scaled by the preset, with LOD1 only, within 267 m,
  no LOD0, no LOD2 and no skyline (`game/src/city.js`; `game/src/renderer.js`).
- **[Verified conclusion]** The visual quality of the lighting was reviewed by
  the project look audit on the working tree (commit marker `c2d3a07`), not on
  the public snapshot. This hub did not inspect rendered frames. Do not report
  the look as verified here; view
  [OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md) for the
  recorded review.
- **[Verified conclusion]** Left-hand traffic and UK lamp/sign placement are
  unverified in the public snapshot. The map data includes lamp positions with
  sodium and LED colours, but traffic lane side has no London switch in
  `game/src/traffic.js` (search on 2027-01-02). See
  [LONDON_GEOGRAPHY.md](LONDON_GEOGRAPHY.md).
- **[Verified conclusion]** No public-snapshot frame times exist for any of the
  three light styles. The recorded look-audit runs were made before the public
  Day/Dusk/Night selector landed; the district rollout preview (E-18) covers
  day, dusk and night on a production preview, not the public snapshot.

## 6. Tests

**[Completed experiment, recorded in project docs]** London look and
performance audit, working tree commit marker `c2d3a07`: 10 High cells,
59.8-60.0 fps, p95 at most 17.6 ms, p99 at most 18.9 ms, 9 of 10 cells with zero
frames over 33 ms; the landmark cell had one frame over 33 ms. The Half Light
cell recorded 194 / 247 draw calls (median / max), 537k / 883k triangles,
284.46 MB textures and 171.91 MB heap. The run is not a public-snapshot
measurement and no lighting quality metric was recorded
([OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md), section 8.4;
[PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md), E-08).

**[Completed experiment, recorded in project docs]** District rollout preview
(day/dusk/night, 16 street/facade views plus day drive, production preview,
1440 x 810, High): city triangles 2,679,253 to 2,675,119, drawables 665, kit
draws 225, street-life meshes 80, street-life triangles 209,308 after the
rollout; worst view median 2.6 ms (night Westminster street), every median
under the 3 ms limit; day drive 58.4 fps against a 58.2-58.3 fps baseline
([OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
section 10; [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md), E-18).
This is a recorded production-preview run, not a public-snapshot probe.

**[Verified conclusion]** No experiment on this hub measured luminance, glare,
shadow resolution or flicker. The 2027-01-01 and 2027-01-02 London surveys are
geometry checks only; the 2027-01-02 full test run (85 files, 550 tests, all
pass; E-19) is a Node logic and data check, not a rendering test.

**[Planned experiment, P-05]** Capture the six London look-audit stills
(S1-S6) on the public snapshot at High and Ultra in Day, Dusk and Night, plus a
night mirror pass, and record: frame time, render-target sizes, lamp-pool
count, shadow-map resolution and visible aliasing or popping. Exact checklist
is in
[OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 7.

## 7. Decision

**[Verified conclusion]** Keep the STRADA display-referred lighting path. Add
London as three light styles (Day, Dusk, Night) over the same shader: 8 lamp
pools, 4 shadow-casting pools, 1 sun shadow box, 1 player car-lamp pair plus 6
nearby car-lamp slots, planar road mirror, fixed optics base grade with a
London grade branch, and Day/Dusk "After rain" or Night rain weather. Do not
add per-lamp Three.js lights or a deferred lighting system. Recorded in
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-02 and D-07.

Implementation links:

- Light rig and shader styles: [`game/src/light.js`](../../game/src/light.js)
  (public commit `da8aaa4`; London Day/Dusk styles added in `47bad80`,
  time-of-day selection in `5053c45`).
- Time-of-day selection: [`game/src/main.js`](../../game/src/main.js)
  (public commit `5053c45`).
- London ground and facade lighting:
  [`game/src/london-surface.js`](../../game/src/london-surface.js) (public
  commit `6e2899e`; Day/Dusk cut added in `47bad80`).
- District lamp balance:
  [`game/src/london-districts.js`](../../game/src/london-districts.js) (public
  commit `9c87b81`).
- Optics and grade: [`game/src/optics.js`](../../game/src/optics.js) (public
  commit `da8aaa4`; London grade branch in `47bad80`).
- Renderer passes and shadow camera:
  [`game/src/renderer.js`](../../game/src/renderer.js) (public commit
  `da8aaa4`).
- Rain: [`game/src/weather.js`](../../game/src/weather.js) (public commit
  `da8aaa4`) and [`game/src/climate.js`](../../game/src/climate.js).
- Lamp placement data: [`game/src/maps/london.js`](../../game/src/maps/london.js)
  (public commit `da8aaa4`) and
  [OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md)
  (public commit `da8aaa4`).

## 8. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S03 | WebGLRenderer (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/renderers/WebGLRenderer> | Reference only |
| S06 | SpotLight (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/lights/SpotLight> | Reference only |
| S15 | LearnOpenGL: Shadow Mapping | Joey de Vries | <https://learnopengl.com/Advanced-Lighting/Shadows/Shadow-Mapping> | Reference only |
| S19 | Three.js r155 release notes | Three.js authors (GitHub) | <https://github.com/mrdoob/three.js/releases/tag/r155> | Reference only |
| S51 | CIE 115:2010 Lighting of roads for motor and pedestrian traffic, 2nd Edition | International Commission on Illumination (CIE) | <https://www.cie.co.at/publications/lighting-roads-motor-and-pedestrian-traffic-2nd-edition> | CIE publication; reference only |
| S52 | Illuminating Engineering Society | IES | <https://www.ies.org/> | Reference only |
| S53 | Road lighting code of practice (BSI page) | BSI | <https://knowledge.bsigroup.com/products/road-lighting-code-of-practice-for-the-design-of-road-lighting> | BSI standard page; reference only |
| S59 | Cobblestone Street Night (HDRI) | Poly Haven | <https://polyhaven.com/a/cobblestone_street_night> | CC0 1.0 |
