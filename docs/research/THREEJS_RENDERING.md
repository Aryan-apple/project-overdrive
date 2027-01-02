# Three.js and WebGL 2 rendering research

Question: why does Project Overdrive render with Three.js and WebGL 2, and what
does the custom shader path add?

## 1. Problem

**[Desk research]** Project Overdrive is a browser racing game that must run from
a static Vite build on desktop and mobile browsers. It needs:

- WebGL 2 features (instancing, 3D textures if needed, multiple render targets)
  in every target browser;
- a look that matches the STRADA engine: display-referred wet roads, sky,
  puddles, rain, bloom and grade;
- a frame budget of 60 fps at High on the target laptop;
- a small, auditable codebase with no framework and no TypeScript toolchain;
- one renderer path shared by Passo Sera and London.

## 2. Options compared

| Option | Strengths | Limits | Licence / terms | Outcome |
| --- | --- | --- | --- | --- |
| Three.js 0.180.0 on WebGL 2, custom `ShaderMaterial` renderer | Stable WebGL abstraction, buffer/material/render-target handling, glTF loader, large docs; easy Vite build | Three.js lights and PBR helpers are not used; must manage render targets, layers, disposal and shader compilation | MIT [S72] | Chosen |
| Raw WebGL 2 | Full control, no library | Reimplements buffers, shaders, state, textures, context loss, glTF loading; slower to maintain | WebGL 2 spec [S10] | Rejected |
| Three.js built-in PBR materials (`MeshStandardMaterial`) | Physical materials, lights, env maps, tone mapping for free | Does not match the STRADA display-referred look; three.js r155 changed default light-intensity behaviour, which would alter lighting unless configured; harder to port the existing shaders | Reference only [S04][S19] | Rejected for the world and car; standard math is used only as a reference |
| Native engine with web export | Rich tooling | Larger download, different licensing, cannot reuse the STRADA shader code | Not evaluated | Rejected |
| WebGPU renderer | Newer API and lower CPU overhead | Not in Three.js stable path in this codebase; no device/browser test done; would require a second shader path | Not evaluated | Not used |

Sources: Three.js docs [S01], manual [S02], WebGLRenderer [S03],
MeshStandardMaterial [S04], glTF 2.0 spec [S11], Khronos glTF page [S23],
WebGL 2.0 spec [S10], MDN WebGL API [S12], MDN best practices [S13], MDN
WebGL2RenderingContext [S22], WebGL2 Fundamentals [S21], Three.js r155 release
notes [S19], r180 release notes [S20], and the Three.js repository [S72].

## 3. How the project uses Three.js

**[Verified conclusion]** The public tree uses Three.js `0.180.0` and Vite
`7.3.8` ([`game/package.json`](../../game/package.json)). The game is plain
JavaScript ES modules with no UI framework and no TypeScript.

**[Verified conclusion]** The renderer in
[`game/src/renderer.js`](../../game/src/renderer.js):

- creates `THREE.WebGLRenderer` with `antialias: false`,
  `powerPreference: 'high-performance'`, `alpha: false`, `stencil: false`;
- uses render targets for the sun shadow, planar road mirror (base 720 x 405,
  scaled by the preset), cube probe, main colour, air and optics passes;
- sets layer masks for main, mirror, probe and shadow passes. The driving camera
  enables layers 0-7 and 9; the mirror camera enables layers 3, 4, 5 and 8; the
  probe camera enables layers 1 and 3;
- disables automatic matrix updates on static London geometry after building
  ([`game/src/city.js`](../../game/src/city.js));
- runs one worker in the base environment for scatter/road packets; the London
  city in this snapshot builds synchronously.

**[Verified conclusion]** World and car shading use custom GLSL, not Three.js
built-in lights. A search of `game/src/` on 2027-01-02 found no
`THREE.PointLight`, `SpotLight`, `DirectionalLight`, `AmbientLight`,
`HemisphereLight` or `RectAreaLight` in the driving renderer, London modules or
light code. Three.js light objects exist only in the campaign stage
([`game/src/campaign/stage.js`](../../game/src/campaign/stage.js)) for campaign
scenes. Driving light comes from the analytic `LightRig` and lamp pools in
[`game/src/light.js`](../../game/src/light.js) and
[`game/src/london-surface.js`](../../game/src/london-surface.js).

**[Verified conclusion]** The optical chain is in
[`game/src/optics.js`](../../game/src/optics.js). The passes are air, resolve,
isolate, scatter and final grade. On base maps the fixed display-referred grade
line is `c=(c-.345)*1.087+.351` with a shoulder above 0.74
([OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 3.3). On London, `new Optics(..., CITY)` enables the `LONDON_NIGHT`
shader define and the final pass adds a London grade branch: night
`(c-.175)*1.12+.175` with saturation 1.10; dusk and overcast day `c*=.985`,
`(c-.235)*1.05+.235`, saturation .97, with a soft roll-off above 0.86. Bloom
strength 0.5 and threshold 1.4 are style constants; the London branch
multiplies lamp aura and glow by 2.0 (night), 1.15 (dusk) or 0.42 (day). There
is no Three.js `EffectComposer` and no tone-mapped PBR output.

**[Desk research]** The base engine contains 49 GLSL files with about 7,500
lines of shader code (project record; not re-counted for this hub). Shader
correctness is checked by `verify:shaders`, which is excluded from the public
tree with `game/tools/`
([PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 3).

**[Desk research]** Three.js r155 changed the default `useLegacyLights` setting
to false, which alters the intensity behaviour of built-in lights. Because the
game's world and car use custom shaders, this change does not alter the look
path. The camera/environment and line-light paths in campaign scenes use
Three.js lights, so any future Three.js upgrade should test campaign scenes
separately. Source: Three.js r155 release notes [S19].

## 4. Asset path

**[Verified conclusion]** The London runtime assets are served from
`game/public/london/`: GLB kits with JSON manifests (v004, v005, v007; the
AccuCities blocks are GLBs too), the v008 PNG pages, the `.bin` landmark LOD
chains (v006), and JSON-only runtime kits (v009 detail, v009b interiors, v011
street life). Loaders use Three.js `GLTFLoader`, `TextureLoader` and
`three` APIs. The LDN1 slice pack uses a custom binary format decoded in
[`game/src/london-pack.js`](../../game/src/london-pack.js): magic `LDN1`,
version 1, four material families, quantised positions and normals, and 32-bit
indices. Model export from Blender uses the glTF 2.0 exporter manual path
([S49]); the glTF 2.0 specification is the format reference [S11].

**[Verified conclusion]** Texture and geometry resources are owned or shared
through `userData.own` and disposed with `geometry.dispose()` / texture
disposal helpers ([`game/src/renderer.js`](../../game/src/renderer.js),
`release()` and `target()`). Three.js's disposal guidance is used as the
reference [S08].

## 5. Limits and risks

- **[Verified conclusion]** No frame-time comparison between this renderer and
  another option exists in the public tree. `tools/profile.mjs` and
  `tools/probe.mjs` are excluded from the public tree; recorded probe results
  are copied in [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md).
- **[Desk research]** The camera enables layers 0-7 and 9, while the mirror
  camera enables layers 3, 4, 5 and 8 and the probe camera layers 1 and 3. Any
  new layer assignment must be checked against these masks.
  `game/src/renderer.js` line 103 enables layer 9 with the comment "Opaque
  foreground depth, main camera only".
- **[Hypothesis]** A WebGPU port could reduce CPU overhead, but it would need a
  second shader path and new tests. It is not planned.
- **[Verified conclusion]** The public tree has no automated browser rendering
  test. `game/tools/` is not published, so the shader check and portrait
  scripts cannot run. The Node test suite (85 files, 550 tests, all pass on
  public head `9218162`, E-19) covers pure logic and data checks, including
  renderer-adjacent modules, but it does not prove GPU output.
- **[Verified conclusion]** WebGL 2 is a hard requirement. Browsers without
  WebGL 2 cannot run the renderer; no WebGL 1 fallback path exists in the public
  tree (`THREE.WebGLRenderer` with default WebGL 2 context).

## 6. Decision

**[Verified conclusion]** Render with Three.js on WebGL 2 using the custom
display-referred STRADA shader path and its fixed optics chain. Do not move the
world or car to `MeshStandardMaterial`, PBR lighting, `EffectComposer` or
WebGPU. Keep plain JavaScript ES modules and Vite. Recorded in
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-01 and D-02.

Implementation links:

- Renderer: [`game/src/renderer.js`](../../game/src/renderer.js) (public commit
  `da8aaa4`).
- Optics: [`game/src/optics.js`](../../game/src/optics.js) (public commit
  `da8aaa4`).
- Light: [`game/src/light.js`](../../game/src/light.js) (public commit
  `da8aaa4`).
- London surface shader:
  [`game/src/london-surface.js`](../../game/src/london-surface.js) (public
  commit `6e2899e`).
- Pack decoder: [`game/src/london-pack.js`](../../game/src/london-pack.js)
  (public commit `da8aaa4`).
- Build config: [`game/package.json`](../../game/package.json) and
  [`game/vite.config.js`](../../game/vite.config.js).
- Design:
  [STRADA_WEB_RENDERING.md](../pipeline/STRADA_WEB_RENDERING.md) (public commit
  `da8aaa4`), [OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md)
  and [OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md).

## 7. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S01 | Three.js documentation | Three.js authors | <https://threejs.org/docs/> | Reference only; Three.js MIT |
| S02 | Three.js manual | Three.js authors | <https://threejs.org/manual/> | Reference only |
| S03 | WebGLRenderer (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/renderers/WebGLRenderer> | Reference only |
| S04 | MeshStandardMaterial (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/materials/MeshStandardMaterial> | Reference only |
| S08 | How to dispose of objects | Three.js authors | <https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects> | Reference only |
| S10 | WebGL 2.0 Specification | Khronos Group | <https://registry.khronos.org/webgl/specs/latest/2.0/> | Specification; reference only |
| S11 | glTF 2.0 Specification | Khronos Group | <https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html> | Specification; reference only |
| S12 | WebGL API (MDN) | Mozilla | <https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API> | Reference only |
| S13 | WebGL best practices (MDN) | Mozilla | <https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices> | Reference only |
| S19 | Three.js r155 release notes | Three.js authors (GitHub) | <https://github.com/mrdoob/three.js/releases/tag/r155> | Reference only |
| S20 | Three.js r180 release notes | Three.js authors (GitHub) | <https://github.com/mrdoob/three.js/releases/tag/r180> | Reference only |
| S21 | WebGL2 Fundamentals | WebGL Fundamentals | <https://webgl2fundamentals.org/> | Reference only |
| S22 | WebGL2RenderingContext (MDN) | Mozilla | <https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext> | Reference only |
| S23 | glTF | Khronos Group | <https://www.khronos.org/gltf/> | Reference only |
| S49 | glTF 2.0 (Blender Manual) | Blender Foundation | <https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html> | Reference only |
| S72 | three.js repository | Three.js authors | <https://github.com/mrdoob/three.js> | MIT |
