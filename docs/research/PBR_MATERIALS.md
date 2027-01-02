# PBR and material research

Question: should the game use physically based materials, and how does the
custom display-referred shader read authored PBR textures?

## 1. Problem

**[Desk research]** The project imports assets from Blender and CC0 libraries
that are authored with Principled BSDF / metallic-roughness conventions
(albedo, normal, roughness, metallic, emissive). The runtime renderer is
custom, display-referred GLSL built for the STRADA look. The material system
must:

- preserve the authored look of the base game and the London kits;
- fit 60 fps budgets on the target laptop;
- keep draw calls low with shared material families;
- stay inside the texture memory budget of 520 MB at High;
- only use assets with a recorded, compatible licence.

The core question is whether to replace the custom shader with a standard PBR
BRDF and image-based lighting, or to feed authored maps into the existing shader.

## 2. Options compared

| Option | Model | Strengths | Limits | Licence / terms | Outcome |
| --- | --- | --- | --- | --- | --- |
| Full metallic-roughness PBR with image-based lighting | Cook-Torrance BRDF, GGX NDF, Smith geometry, Fresnel-Schlick, prefiltered environment map, tone mapping (three.js `MeshStandardMaterial`, Filament, glTF 2.0 conventions) | Physical basis, energy conservation, reusable asset conventions, predictable under new lights | Changes the STRADA look, needs a real light/IBL pipeline, more shader cost, new tuning and revalidation of every scene | Three.js MIT; Filament Apache-2.0; glTF spec; references [S04][S11][S14][S16][S17] | Rejected for the world and car; used as a reference model |
| Display-referred custom shaders | Hand-tuned lighting, wetness, puddle mask, reflection and grade; albedo/normal/roughness maps sampled as inputs | Keeps the existing look and benchmark; low risk; cheap; one shared 4-family material set for buildings | Not physically energy-conserving; no IBL; material response is artistic, not measured | Project own work | Chosen |
| Hybrid: custom shader reads authored PBR maps | v008 albedo (sRGB), normal (tangent-space), roughness pages feed the custom London building shader | Keeps look while using higher-quality authored facade maps; no new material per building | Normal map perturbed shading only; roughness affects gloss/LOD/attenuation, not a GGX specular lobe; needs the custom shader path to stay in sync | Project own work; kit maps original | Chosen for London facades |
| Bake everything to vertex colour / flat tones | Flat tones and vertex colours only | Cheapest | No facade detail at street level | Project own work | Used for LDN1 family base and props; insufficient for hero facades |

Sources: LearnOpenGL PBR theory [S14]; Physically Based Rendering [S17];
Filament Materials Guide [S16]; glTF 2.0 specification [S11] and Khronos glTF
[S23]; Three.js MeshStandardMaterial docs [S04]; Three.js Texture docs [S07];
MDN WebGL best practices [S13].

## 3. What the renderer actually does

**[Verified conclusion]** The world and car use custom shaders, not
`MeshStandardMaterial`. The renderer does not use Three.js lights in the
driving scene; light is passed as uniforms (see
[THREEJS_RENDERING.md](THREEJS_RENDERING.md) and
[LIGHTING_RESEARCH.md](LIGHTING_RESEARCH.md)). Output is display-referred after
the optics chain: the base grade `c = (c - 0.345) * 1.087 + 0.351` in
[`game/src/optics.js`](../../game/src/optics.js), then a London grade branch
when `CITY` is true (night `(c - 0.175) * 1.12 + 0.175` with saturation
1.10; dusk and day `c *= .985`, `(c - 0.235) * 1.05 + 0.235`, saturation
.97).

**[Verified conclusion]** The road shader in
[`game/src/surface.js`](../../game/src/surface.js) computes a wet surface from
masks: moisture, puddle, wear, lane paint, drain covers, kerbs and pavement. The
roughness line is `rough = sat(.643 - .31*moisture - .321*puddle)`. The wet
asphalt base tone recorded in the art bible is around RGB 28, 29, 33. The road
mirror is a planar reflection texture (`mirrorMap`) projected with `mirrorVP`,
not a screen-space reflection or an environment-map lookup
([OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 2).

**[Verified conclusion]** London facades use three shared v008 pages at
2048 x 1024 (albedo, normal, roughness), each holding six 1,024 px tiles from 18
source tiles. In
[`game/src/london-buildings.js`](../../game/src/london-buildings.js) the loader
requests albedo as sRGB and normal/roughness as linear (`NoColorSpace`), with
mipmaps. In [`game/src/london-surface.js`](../../game/src/london-surface.js)
`v008Alb()` samples albedo, normal and roughness with `textureGrad`;
`v008WorldNormal()` transforms the tangent-space normal; roughness is turned
into gloss (`1 - rough`) and used for albedo attenuation and texture LOD. This
is a custom approximation, not a physically based BRDF.

**[Verified conclusion]** Building geometry is merged into four material
families — masonry, trim, glass, glow — plus one ground material and one
optional hero material, with LOD2 reduced to one masonry silhouette per chunk
([`game/src/city.js`](../../game/src/city.js);
[`game/src/london-buildings.js`](../../game/src/london-buildings.js)). This
avoids one material or draw call per building. v009 street detail and v009b
interior rooms merge into the same four families (rooms switch index lists for
their states, with zero extra restore draws). v004 props and v011 street life
add one merged vertex-colour draw per chunk LOD outside the four families. The
two AccuCities GLBs keep their own glTF materials (roughness 0.88, metalness 0,
sRGB diffuse) and sit 120-180 m outside the loop. The LDN1 pack
([`game/src/london-pack.js`](../../game/src/london-pack.js)) stores tone and
atlas cell attributes rather than per-asset materials.

**[Verified conclusion]** The car surface uses `game/src/surface.js` and
`game/src/patina.js` (`setCoat`). Paint, glass and body reflections come from
the cube probe and the shared shader path, not from Three.js PBR materials
([OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 3).

## 4. Texture budget and assets

**[Desk research]** Texture size rule: 2,048 px or smaller atlases, three
channels packed where possible, and no per-building unique 4K maps. The public
London kits fit this rule: v001 masonry/data atlases are 2,048 x 1,024, the v008
set packs 18 1,024 px source tiles into three 2,048 x 1,024 runtime maps, and
the v006 landmark kit uses seven 1,024 px atlas pages
([PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md) and kit READMEs;
[game/public/london/v008/README.md](../../game/public/london/v008/README.md);
[game/public/london/v006/README.md](../../game/public/london/v006/README.md)).

**[Desk research]** External material sources with compatible licences:

- Poly Haven textures and HDRIs, CC0 1.0 [S54][S56][S57][S58][S59].
- ambientCG materials, CC0 1.0 [S55].
- Authored project kits, project original.

Poly Haven candidates (asphalt, brick pavement, roller shutter, night HDRI)
were load-checked in Blender on the working tree but are not imported into the
public runtime
([OVERDRIVE_LONDON_FREE_ASSETS.md](../pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md);
[PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 2).

## 5. Limits

- **[Verified conclusion]** The runtime is not energy-conserving PBR. There is
  no GGX/Cook-Torrance specular BRDF, no split-sum environment BRDF LUT and no
  tone-mapped linear output in the world/car path. Calling the look "PBR" would
  be wrong. The accurate description is "display-referred custom shading that
  consumes authored PBR-style maps".
- **[Desk research]** Normal and roughness maps on v008 facades modify shading
  and gloss but do not drive a physical BRDF. Any claim that the materials are
  "physically accurate" is unsupported.
- **[Verified conclusion]** Texture memory is a measured cost, not a guess:
  pipeline-recorded look-audit runs show texture memory rising from 284.46 MB
  (v009, Step 2) to 412.46-413.04 MB (v014, Step 6) while staying under the
  520 MB High gate. These are working-tree runs, not public-snapshot
  measurements. See [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md).
- **[Desk research]** No material error metric (for example luminance delta or
  normal-map error) is recorded. The look audit used rendered stills and visual
  review.
- **[Verified conclusion]** Three.js texture colour-space handling must be
  explicit. The public loaders set albedo to `SRGBColorSpace` and normal /
  roughness to `NoColorSpace`; changing that would alter the look. Three.js
  provides `Texture.colorSpace` and disposal guidance [S07][S08].

## 6. Experiments

**[Completed experiment, recorded in project docs]** Half Light hero map
binding (Step 2b): the v001 half-light colour, normal and roughness maps were
bound with `flipY` off, colour sRGB, normal and roughness raw. The v001 pack
also binds masonry/data/trim atlases that were previously drawing the 1 x 1
fallback atlas. Result recorded as fixes in the look audit section 10.1; no
before/after frame-time comparison was recorded for this change alone
([OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md), section 10.1).

**[Completed experiment, recorded in project docs]** v008 page packing: 18
source tiles at 1,024 px packed into three runtime pages at 2048 x 1024. The
v008 set decodes to 33.55 MB, raising probe texture memory from about 343 MB to
about 375 MB (v012 to v013) in the look audit record
([OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md), section 13.2;
[PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md)).

**[Completed experiment, recorded in project docs]** The v009/v009b/v011
district rollout changed no material family, draw path or asset file: drawables
stayed 665 and kit draws 225 while street-life triangles fell 2.2% (E-18;
[OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
section 10; [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md)).

**[Verified conclusion]** No experiment on this hub compared the custom shader
against a PBR path. No measured basis exists to claim a PBR path would be
faster or slower on this hardware.

**[Planned experiment, P-06]** Material parity test: render the same London
camera with the current custom shader and a reference metallic-roughness shader
(`MeshStandardMaterial` with an environment map) and record: screenshot diff,
frame time, shader compile time, draw calls and texture memory. Not run.

## 7. Decision

**[Verified conclusion]** Keep the display-referred custom material path for
the world and car. Use PBR conventions for authoring and import: sRGB albedo,
linear normal and roughness maps, 2,048 px shared atlases, four building
families, and authored PBR maps sampled into the custom shader. Do not introduce
a full PBR BRDF or per-building materials. Recorded in
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-02 and D-08.

Implementation links:

- Road and wet-surface shader:
  [`game/src/surface.js`](../../game/src/surface.js) (public commit `da8aaa4`).
- London facade and ground shader:
  [`game/src/london-surface.js`](../../game/src/london-surface.js) (public
  commit `6e2899e`).
- v008 texture loader:
  [`game/src/london-buildings.js`](../../game/src/london-buildings.js) (public
  commit `6e2899e`; v009 merge and AccuCities mount in `c776e3e`, v009b rooms
  in `b479c97`).
- Street architecture:
  [`game/src/london-architecture.js`](../../game/src/london-architecture.js)
  (public commit `c776e3e`).
- Interior rooms and street life:
  [`game/src/london-interiors.js`](../../game/src/london-interiors.js) and
  [`game/src/london-streetlife.js`](../../game/src/london-streetlife.js)
  (public commit `b479c97`).
- LDN1 pack:
  [`game/src/london-pack.js`](../../game/src/london-pack.js) (public commit
  `da8aaa4`).
- Kit texture manifest:
  [`game/public/london/v008/README.md`](../../game/public/london/v008/README.md).
- Optics grade: [`game/src/optics.js`](../../game/src/optics.js) (public
  commit `da8aaa4`).

## 8. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S04 | MeshStandardMaterial (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/materials/MeshStandardMaterial> | Reference only |
| S07 | Texture (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/textures/Texture> | Reference only |
| S08 | How to dispose of objects | Three.js authors | <https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects> | Reference only |
| S11 | glTF 2.0 Specification | Khronos Group | <https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html> | Specification; reference only |
| S13 | WebGL best practices (MDN) | Mozilla | <https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices> | Reference only |
| S14 | LearnOpenGL: PBR Theory | Joey de Vries | <https://learnopengl.com/PBR/Theory> | Reference only |
| S16 | Filament Materials Guide | Google | <https://google.github.io/filament/Materials.html> | Reference only; Filament Apache-2.0 |
| S17 | Physically Based Rendering: From Theory to Implementation | Matt Pharr, Wenzel Jakob, Greg Humphreys | <https://pbr-book.org/> | Free online edition; reference only |
| S23 | khronos.org/gltf | Khronos Group | <https://www.khronos.org/gltf/> | Reference only |
| S54 | Poly Haven licence | Poly Haven | <https://polyhaven.com/license> | CC0 1.0 |
| S55 | ambientCG licence | ambientCG | <https://ambientcg.com/license> | CC0 1.0 |
| S56 | Asphalt 03 | Poly Haven | <https://polyhaven.com/a/asphalt_03> | CC0 1.0 |
| S57 | Brick Pavement 04 | Poly Haven | <https://polyhaven.com/a/brick_pavement_04> | CC0 1.0 |
| S58 | Rollershutter Window 01 | Poly Haven | <https://polyhaven.com/a/rollershutter_window_01> | CC0 1.0 |
| S59 | Cobblestone Street Night (HDRI) | Poly Haven | <https://polyhaven.com/a/cobblestone_street_night> | CC0 1.0 |
