# STRADA Shader Port - GLSL to Unreal Engine 4.27.2

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Date: 2026-12-19
Source: STRADA clone `scratch/strada/repo` (MIT, github.com/Leonxlnx/Strada, commit 49c6e86), `src/*.js`.
UE 4.27.2 C++ modules cannot compile GLSL, so every shader is rebuilt as a UE Material, a Material Instance, a Post Process Material, or (where noted) left for a C++ render step. Math is ported inside `MaterialExpressionCustom` HLSL nodes; textures are `TextureSample` nodes outside, passed as pins.

Status legend: **Rebuilt** = UE asset exists and compiles. **Ready to rebuild** = material recipe defined here, not built yet (needs extra mesh/vertex data or another chat's actor). **C++ step** = not a material job.

## 1. Shader inventory (53 files, ~7,560 GLSL lines)

| File | GLSL lines | What it draws | UE 4.27 rebuild | Status |
|---|---|---|---|---|
| `light.js` | 255 | Sky LUT blend (`air()`), sun disc and corona, ambient/key/bounce/mist colours, time of day (afternoon / journey / sunset), fog constants | `M_Strada_Sky` unlit emissive (Custom node = `air()`), instances `MI_Strada_Sky_Afternoon/_Sunset/_Rain`; DirectionalLight + SkyLight + ExponentialHeightFog + Post Process | **Rebuilt** |
| `optics.js` | 278 | Post stack: resolve (AA, DOF iris, motion blur), isolate (bloom bright pass), scatter (bloom blur, light shafts), final/develop (contrast, cool toe, saturation, vignette, shoulder compression, grain) | `M_Strada_PostGrade` post-process material (After Tonemapping, Custom node = `develop()` grade); instances `_Sunset` (Dusk 1) and `_Afternoon` (Dusk 0). Bloom = UE Bloom 0.55; DOF, motion blur, TAA = UE/engine settings | **Rebuilt (grade)**; bloom blur, shafts, DOF remain engine settings/C++ step |
| `surface.js` | 517 | `roadFrag` (asphalt, grain, lane wear, puddles, wet roughness, markings, reflections), `groundFrag` (hillside rock / grass / moss / snow), `hardFrag` (rail, stone, lamps, glass prisms), `signFrag` (sign atlas, poles) | `M_Strada_Road_Asphalt` (+ `MI_Strada_Road_SunsetDry`, `_Wet`), `M_Strada_Terrain_Hillside` (+ `_Afternoon`, `_Wet`, `_Sunset`, `_SampleGround`), `M_Strada_Stone`; hard/sign pass = `M_Strada_Trim` / atlas instances | Road, hillside, stone **Rebuilt**; road markings and hard/sign passes **Ready to rebuild** (need mesh UV sets for stripes / sign atlas) |
| `motor.js` | 330 | Car body paint (8 colours, gloss / satin / pearl), flop, clear coat, finishColor table 0..20 (glass, black trim, metal, lamps, plate, amber, forged rim, orange) | `M_Strada_CarPaint` (Clear Coat) + 24 instances `MI_Strada_CarPaint_<Colour>[_Satin|_Pearl]`; `M_Strada_CarGlass`; `M_Strada_Trim` + `MI_Strada_Trim_{Rubber,Carbon,Chrome,Alloy,LampRed,LampClear,Gold}` | **Rebuilt** |
| `glazing.js` | 297 | Cabin glass, cushions, far window transmission, rain beads, wipers | `M_Strada_CarGlass` (tint, roughness 0.035, metallic 0.25); rain beads, wipers, transmission = **C++ step** or later translucent material | Glass **Rebuilt**; cabin/wipers **Ready to rebuild** |
| `vegetation.js` | 460 | Instanced grass, wildflowers, bushes, wind sway, alpha leaf cards, forest far cards | Two-sided masked material on `T_Strada_botany` + `T_Strada_groves`; wind = WPO Custom node | **Ready to rebuild** (needs foliage meshes from Chat 6/7) |
| `sottobosco.js` | 114 | Forest floor: leaf litter, needles, twigs, moss | `T_Strada_bosco_l0/l1` + `T_Strada_bark`; material recipe same as hillside blend | **Ready to rebuild** |
| `villages.js` | 102 | Hill-town building atlas shading, AO, window emission | `M_Strada_Village_Atlas` (UV0 tile units, UV2.x tile index, vertex tint, 8x8 atlas) + `MI_Strada_Village_Atlas_Sunset` | **Rebuilt** |
| `leaves.js` | 83 | Tree crown leaf cards, translucency, wind | Masked two-sided material, `T_Strada_botany` | **Ready to rebuild** |
| `ivy.js` | 88 | Ivy cards on walls, wind ripple | Masked two-sided, `T_Strada_botany` | **Ready to rebuild** |
| `sprigs.js` | 61 | Ground sprigs / undergrowth cards | Masked two-sided, `T_Strada_botany` | **Ready to rebuild** |
| `meadow.js` | 42 | Meadow flower scatter | Instanced masked cards, `T_Strada_botany` | **Ready to rebuild** |
| `bosco.js` | 50 | Forest fill, tree line cards | `T_Strada_groves`, `T_Strada_bark` | **Ready to rebuild** |
| `weather.js` | 38 | Rain streaks, wetness state, cloud cover uniform | UE particle/C++ step; `T_Strada_weather` channels feed road/dirt wetness | **C++ step** |
| `air.js` | 160 | Dust motes and pollen in sun shafts | Niagara + additive material | **Ready to rebuild** (not look-critical) |
| `creek-shaders.js` | 115 | Mountain stream water, foam, caustic streaks | `M_Strada_Water` recipe with `T_Strada_onda`; foam = Custom node | **Ready to rebuild** |
| `cascata.js` | 168 | Waterfall curtain, mist, splash | Masked/translucent material + Niagara | **Ready to rebuild** |
| `basin.js` | 107 | River basin surface, bank blend | `M_Strada_Water` instance | **Ready to rebuild** |
| `argine.js` | 89 | Embankment stones / retaining wall | `M_Strada_Stone` instance + `T_Strada_schist` | **Ready to rebuild** |
| `riva.js` | 169 | Lake shore: shingle, waterline, wet edge, reeds | `M_Strada_Terrain_Hillside` variant + `T_Strada_chip/weather`; `M_Strada_Water` | **Ready to rebuild** |
| `riva-roots.js` | 77 | Exposed roots and driftwood on the shore | Mesh + `T_Strada_bark` material | **Ready to rebuild** |
| `porto.js` | 94 | Harbour: pontoons, quay, moored boats | Atlas + `M_Strada_Trim` instances | **Ready to rebuild** |
| `tunnels.js` | 289 | Tunnel rock lining, lamps, wet streaks, portal | Atlas `T_Strada_tunnels`, `M_Strada_Stone` instance, emissive lamps | **Ready to rebuild** (uses Chat 6 tunnel meshes) |
| `bridges.js` | 211 | Viaduct concrete/stone, rail, underside shadow | Atlas `T_Strada_bridges` + `M_Strada_Stone` | **Ready to rebuild** |
| `forte.js` | 146 | Island fortress walls, cliff, flags | Atlas `T_Strada_forte` + `M_Strada_Stone` | **Ready to rebuild** |
| `stella.js` | 209 | Punta Stella lighthouse, belvedere, finish arch | Atlas `T_Strada_stella` | **Ready to rebuild** |
| `funivia.js` | 239 | Cable car cabins, cable, pylons, station | `M_Strada_Trim` alloy/chrome + emissive windows | **Ready to rebuild** |
| `livery.js` | 102 | Race number plates, livery decals, sponsors | Texture decals on `M_Strada_CarPaint`; atlas from Chat 7 | **Ready to rebuild** |
| `rival.js` | 30 | Rival car paint / offset variants | `M_Strada_CarPaint` instances | **Rebuilt (as instances)** |
| `rolling.js` | 127 | Wheel rotation, contact shadows, dust | C++ / tick step; dust Niagara | **C++ step** |
| `contact-trails.js` | 89 | Tyre marks and skid trails | Deferred decal material | **Ready to rebuild** |
| `flex.js` | 116 | Suspension / body flex, antenna whip | Material WPO or C++ bone step | **C++ step** |
| `aero.js` | 25 | Airflow streaks at speed | Niagara ribbons | **Ready to rebuild** |
| `wings.js` | 36 | Rear wing flap flex | C++ / component | **C++ step** |
| `crash-shaders.js` | 250 | Paint scratches, dents, scraped metal, broken glass | Dynamic material parameters on `M_Strada_CarPaint` + `T_Strada_chip`; dents = C++ | **C++ step** (parameters ready on paint/trim/glass) |
| `damage.js` | 116 | Damage state tint / rust / scorch | Material parameter on paint | **Ready to rebuild** |
| `damage-glass.js` | 91 | Cracked glass overlay / shatter | `M_Strada_CarGlass` variant with `T_Strada_beads` + crack mask | **Ready to rebuild** |
| `damage-trim.js` | 25 | Trim scuff | `M_Strada_Trim` parameter | **Ready to rebuild** |
| `dent-lamps.js` | 60 | Headlight lens / dented lamp glow | `MI_Strada_Trim_LampClear` + emissive | **Ready to rebuild** |
| `lamp-glass.js` | 86 | Street lamp glass prism, glow, dirt | `MI_Strada_Trim_LampClear` + emissive material | **Ready to rebuild** |
| `cabin-light.js` | 18 | Cabin interior light spill | PointLight / emissive trim | **Rebuilt (Beacon lamps in test map)** |
| `cockpit.js` | 892 | Full interior dashboard instrument shader: gauges, needles, LCD, glass, steering wheel, reflection, dust | UMG/Canvas or material with `T_Strada_*` atlases; gauge needles = C++/UMG | **C++ step + UI materials** (out of look-scope for now) |
| `cockpit-weather.js` | 143 | Rain drops and wiper clears on windscreen | Translucent overlay material with `T_Strada_beads` + wiper mask | **Ready to rebuild** |
| `cronometro.js` | 71 | Stopwatch / stage timer face | UMG / mask material | **Ready to rebuild** |
| `reconstruct.js` | 49 | Start-line / reconstruction beacon light | Emissive material + beacon actor | **Ready to rebuild** |
| `soil-view.js` | 22 | Far terrain soil colour view | `M_Strada_Terrain_Hillside` instance | **Rebuilt via hillside** |
| `alpine.js` | 26 | Far alpine ridge tint and snow line | `M_Strada_Terrain_Hillside` snow term + `T_Strada_aretes` | **Rebuilt (material) / Ready (distant ridge mesh)** |
| `crinale.js` | 61 | Ridge line trees / silhouettes | `T_Strada_treeline` masked cards | **Ready to rebuild** |
| `falesia.js` | 28 | Cliff face strata | `T_Strada_slate/schist` on `M_Strada_Stone` | **Ready to rebuild** |

Sum of listed line counts = ~7,558 (matches the audit's ~7,400). The clone was read only; no source file changed.

## 2. Look constants ported (from `light.js`, `optics.js`, `surface.js`, `motor.js`)

- Sun: azimuth -0.536 rad; elevation h = mix(0.206, 0.062, a): afternoon 11.9 deg, sunset 3.55 deg.
- Key / bounce / mist (display RGB): afternoon key (1.09, 0.94, 0.71), bounce (0.465, 0.495, 0.547), mist (0.728, 0.805, 0.871); sunset key (1.22, 0.639, 0.32), bounce (0.378, 0.341, 0.39), mist (0.803, 0.623, 0.571).
- Rain clouds: key multiplied by (1 - 0.933 * cover), bounce/mist shifted greyer, storm colour = mist*(0.911 + (y-0.61)*0.769 - 0.327*broad).
- Ambient term: bounce*(0.847 + 0.306*n.y + 0.055*n.x); fog tint = mist*(0.78 + 0.22*sunShaft) + (0.132, 0.082, 0.027)*k*(1-rainCloud); aerial thickness 0.00082 + forest*0.00197 + rainCloud*0.00581, sight 650 m.
- Sky LUT uv: u = atan2(d.x, -d.z)/(2*pi) + 0.5; v = (asin(d.y) + 0.045) * 0.618889. Sun disc smoothstep(0.999932, 0.999961, s), corona 0.22*s^467 + 0.243*s^1968.
- Sky tone: colour compressed above 0.764 with 0.21*excess/(0.208 + 0.895*excess); below horizon fade to mist.
- Road: base lerp((0.321,0.317,0.318), (0.373,0.347,0.309), sideGutter) + large*0.159 + fine*0.285; wet = damp*(1 - inside*0.442); puddle = smoothstep(0.643, 0.783, water + 0.029*rain)*wet; roughness = 0.643 - 0.31*moisture - 0.321*puddle.
- Hillside: rock/grass/moss/snow mix from vertex colour (altitude/400, slope) + schist/slate/fields/chip samples.
- Final grade (optics.js develop): c = (c - 0.345)*1.087 + 0.351; cool toe +(0.009,0.011,0.016)*(1-smoothstep(0.08,0.51,y)); saturation mix(luma, c, 0.944 + 0.062*dusk - 0.091*weatherRain); vignette c *= 1.033 - 0.479*vig; shoulder compress excess = max(0, luma - 0.746), compressed = 0.311*e/(0.311 + 0.771*e), c *= 1 - (e - compressed)*0.854/max(0.001, broad); grain 0.0073*(noise-0.5).
- Car paint colours: Titanium #626a76, Vermilion #ab1e0a, Giallo #f2a218, Alpine #0e5148, Porcelain #d6d3cc, Midnight #15191f, Riviera #184e8a, Barolo #6f1223; finishes gloss / satin / pearl.
- Albedo note: Strada shades in display-referred space. In UE the road, hillside, stone and water albedos are converted to linear (pow 2.2) so they read as real PBR surfaces under the engine light, not as flat web colours.

## 3. UE assets built (in `UnrealProject/Content/Strada/`)

Materials `/Game/Strada/Materials/`:
- `M_Strada_Sky` (unlit, two-sided, Is Sky = true; Custom HLSL `air()` + LUT samples `T_Strada_luce`, `T_Strada_tramonto`), instances `MI_Strada_Sky_Afternoon`, `MI_Strada_Sky_Sunset`, `MI_Strada_Sky_Rain`.
- `M_Strada_PostGrade` (post process, After Tonemapping, Custom HLSL `develop()` grade), instances `MI_Strada_PostGrade_Sunset` (Dusk 1.0), `MI_Strada_PostGrade_Afternoon` (Dusk 0.0).
- `M_Strada_Road_Asphalt` (Default Lit; weather/fields/chip textures, puddles, wet roughness, UV0 output of Chat 7 road mesh), instances `MI_Strada_Road_SunsetDry`, `MI_Strada_Road_Wet`.
- `M_Strada_Terrain_Hillside` (Default Lit; schist/slate/fields/chip; vertex colour altitude+slope, UV0 planar world/8), instances `MI_Strada_Terrain_Afternoon`, `_Wet`, `_Sunset`, `_SampleGround` (flat sample ground with altitude/slope override).
- `M_Strada_Village_Atlas` (Default Lit; UV0 tile units, UV2.x tile index, vertex tint, `T_Strada_villages` 8x8 cells, 4 px pad), instance `MI_Strada_Village_Atlas_Sunset`.
- `M_Strada_Stone` (Default Lit boulders / stone, schist+fields+chip+moss).
- `M_Strada_Water` (Default Lit lake, `T_Strada_onda` ripples, fresnel, Dusk parameter).
- `M_Strada_CarPaint` (Clear Coat, flop colour, metallic/roughness), 24 instances: 8 colours x gloss/satin/pearl.
- `M_Strada_CarGlass` (Default Lit dark tint, rough 0.035).
- `M_Strada_Trim` + 7 instances (Rubber, Carbon, Chrome, Alloy, LampRed, LampClear, Gold).
- Other chats also added `M_Strada_Road`, `M_Strada_Terrain`, `M_Strada_Village` in the same folder; they are not part of this job and were left alone.

Textures `/Game/Strada/Textures/`: 22 assets `T_Strada_*` (see `docs/pipeline/strada_textures_manifest.json`), exported PNG source in `assets/strada/textures/` by `tools/strada/export_strada_textures.py`.

## 4. Test map

`/Game/Maps/Strada/Test_StradaLook` (file `Content/Maps/Strada/Test_StradaLook.umap`), built by `tools/strada/ue_build_testmap.py` and tuned by `tools/strada/ue_tune_testmap.py`:
- `Strada_SkyDome` (sphere, radius 1 km, `MI_Strada_Sky_Sunset`), `Strada_Sun` (pitch -3.55, yaw 59.3, 14, colour 255/208/152), `Strada_SkyLight` (captured scene, real time capture, 1.5, warm white), `Strada_Haze` (ExponentialHeightFog, density 0.007, falloff 0.06, opacity 0.78, warm inscattering 0.69/0.48/0.38), `Strada_PostProcess` (unbound, manual exposure 1.0, bloom 0.55, film slope 0.92 / toe 0.4 / shoulder 0.3, blendable `MI_Strada_PostGrade_Sunset`).
- Sample strip: `Strada_RoadSample_0..5` (road dry then wet), `Strada_Kerb_*`, `Strada_SampleGround` (hillside grass sample), boulders (`Strada_Boulder_*`, stone), village buildings `SM_Strada_Bottega/Albergo/Torre/Cappella` (atlas material), paint row (8 colours), `Strada_Sample_Glass/Chrome/Rubber`, `Strada_Lake_Water` (water plane behind the buildings).
- Beacons: `Beacon_Lamp_00..03` warm PointLights (900, radius 1800) with `Beacon_Glass_*` (LampClear) and `Beacon_Pole_*` (Carbon) at x = 400, 1500, 2600, 3400 along y = 640.
- Real route check actors (imported copies of Chat 6/7 FBX into `/Game/Strada/TestLook/Meshes`): `Strada_TerrainS0_Check`, `Strada_RoadS0_Check` with vertex colours imported.

Review shots in `assets/reviews/strada/`: `shot01_overview.png` (first build, broken sky), `shot02..03` (sky compile fix), `shot04_sunset_overview.png`, `shot05_sunset_overview.png`, `shot06_sunset_overview.png` (current sunset look: sky gradient, hillside, road samples, buildings, paint row, boulders, beacons), `shot07_route_s0.png` (real route S0 from above).

## 5. Open items

1. `docs/pipeline/STRADA_CPP_PORT_REPORT.md` does not exist in the repo; not written by Chat 10 at the time of this work.
2. Road lane markings (white dashes, centre stripe, yellow edge), `hardFrag` rails/lamps/glass prisms and `signFrag` are not built as separate materials yet; they need mesh UV/attribute conventions for markings and the sign atlas.
3. Sky mountain ring (`T_Strada_aretes` + `relief`) and lake-fresnel in `air()` are not in `M_Strada_Sky` yet; they need the distant ridge / terrain actor from Chat 6. Currently `T_Strada_aretes` and `T_Strada_relief` are imported but unused.
4. Vegetation, foliage cards, streams, waterfall, tunnel/bridge/fortress/stellas atlases etc. are listed as Ready to rebuild; they wait on the meshes from Chat 6/7 and are not look-critical for the first pass.
5. `M_Strada_Terrain_S0` mesh from Chat 6 imports as sparse ribbons around the road (shot07), not a closed terrain — that is a mesh export issue for Chat 6, not a material issue. The hillside material itself reads the vertex colours correctly.
6. `M_Strada_Road_Asphalt` texture scale on the sample planes is approximate; the road sample planes are a look test, the real check is the road S0 mesh once terrain is fixed.
7. Leftover sandbox test materials `M_Test_Sandbox2/3/4` in `/Game/Strada/Materials` could not be deleted from the live editor (delete returned False); remove them manually when the editor is idle.
8. Other chats use the same live editor; viewport camera position and map can change without notice, so screenshots were taken right after setting the camera with `EditorLevelLibrary.set_level_viewport_camera_info`.
