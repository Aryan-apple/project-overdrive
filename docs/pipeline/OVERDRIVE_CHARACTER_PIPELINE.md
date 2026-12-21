# Project Overdrive — Milestone 3 prep: character import pipeline

Status: research and design only. Date 2026-12-21. No game code and no Unreal
file was changed. Nothing was installed, bought or deployed.

Scope: how a canon Project Overdrive character gets from a free source into the
browser game (Three.js 0.180.0 / WebGL 2, STRADA renderer) and stands in a
cinematic shot. Read with [CHARACTER_BIBLE.md](../../CHARACTER_BIBLE.md),
[OVERDRIVE_ART_BIBLE.md](OVERDRIVE_ART_BIBLE.md) (look rules, sections 2, 6, 7,
9, 10), [STRADA_WEB_RENDERING.md](STRADA_WEB_RENDERING.md) (renderer facts) and
[OVERDRIVE_FRAMEWORK_ARCHITECTURE.md](OVERDRIVE_FRAMEWORK_ARCHITECTURE.md)
(Milestone 2 character manager: names, labels and colours only).

Licence web pages were read on 2026-12-21. Quotes are copied exactly. Prices,
terms and web services can change: check each licence page again on the day we
download.

**Short answer.** The single best option is **MPFB2** (the MakeHuman Plugin For
Blender): a free Blender add-on that builds a rigged, clothed, animation-ready
human from CC0 parts. It is the only free option that lets us build all 11 canon
people (ages 26-58, different builds, hair, clothes and skin) in the exact canon
look, fully offline, with a face rig (ARKit shape keys) and a Mixamo-compatible
rig. For body animation, use **Quaternius Universal Animation Library 1
Standard** (CC0, GLB, one file with idle, walk and interact). For lip-sync
later, use **Rhubarb Lip Sync** (MIT, offline) or **wawa-lipsync** (MIT, real
time). Section 7 gives the first test.

---

## 1. Canon characters (from CHARACTER_BIBLE.md and the Art Bible)

The Character Bible owns names, roles, story and look. The Art Bible (section 2)
owns colour anchors and light rules. Nothing below is new; it is the canon
copied into one table so the modeller does not invent a new version.

| Person | Role, age, nationality | Canon look (Character Bible §3-13) | Colour anchor (Art Bible §2) | Light rule (Art Bible §2) |
| --- | --- | --- | --- | --- |
| Elias Mercer | Driver, protagonist, 27, British | Dark hair, a day of stubble, grey jacket over a dark shirt, worn boots, scar on the left hand. Stands still in a room. | Slate grey 88,96,108 | Never the brightest thing in frame; still, half in shade |
| Isabella Hart | Girlfriend, actress, 26, British | Red coat in the prologue and as a Paris memory, dark hair, small scar above the eyebrow, plain clothes in captivity. Keeps her posture. | Deep red 140,26,32 | One warm edge light on the coat; the red is the frame accent |
| Nathan Cole | Best friend, recruiter, 29, British | Good jacket, cheap shoes, a watch he cannot afford. Always the best-dressed person in a bad room. | Racing green 18,54,42 | Lit warm and slightly too bright, like a stage |
| Marco De Luca | Rival, then friend, 31, Italian-British | Dark curls, red jacket, a watch from his father. | Vettori red 168,32,36 | Matches his car; warm key from his car side |
| Chloe Bennett | Tech and intelligence, 26, British | Silver jacket, dark trousers, a tablet that never leaves her hand. Dresses for a cold office. | Silver 176,180,184 | Cool indoor light, sharp and even |
| Daniel Reyes | Mechanic, engineer, 34, British | Blue overalls, a pencil behind the ear, hands that are never clean. | Workshop blue 36,62,102 | Warm work-lamp light, low and local |
| Sophie Laurent | French intelligence contact, 33, French | Black coat, short hair, a plain watch. Looks like a lawyer, moves like a soldier. | Black 24,24,28 | Hard side light, true blacks, no fill on one side |
| Victor Moretti | Central antagonist, 58, Italian | Ivory suit, no tie, silver hair. A glass of water. Never stands when a guest arrives. | Ivory 214,206,188 | Brightest soft thing in a dark room; centred, slow |
| Adrian Cross | London fixer, 45, British | Long coat, good shoes, a folder he never opens. Always leaving. | Charcoal 52,54,58 | Lit from a doorway behind; face half dark |
| Lucien Vasseur | Paris antagonist, 49, French | Burgundy suit, a vintage watch, a coat over the shoulders. Never carries anything. | Burgundy 94,26,32 | Warm, flattering, slightly too much light |
| Anton Varga | Meridian Front leader, 46, not tied to a real nation | Olive field jacket, no insignia or symbols, a watch and a clean shirt. | Olive 92,94,60 | Flat, even, no rim, no decoration |

Rules the models must obey (Art Bible §2 and §10):

1. One accent per frame. Isabella's red and Marco's red never appear as big
   blocks in one gameplay shot.
2. No brand, slogan, real flag or real symbol on any garment or accessory.
3. Skin gets the same key + cool ambient as the world (warm key, cool fill about
   0.46, 0.49, 0.55). Blacks keep detail at night: never below 18,18,20.
4. Stylised realism. No cartoon exaggeration. No photoreal skin.
5. Faces read at 20 studs (roughly 6 m: the Art Bible quotes 15 studs as about
   4.5 m; the stud size is not fixed in the web docs).
6. The scar is on Elias's left hand. Isabella's small scar is above the eyebrow.
   A "day of stubble" for Elias, silver hair for Moretti, dark curls for Marco,
   short hair for Sophie: these are canon, not options.

**What is out of date and must not be copied.** CHARACTER_BIBLE.md section 17
says "Rigs are R15 with human proportions" and "The style must survive Roblox
lighting." Section 19 lists Roblox part-built models (`CharacterKit.luau`,
`CastConfig.luau`, "30 to 38 parts", "20 studs"). Those are Roblox-era facts.
The web game is Three.js and has no R15 rig and no Roblox lighting. The web
pipeline keeps the canon look and proportions, and needs its own rig. This is a
document question for the HEADMASTER: the Bible should say "stylised realism,
human proportions, faces read at about 6 m" and name the web rig, once M3
starts. Do not silently rewrite the Bible in this doc.

---

## 2. Free, commercially usable character options

All options were checked against at least three sources: the official page, the
official licence / terms / FAQ page, and a third-party source (store listing,
repository, documentation or review). "Not stated" means no official number was
found.

### 2.1 Comparison

| Option | Licence line (exact) | Poly count | Rig | Face rig | Fit for Overdrive |
| --- | --- | --- | --- | --- | --- |
| **MPFB2 / MakeHuman** | "All core assets are shared under Creative Commons, CC0." Code GPL/AGPL | Base body: fixed mesh, 13,380 vertices, about 26,756 tris with helpers removed; clothes and hair add on top (not stated per outfit) | Default, Rigify, GameEngine, CMU MB and **Mixamo** rigs | Yes: face bones and shape keys; CC0 packs: 54 ARKit face units, Microsoft-style and Meta/Oculus-style visemes | **Best.** Any age, build, face and skin tone; 11 distinct canon people; offline; CC0 |
| **Mixamo characters** | "You can use both characters and animations royalty free for personal, commercial, and non-profit projects including: ... Create video games." | Not stated by Adobe. Third-party: Y Bot about 34k tris (one measurement), Mixamo dataset 2,374-35,128 vertices per character | Mixamo auto-rig (`mixamorig:*`, about 65 bones) | Not stated; no face bones or blendshapes documented | Good backup. Fixed cast of characters, cannot match 11 canon looks; needs a free Adobe ID; no raw-file redistribution; no use to train AI |
| **Quaternius** (Universal Base Characters, Ultimate Modular Men/Women) | Pack pages: "License CC0" / "free to use in personal and commercial projects." Site licence page (2026-08-28) now says QAL v1.0: "You can use these assets, free of charge, in personal, educational, and commercial games and other projects, with no credit required. You just can't resell or redistribute the assets themselves as assets." | Universal Base Characters: "Average 13k triangle count". Modular packs: not stated | Humanoid rig ("compatible with retargeting in any engine") | Not stated; none documented | Good for crowds and background, not for hero faces. Stylised low-poly look is weaker than "stylised realism". Check the `License.txt` inside the zip |
| **Ready Player Me** | "Any avatar created using the Ready Player Me Avatar Creator is available under the Creative Commons 4.0 license, allowing you non-commercial use." Commercial use needed a free developer signup | Not stated (LOD ratios only; custom assets capped at 30,000 tris) | Mixamo-compatible, fully skinned | Yes: ARKit 52 blendshapes + 15 Oculus visemes | **No.** Service closed on 31 January 2026 (after the Netflix acquisition); hosted avatars and API are gone |
| **Blender Studio Human Base Meshes v1.4.1** | Blender demo files card: "CC0" | Not stated (sculpting base meshes with multires levels) | None | None | Useful as a sculpting reference; not a character by itself |
| **VRoid Studio / VRM** | VRoid guidelines: "Any individual or corporation may sell or use for commercial purposes any mesh, texture, or preset item provided by VRoid Studio ... provided that no special clauses are indicated in the license." Each VRM file carries its own licence settings | Not stated | VRM humanoid (not Mixamo) | Yes: VRM expressions (5 vowels, blink, 5 emotions, gaze) | **No.** Anime style does not fit the canon look |
| **Kenney Animated Characters** | Pack page: "CC0 License"; licence file: "License: (Creative Commons Zero, CC0)" | Not stated; third-party about 6,700 tris for a 4-skin scene, about 900 tris per character | Own simple rig | None | **No** for heroes; blocky style; thin animation set |
| **Sketchfab CC0 rigged humans** | Per model. Fab/Sketchfab help: "With a Creative Commons license ... you need to credit the creator (except for CC0)." | Varies per model (196 tris to 144k tris) | Varies (Mixamo, own) | Varies | Only as a per-file source; check the licence badge, not the title; record licence and date per file |

### 2.2 The recommended option: MPFB2 (MakeHuman Plugin For Blender)

- **Where:** `https://extensions.blender.org/add-ons/mpfb/`, version 2.0.18
  (2026-10-10, 43.8 MB). Asset packs:
  `https://static.makehumancommunity.org/assets/assetpacks/index.html`.
- **Licence line (MakeHuman licence page):** "Both MakeHuman and MPFB are open
  source projects with a split license, with the goal that there should be as
  close to no restrictions whatsoever on the graphics parts." / "All core
  assets are shared under Creative Commons, CC0. The effective consequence of
  this is that you are free to do as you see fit with the asset or derivates of
  the assets. You do not need to pay anything, include any copyright notices
  nor give attribution." / "The source code of MPFB is shared under GPL and the
  source code of MakeHuman is shared under AGPL."
- **Extension listing line:** "The addon is GPL and the asset packs are CC0 or
  CC-BY, so what you make is yours, commercial work included."
- **Asset pack licences:** the pack index sorts them. CC0 packs we need:
  MakeHuman system assets, Skins 02 (natural male skins), Hair 01 (mostly
  low-poly hair), Bodyparts 05 (beards and moustaches), Suits 01 (formal suits
  by Margaret Toigo), Shirts 01 (t-shirts, sweaters, tops), Pants 01, Shoes 01
  (shoes and boots), Equipment 01-03 (bags, tools, a folder),
  Glasses 01, Poses 01-04. Functional packs under CC0: Visemes 01
  (Microsoft-style), Visemes 02 (Meta/Oculus-style), Faceunits 01 (54 ARKit
  face units), Hair editor. CC-BY packs (credit needed): Shirts 02 (long-sleeve
  shirts, cardigans), Shoes 03 (boots), Hair 02/03, Pants 02, Suits 03/04. The
  full list is on the pack index page; check the licence column on each pack
  page before download.
- **Blender version:** extension manifest says `blender_version_min = "4.2.0"`,
  "Blender 4.2 LTS and newer". Our Blender is 5.3.1. The 2.0.18 release notes
  say the Hair editor was fixed for 5.2 and "works on 4.2 through 5.2" — 5.3 is
  not named. **Risk:** MPFB2 on 5.3.1 is untested by its author. The first
  pipeline test must install it in Blender 5.3.1 and build one character
  headless. If the hair editor fails on 5.3, use plain Hair 01 meshes (no hair
  editor) or a Blender 4.2 LTS install for authoring only. This is the top open
  item.
- **Poly count:** the hm08 base mesh is fixed topology (13,380 vertices for the
  body group; about 26,756 triangles with helpers removed). Clothes, hair and
  eyes add on top. Expect 35-55k triangles for a clothed hero LOD0. Measure each
  export; do not guess.
- **Rig:** MPFB "Add rig" offers Default, Rigify, GameEngine, CMU MB and
  **Mixamo**. Choose **Mixamo** so the free Mixamo-compatible clips and the
  Quaternius library (Mixamo-style bone names without the prefix) need only a
  name map, or GameEngine if we prefer a smaller rig. Rig is added to the body,
  with weights.
- **Face rig:** MakeHuman rigs have face bones and an expression mixer, and the
  CC0 functional packs add shape keys: Faceunits 01 ("ARKit style faceunits
  contributed by Mika Suominen"), Visemes 01 ("Microsoft style visemes"),
  Visemes 02 ("Meta/Oculus style visemes"). Faceunits 01 can be used
  "standalone as common targets, or in combination with the export copy
  panel". Those shape keys export to glTF as morph targets.
- **Why it fits:** one tool can make all 11 canon people (age 26 to 58, British,
  Italian, French, different builds, dark curls, silver hair, short hair,
  stubble, clean-shaven), with canon clothes recoloured to the Art Bible
  anchors. It runs fully offline, has no account, no service that can shut
  down, and everything we would download is CC0.

---

## 3. Import path into Three.js

### 3.1 Authoring chain (offline, Blender 5.3.1)

1. Copy of the game (scratch), not the live tree: MPFB2 builds the body (age,
   weight, muscle, height, face sliders), adds skin, eyes, teeth, hair, beard,
   clothes, shoes and props.
2. Add the rig (Mixamo option) and weights. Clothes and hair that are separate
   meshes are skinned to the same armature.
3. Add face shape keys from Faceunits 01 (the 52 ARKit names) on the body mesh.
   Name the shape keys with the ARKit names so Three.js shows them in
   `morphTargetDictionary`.
4. Set material slots to our own surface classes: `skin`, `cloth`, `leather`,
   `hair`, `eye`, `metal`. The colours are the Art Bible anchors. The textures
   become simple data/albedo maps (1024 px, see 3.3).
5. Export one `.glb` per character with: the skinned meshes, the armature,
   morph targets, no cameras/lights, no baked animation. Export settings: +Y up,
   apply modifiers, **4 bone influences per vertex** (glTF and Three.js use only
   the first 4), skinning on. Keep the `.blend` as reference (same rule as
   `art/*.blend`).
6. Animations are separate `.glb` files or clips (section 4), baked on the same
   rig in Blender, so nothing is retargeted at run time.
7. Optimise with `@gltf-transform/cli`: `resample`, `prune`, `dedup`, `meshopt`
   (keeps skinning and morphs), `textureCompress` to WebP (1024 px).
   Use Draco only for static geometry, not for skinned characters.

### 3.2 Loading in the game (Three.js 0.180.0)

- `GLTFLoader` from `three/addons/loaders/GLTFLoader.js`; the result gives
  `gltf.scene` and `gltf.animations` (an `AnimationClip[]`). Set
  `mesh.castShadow = true` on meshes.
- Multiple copies of one character: `SkeletonUtils.clone(source)` (not
  `Object3D.clone()`); geometry and materials are shared by reference, each
  copy gets its own skeleton and `AnimationMixer`.
- Play clips with `AnimationMixer`: `mixer.clipAction(clip).play()`,
  `mixer.update(dt)` each frame; cross-fade idle/walk with `crossFadeTo` or
  `fadeIn/fadeOut`. One-shot clips (interact, pickup): `LoopOnce`,
  `clampWhenFinished = true`.
- Bone limits: 4 influences per vertex (hard limit in Three.js). The bone
  matrices go to the GPU as a float texture (16 bones = 8x8, 64 = 16x16,
  256 = 32x32). 65-70 bones (hands with fingers) is fine. Cost of a skinned
  character is mostly the per-frame bone texture upload and draw calls, not
  the vertex count.
- LOD: 3 levels per hero character (Art Bible §9). LOD0 hero (cutscene) target
  <= 60k tris, LOD1 about 20k (gameplay, no fingers), LOD2 about 8k (far
  street). A far LOD can drop finger bones, which shrinks the bone texture.
- GLB size target: under 3 MB per hero character with 1024 px WebP textures
  and meshopt. Measure it.

### 3.3 Animation retargeting from free libraries

Three routes, in order of preference:

1. **Same skeleton, no retargeting (recommended).** Build the character with
   MPFB's Mixamo rig. Quaternius UAL bone names are Mixamo-style without the
   prefix (`Hips`, `Spine`, `LeftArm` ...) and the library page says it is
   "created using a universal humanoid rig ... ready for retargeting" and
   "Compatible with other common rigs (Mixamo for example)". Retarget once,
   offline, in Blender, bake the clips on our rig, export. The runtime only
   plays clips.
2. **Offline retarget in Blender.** For a clip from another skeleton (Mixamo
   FBX, CMU, KayKit), use Blender's retarget add-on or manual constraints, bake
   to our rig, export. Check foot sliding, hip height and rest pose.
3. **Runtime retarget (fallback).** `SkeletonUtils.retargetClip(target, source,
   clip, options)` in `three/addons/utils/SkeletonUtils.js`; `target` needs a
   `.skeleton`, `source` a skeleton or skinned object. Options in r180:
   `names` (target -> source bone map) or `getBoneName`, `hip` (source hip bone
   name), `hipInfluence`, `scale`, `trim`, `localOffsets`, `hipPosition`,
   `preserveBoneMatrix`, `preserveBonePositions`, `useTargetMatrix`. It works
   on bone names and assumes a hip root; rest-pose and axis mismatches must be
   fixed by hand with `localOffsets` (the official examples use big 45/180
   degree offsets for Mixamo -> Ready Player Me). Only WebGPU examples exist in
   r180, but the function is renderer-agnostic. Known reports: one-frame offset
   in the output clip; do not build the pipeline on it unless a clip must stay
   dynamic.

Mixamo (if used for a missing clip): the download dialog gives FBX or Collada,
not glTF, so every Mixamo clip needs an FBX -> glTF conversion in Blender.
Mixamo terms: free with an Adobe ID; "royalty free for personal, commercial,
and non-profit projects"; the Adobe licensing FAQ adds "really the only thing
you can't do is distribute the raw character and animation files"; no use to
train AI/ML. Credit is not required.

### 3.4 What STRADA's renderer needs to draw a skinned mesh

Facts from `STRADA_WEB_RENDERING.md` and the clone (`src/renderer.js`,
`src/light.js`):

| STRADA fact | What the character pipeline must do |
| --- | --- |
| `scene.matrixWorldAutoUpdate = false`; world matrices are updated once per frame by the renderer (`renderer.js` line 89) | Bone `matrixWorld` values will not update by themselves. Move the character root through the renderer's transform list, and call `root.updateMatrixWorld(true)` for the skeleton after each `mixer.update(dt)`, before the shadow, probe, mirror and main passes. Test this first: a frozen character is the likely first bug |
| `scene.overrideMaterial = MeshDepthMaterial` in `shadow()` (`renderer.js` lines 191, 496-511) for the sun shadow atlas | In r180 the skinning and morph flags come from the object (`object.isSkinnedMesh`, `geometry.morphAttributes`), so a `SkinnedMesh` renders skinned into the shadow atlas with no extra material. `customDepthMaterial` is only needed if our shader moves vertices itself. `overrideMaterial` ignores `customDepthMaterial`. This is expected to work; verify with a screenshot of the character's shadow |
| Layers: 0 world, 1 mirror/wide, 2 player car, 3 shadow/reflections, 4 transparent FX, ... | Set the character meshes on the layers of every pass where it must appear (main, mirror puddle reflection, cube probe, shadow). A reflection-only or shadow-only layer bit that is missing makes the character vanish in the puddle |
| No real-time Three.js lights. Every shader adds `ambientLight() + keyLight * NdotL * surfaceLight()` from `common` in `light.js` with the `sun`, `keyLight`, `bounce`, `mist` uniforms and the shadow atlas | A stock `MeshStandardMaterial` character will look pasted on. The character needs its own `ShaderMaterial` that includes `common` (fog, `aerial`, shadow lookup `surfaceLight` / `coverageAt`) so it gets the same key, cool fill, haze and shadow as the road |
| Shaders are GLSL ES 3.00 in JS template strings (`/*glsl*/`), display-referred colour (no tone mapping, `optics.js` grades at the end) | The character shader must output display-referred colour. Do not add PBR/tone mapping. It passes through `air` AO and the `optics` resolve, isolate, scatter and final grade automatically, because it draws into `mainTarget` |
| Car paint uses a per-vertex `finish` attribute (material id + occlusion) and `finishColor()` in `motor.js`; cube probe `cubeTarget`; clear-coat `pow(ndh,523)` + `pow(ndh,2450)`; rain beads from `beads.png`; `damp` / `rain` uniforms | Copy this pattern for the figure: a per-vertex `finish` id for `skin`, `cloth`, `leather`, `hair`, `eye`, `metal`. Use the gloss lobes and the cube probe only on leather coats, good shoes, watches, glasses and wet jacket shoulders: the "car paint" quality where the canon asks for it (Adrian's good shoes, Moretti's ivory suit sheen, wet rain coat). Cloth and skin stay matte with one soft highlight. No plastic on a face |
| Skin: "same key + cool ambient as the world"; no photoreal skin; blacks >= 18,18,20 | Skin shader: wrap lighting for a soft terminator (cheap stand-in for subsurface), a small warm rim from the key, no SSS textures, no pores. Cloth: sheen only, driven by `damp`. Hair: alpha-tested cards or a mesh shell, alpha test so depth works; cast shadow with alpha test |
| Ground contact: in London dusk rain the sun is hidden (key x 0.067), so the sun shadow is nearly absent; lamps are analytic pools | Add a contact AO blob under each character (a simple dark radial decal, like `crash-fx` halo) and register the character in the local lamp pools (max 8 pools in view; the 4 nearest cast shadows, per Art Bible) |
| Temporal resolve (`reconstruct.js`) reprojects world, sky and the player car | A moving character is world content; the world reprojection covers it. Check for ghosting during a fast camera pan; if it ghosts, tag the fragment alpha like the leaves (alpha tag 0.62) to shorten history |
| Shadow atlas cost is one of the main costs; "shadow atlas split over two frames" | Casting character shadows adds one more skinned draw into the atlas. Measure it (section 7) before adding crowds |

Frustum culling: a skinned mesh's bounding sphere is not updated by the
animation. Set `frustumCulled = false` on the character meshes (a handful of
characters) or recompute the bounds after the clip changes.

### 3.5 Blender export checklist (glTF)

- [ ] Armature at origin, scale 1, rotation 0; character faces +Z (or the
      agreed forward axis) and feet on Y = 0.
- [ ] One armature, meshes parented with Armature modifier; no unweighted
      vertices; <= 4 influences per vertex.
- [ ] Shape keys: ARKit names, 52 from Faceunits 01, on the body mesh.
- [ ] Materials renamed to the finish ids; 1024 px WebP textures.
- [ ] No animation in the character GLB; animations in their own GLB files.
- [ ] `gltf-transform inspect` shows: triangle count per LOD, joint count,
      morph target count, file size. Record them in the licence/asset row.

---

## 4. Walking, standing and interaction: free animation sets

| Set | Licence line (exact) | Formats / skeleton | Covers | Limits |
| --- | --- | --- | --- | --- |
| **Quaternius Universal Animation Library 1 Standard** (recommended) | Page: "License CC0"; "Free to use in personal, educational and commercial projects. (CC0 License)" | FBX + **GLB** (one GLB holds all clips), Mixamo-style bone names without prefix, root-motion and in-place versions | 45 clips in the free Standard edition: `Idle_Loop`, `Idle_LookAround_Loop`, `Idle_Talking_Loop`, `Idle_Tired_Loop`, `Idle_Paper`, `Idle_Scissors`, `Idle_Torch_Loop`, `Walk_Loop`, `Walk_Formal_Loop`, `Jog_Fwd_Loop`, `Sprint_Loop`, `Interact`, `PickUp_Table`, `PickUp_Kneeling`, `Fixing_Kneeling`, `Sitting_Enter/Exit/Idle/Talking`, `Driving_Loop`, `Push_Enter/Loop/Exit`, `Jump_Start/Loop/Land`, `Roll`, `Hit_*`, `Death01`, `Dance_Loop` | Free edition has 45 of the 120+ clips (full set is paid: Pro/Source). No phone, no arms-folded (those are UAL2). Mixamo-style names, not identical skeleton: retarget once offline |
| **Quaternius Universal Animation Library 2 Standard** | Same CC0 line | FBX + GLB | About 43 free clips: `Idle_TalkingPhone_Loop`, `Idle_FoldArms_Loop`, `Idle_Rail_Loop`, `Yes`, `No`, `Chest_Open`, `Consume`, parkour, farming, melee | Free edition has **no base idle/walk/run** (take those from UAL1) |
| **Mixamo animations** | FAQ: "You can use both characters and animations royalty free for personal, commercial, and non-profit projects including ... Create video games." | FBX / Collada (no glTF, no BVH); Mixamo skeleton | Huge library: `Idle`, `Walking`, `Standing Greeting`, `PickUp_Item`, `Sitting_Talking`, `Angry_Gesture`, leaning, phone, etc. Best "standing in a room and talking" coverage | Free Adobe ID; only bipedal humanoids; raw files cannot be redistributed (fine inside the game); no AI/ML training use; convert FBX to glTF in Blender |
| **KayKit Character Animations** (Kay Lousberg) | "Free for personal and commercial use, no attribution required. (CC0 Licensed)" | FBX + GLTF; KayKit rigs (`Rig_Medium`, `Rig_Large`) | 161 humanoid clips: idle, walk, run, jump, crouch, interact, pick up, wave, cheer, sit, lie down | "designed for use with KayKit characters so they might not look good on other characters"; needs retargeting |
| **Kenney Animated Characters** | "CC0 License" | FBX, GLB (Protagonists v1.2) | idle, walk, run, jump, crouch, interact, kick | Too thin; no sitting or talking; own rig |
| **CMU Motion Capture Database** | "This data is free for use in research projects. You may include this data in commercially-sold products, but you may not resell this data directly, even in converted form." | ASF/AMC; third-party BVH | 2,605 trials: walking, running, sitting, gestures, everyday actions | Needs retargeting; quality varies by subject; no speech clips; do not host the raw files |
| **100STYLE** (Ian Mason) | "This work is licensed under a Creative Commons Attribution 4.0 International License." | BVH (60 fps), 28-bone Xsens skeleton | 100 walking and running styles plus idles and transitions | CC BY 4.0 credit ("The 100STYLE Dataset - Ian Mason"); no interaction, talk or sit clips |
| **Rokoko Video** free tier | Vendor FAQ: "Yes, all generated data with text-to-motion and with video-to-motion can be used commercially." | FBX (BVH is paid) | Any motion you record or prompt | Account; 30 s video a month on the free tier; not a clip library |
| Bandai Namco Research Motion Dataset | "CC BY-NC 4.0" | BVH | — | **Not usable.** Non-commercial only |
| Ubisoft LAFAN1 | "This dataset can be used under the Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International Public License" | BVH | — | **Not usable.** Non-commercial and no derivatives |

Choice: **UAL1 Standard for the core loop** (idle, walk, jog, interact, pickup,
sit, talk gesture, drive) because it is CC0, GLB, one download, and built for
Mixamo-style rigs. Add Mixamo clips only for a specific missing motion (for
example a realistic standing conversation), and keep a mix to the minimum
because every Mixamo clip needs conversion and carries the no-redistribution
rule.

---

## 5. Cinematic cameras: the character in a STRADA-quality shot

### 5.1 Camera facts to reuse

- STRADA camera: `PerspectiveCamera(51, 1.77, 0.222, 6600)`; units are metres;
  scene updated once per frame. For a character shot, 51 degrees vertical FOV at
  2 m from the face fills the frame well; for a tighter face shot move closer or
  use a longer focal length (lower FOV), not digital zoom.
- Art Bible §7 camera language: one camera move on one line per shot (push,
  track or crane), never a free orbit; cut on motion; one establishing wide, one
  detail, one face; 2.39:1 letterbox bars only in cutscenes; skip prompt after
  3 s; end on a playable frame; depth of field is allowed in cutscenes only;
  HUD hidden while `CinematicActive`.
- DOF exists in `optics.js`: the resolve pass has a 17-tap iris in Photo mode
  and `final` mixes DOF by `shutter`/`dof`. A cutscene shot can enable that path;
  the gameplay grade is restored after the cut.

### 5.2 Shot recipe (a character stands in a STRADA-quality shot)

Example: Elias at The Half Light door, London, dusk rain.

1. **Frame.** One subject, one accent. A medium shot from 2.5-3 m, 51 degrees
   FOV, eye height 1.55 m, slight low angle (camera 1.4 m). A slow push of
   0.6 m over 4 s. The Half Light warm windows are behind his shoulder, out of
   focus. His slate grey jacket stays darker than the lamp pool.
2. **Key light.** One warm sodium pool from the wall lamp (255,196,120; fixture
   and lens visible, per Art Bible §4) from camera-left at about 45 degrees,
   slightly above eye height. This is the only warm light on him. It reads as
   a rim on the hair and cheek and a soft highlight on one side of the jacket.
3. **Fill.** The cool sky/ambient (66,72,86 for London dusk rain; bounce
   shader value 0.465,0.495,0.547) from the opposite side, low intensity. This
   is STRADA's existing key + cool fill; it is not a new light.
4. **Back.** A thin warm edge from the doorway behind (the "lit from a doorway
   behind; face half dark" rule for Adrian; for Elias "half in shade"). One
   edge, not a second key.
5. **Rain.** `Rain` mode: 17,736 streaks, rain beads on the jacket shoulders,
   wet sheen driven by `damp`. The lamp pool on the wet pavement mirrors the
   figure in the puddle (character layer must be in the mirror pass).
6. **Faces.** Eyes catch one specular highlight from the lamp; no fill on the
   shadow side below 18,18,20 for blacks. No photoreal skin. Stubble reads at
   this distance (1.5-2 m in a face shot; about 6 m in gameplay).
7. **Grade.** London dusk rain grade from the Art Bible §6 table (contrast 0.10,
   sat -0.05, tint 214,222,238), 2.39:1 bars, film grain from `optics`.
8. **Check against the Art Bible §11 list** with one screenshot per item.

### 5.3 Lighting setup that shows off the model

| Element | Setting | Source |
| --- | --- | --- |
| Key | One local lamp pool (sodium 255,196,120, or work lamp in the garage, or LED white 235,240,255 at Canary Wharf) as an analytic light in the figure shader; max 8 pools in view, 4 nearest cast shadows | Art Bible §4, §6 |
| Fill | Cool ambient from `bounce` + `mist` uniforms, no second directional light | `light.js` |
| Rim | One edge from the light behind (doorway, window, car headlamp) | Art Bible §2 |
| Shadow | Sun shadow atlas only when the city has a sun (Paris, Italy). In London: contact AO blob + lamp-pool shadow (one shadow caster allowed per hero shot) | `sun-cache.js`, Art Bible §6, §9 |
| Specular | Cube probe (`cubeTarget`, 320 px at High) for leather, shoes, watch, glasses, wet shoulder | `motor.js` probe |
| Exposure | Fixed per city preset, no auto exposure | Art Bible §6 |
| Hair | Needs one rim light to read; avoid a second alpha layer | measured in test |

---

## 6. Face animation and lip-sync options (free only, with limits)

Base for the model: **Faceunits 01** (CC0, 54 ARKit-style shape keys) and/or
**Visemes 01/02** (CC0; Microsoft-style 22 and Meta/Oculus-style 15 visemes).
The ARKit 52 names (`jawOpen`, `mouthSmileLeft`, `eyeBlinkLeft`, ...) are
Apple's `ARFaceAnchor.BlendShapeLocation` convention. No licence for the names
was found, but they are a de-facto standard used by MediaPipe, Audio2Face,
Ready Player Me and VRoid rigs. Do not claim Apple certification.

| Option | Licence (exact) | Type | Output | Honest limits |
| --- | --- | --- | --- | --- |
| **Rhubarb Lip Sync** 1.14.0 (recommended offline) | "Rhubarb Lip Sync is released under the MIT License (MIT)." / "When you run Rhubarb Lip Sync on an audio file, the resulting lip sync data belongs to you alone." | Command-line tool (Windows, macOS, Linux) | Time-stamped mouth shapes A-F (+ G, H, X) as TSV, XML or JSON | Offline only, not in the browser; one hard shape per interval, no coarticulation or weights; 2D shape set, not 52 blendshapes: we write the A-F to viseme/morph mapping; English recognizer is more accurate than the language-independent one; a transcript file helps |
| **wawa-lipsync** 0.0.2 | "MIT License / Copyright (c) 2025 Wassim SAMAD" | Browser JS (npm), Web Audio API | One viseme at a time (`sil, PP, FF, TH, DD, kk, CH, SS, nn, RR, aa, E, I, O, U`) | Real-time heuristic (FFT bands + finite-state machine), no speech recognition: P/B/M all become PP; good for stylised avatars only; tiny project (0.0.2, one maintainer); you must smooth the weights yourself; English-tuned |
| **MediaPipe Face Landmarker** (live face capture) | "Apache License Version 2.0" (code and model cards) | Browser JS/WASM, camera | 52 ARKit blendshape scores per frame | It captures the actor's face expression, not lip-sync from an audio file; needs a webcam and good light; per-frame GPU cost; proxy shapes weaker than iPhone TrueDepth (tongue, extreme jaw, eye look); training was in a lab |
| **NVIDIA Audio2Face-3D** | Model: "Use of this model is governed by the NVIDIA Open Model License"; model card: "This model is ready for commercial/non-commercial use." | Offline or server, C++/Python SDK, RTX GPU | 52 ARKit shapes, or 68 with 16 tongue shapes | Not a permissive open-source licence; needs an RTX GPU (RTX 4090/5080/5090 class or cloud); no browser build (stream weights from a server); head motion and eye look are not animated; `MouthClose` differs from ARKit |
| **Meta OVRLipSync** | "Licensed under the Oculus Audio SDK License Version 3.3" | Closed-source native library | 15 visemes as probabilities | End of life; no browser/WebGL build; not recommended |
| **Papagayo-NG** | "GNU General Public License ... version 2 of the License or (at your option) any later version" | Desktop GUI | `.pgo`, Moho `.dat`, JSON | You type the transcript and align phonemes by hand; 2D phoneme sets; no blendshape or glTF output; low development activity |
| **VRM 1.0 expressions** | Per-file VRM licence settings | If a VRM character is used | `aa/ih/ou/ee/oh`, blink, 5 emotions, gaze | Only if the cast used VRM; not the recommended route |
| **Faceit** (Blender) | "License GPL"; price $78-$289 | Blender add-on | ARKit 52 shape-key rig, glTF export | **Not free. Excluded** |

Recommended free stack later (after M3):

1. Recorded dialogue -> **Rhubarb** JSON -> morph weights in JS (offline, MIT,
   deterministic, no runtime cost).
2. Live/text-to-speech dialogue -> **wawa-lipsync** (MIT, instant, lower
   quality).
3. Player webcam expression (if ever asked) -> **MediaPipe** Apache-2.0.
4. **Audio2Face** only if we get an RTX machine and need film-grade lips.

Honest limits for the project:

- CHARACTER_BIBLE.md section 18 default is "Voice acting, or text only? Text
  only". Until that changes, lip-sync is not on the critical path. M3 needs
  blink and two or three brows/jaw shapes for a cutscene, not 52 shapes.
- No free browser tool does film-grade lip-sync. Free options give either
  pre-baked hard shapes (Rhubarb), coarse real-time guesses (wawa), or
  expression capture (MediaPipe).
- Tongue, jaw extremes and eye look are weak in every free option. Audio2Face
  has tongue shapes but needs an RTX GPU.
- 52 morph targets on a head cost GPU work in the vertex shader and memory; keep
  them only on the body/head mesh, not on clothes or hair.

---

## 7. Proposed first test (Milestone 3, first task)

**One canon character:** Elias Mercer. Age 27, British, dark hair, a day of
stubble, grey jacket over a dark shirt, worn boots, scar on the left hand.

**One free outfit (all CC0 packs from MPFB2):**

| Part | MPFB2 pack | Change to reach canon |
| --- | --- | --- |
| Body | MPFB2 base mesh (age 27, male, average build, height 1.80 m) | Face sliders for dark brows, defined jaw; scar on the left hand as a small dark mark in the skin material (texture or vertex colour) |
| Skin | Skins 02 natural male skins (CC0) | Adjust tone to British pale; no photoreal pores |
| Hair | Hair 01, short dark hair (CC0) | Dark brown-black |
| Stubble | Bodyparts 05 beards and moustaches (CC0) | Short stubble, one day |
| Jacket | Suits 01 male suit jacket (CC0) | Recolour to slate grey 88,96,108, slightly worn; open over the shirt |
| Shirt | Shirts 01 top (CC0) | Dark shirt (near-black, not below 18,18,20) |
| Trousers | Pants 01 (CC0) | Dark charcoal |
| Boots | Shoes 01 boots (CC0) | Worn brown-grey leather |

If a CC-BY pack is needed (for example a better jacket or boots), add the
credit row first.

**Rig and face:** MPFB Mixamo rig (<= 4 influences), Faceunits 01 (CC0)
ARKit shape keys on the body mesh; at minimum `eyeBlinkLeft`, `eyeBlinkRight`,
`jawOpen`, `browDownLeft`, `browDownRight`.

**Three animations (Quaternius UAL1 Standard, CC0, GLB):**

1. `Idle_Loop` (standing, 4 s loop)
2. `Walk_Loop` (walk in place; root motion handled by the test controller)
3. `Interact` (one-shot, loop off)

Optional fourth for the shot: `Idle_Talking_Loop`.

**Test map:** a throwaway copy of the STRADA clone (the same pattern as the
asset rebuild proof; not the live game, not the Unreal project):

- One flat wet 40 m x 40 m ground with `roadFrag` (wet, rain 0.6) and one 80 m
  road chunk from the existing route for scale.
- One doorway wall block with a warm window and one sodium wall lamp (fixture
  and lens visible) at the Half Light palette: oxblood 94,26,32 and cream,
  lamp 255,190,120.
- London dusk rain light preset: sky-only key (rain cover 0.974), bounce
  66,72,86, mist 118,126,144; rain streaks on.
- A follow camera for the walk; a fixed cinematic camera for the shot.

**One cinematic shot (4 s, 96 frames at 24 fps):**

- "Elias at The Half Light door": 2.39:1 bars, 51 degree FOV, medium shot
  starting 3.0 m from the face, slow push to 2.2 m; warm lamp key camera-left,
  cool sky fill, doorway edge behind; `Idle_Loop` + one blink at 2 s via
  `jawOpen`/blink morphs; DOF on the face; HUD off.
- Check one still against Art Bible §11 items 1, 5 and 8 and §2 light rules for
  Elias.

**Performance check at 60 fps:**

- Target: the 32 GB laptop (AMD Radeon Pro 5300M class), 1920x1080, High
  preset, 60 fps frame limit off, adaptive resolution logged.
- Measure with the clone's own budget/profile tools and
  `EXT_disjoint_timer_query_webgl2` where available; log `renderer.info` draw
  calls and triangles.
- Runs to log (each 20 s, same camera path):
  1. baseline: map, no character;
  2. + Elias LOD0, `Idle_Loop`, castShadow on, in the cinematic shot;
  3. + Elias LOD0 walking with the follow camera;
  4. + 3 characters (Elias, Chloe, Daniel) in the gameplay camera;
  5. Elias LOD1 and LOD2 at 15 m and 40 m.
- Pass: average >= 60 fps (frame time <= 16.6 ms) on run 2 and run 3; adaptive
  render scale stays at or above 0.88; no ghosting in the temporal resolve; no
  culling pop; shadow and puddle reflection show the character.
- Report the table of numbers (fps average, 1% slow frames, render scale, draw
  calls, character tris/bones/morphs, GLB size). A "looks fine" without numbers
  is a fail.

**Exit criteria for the test:**

1. MPFB2 2.0.18 installs and builds Elias in Blender 5.3.1 (headless run exits
   0), or the failure is written down with the fallback (Blender 4.2 LTS for
   authoring, or hair editor off).
2. Elias GLB loads in the STRADA clone scene with no console error; three
   clips play and cross-fade; one blink works.
3. Character casts shadow into the sun atlas (Paris preset) and shows a contact
   AO in London rain; character appears in the puddle mirror; no plastic look.
4. The 4 s shot still passes the Art Bible checks.
5. The 60 fps numbers are recorded; a decision is made on the LOD0 triangle
   budget and the bone count before building the other 10 characters.

**Not in this test:** lip-sync from audio, face capture, crowd NPCs, the other
10 characters, the London map, any game code merge.

---

## 8. Licence and credit table (everything proposed)

Rules: free only, in writing (Art Bible §10: MIT, Apache-2.0, CC0, CC BY 4.0
with credit, SIL OFL). Every row goes into
`docs/knowledge/assets/licences.md` before use (date, asset, source URL,
licence, files/ids, checker, note). No row, no asset.

| Item | What we use | Licence (exact line) | Credit needed in game? | Files / ids | Checker |
| --- | --- | --- | --- | --- | --- |
| MPFB2 2.0.18 (add-on) | Build tool only; code is not shipped | "The addon is GPL and the asset packs are CC0 or CC-BY, so what you make is yours, commercial work included." Code: GPLv3 or later | No (tool not shipped) | `add-on-mpfb-v2.0.18.zip` | Date + version in asset row |
| MakeHuman core assets (inside MPFB2) | Base mesh, rigs, targets | "All core assets are shared under Creative Commons, CC0." | No | Built into MPFB2 | Pack index page |
| MakeHuman system assets pack | Eyes, teeth, proxies, skins | "System assets and materials for system assets, shared under CC0" (pack index) | No | `makehuman_system_assets.zip` | Pack index page |
| Skins 02 | Natural male skins | "Material assets, shared under CC0" / pack page "CC0" | No | `skins02.zip` | Pack index page |
| Hair 01 | Low-poly hair | "Mesh assets shared under CC0" | No | `hair01.zip` | Pack index page |
| Bodyparts 05 | Stubble and beards | "Mesh assets shared under CC0" | No | `bodyparts05.zip` | Pack index page |
| Suits 01 | Jacket and trousers (formal suits by Margaret Toigo) | Pack page: "suits01_cc0.zip"; per asset "CC0" | No | `suits01.zip` | Pack page asset table |
| Shirts 01 | Top under the jacket | "Mesh assets shared under CC0" | No | `shirts01.zip` | Pack index page |
| Pants 01 | Trousers | "Mesh assets shared under CC0" | No | `pants01.zip` | Pack index page |
| Shoes 01 | Boots | "Mesh assets shared under CC0" | No | `shoes01.zip` | Pack index page |
| Faceunits 01 | 52 ARKit-style face shape keys | Functional asset packs: "The assets are shared under CC0" | No | `faceunits01.zip` (0.2 MB) | Pack index + pack page |
| Visemes 01 / Visemes 02 (later) | MS-style and Meta/Oculus-style visemes | Functional asset packs: "The assets are shared under CC0" | No | `visemes01.zip`, `visemes02.zip` | Pack index |
| CC-BY MakeHuman packs (only if needed: Shirts 02, Shoes 03, Hair 02/03, Pants 02, Suits 03/04) | Better clothes or hair | Pack index heading "Mesh assets shared under CC-BY"; "you can do whatever you want with the asset as long as you give credit to the author" | **Yes**: author name + pack | Per pack | Pack page asset table |
| Quaternius UAL1 Standard | Animations: Idle_Loop, Walk_Loop, Interact | "Free to use in personal, educational and commercial projects. (CC0 License)" | No | `UAL1_Standard.glb` | `License.txt` inside zip + page |
| Quaternius UAL2 Standard (later) | Phone, fold arms, yes/no | Same CC0 line | No | `UAL2_Standard.glb` | `License.txt` inside zip |
| Mixamo (only if a clip is missing) | Specific FBX clips | "You can use both characters and animations royalty free for personal, commercial, and non-profit projects" (Adobe FAQ); raw files not redistributed; no AI/ML training use | No | Clip ids in asset row | Adobe FAQ + Additional Terms |
| Rhubarb Lip Sync (later) | Offline lip-sync to JSON | "Rhubarb Lip Sync is released under the MIT License (MIT)." | No (tool not shipped) | Version 1.14.0 | LICENSE.md |
| wawa-lipsync (later) | Real-time viseme weights in JS | "MIT License / Copyright (c) 2025 Wassim SAMAD" | MIT notice (keep copyright) | npm package 0.0.2 | LICENSE |
| MediaPipe Face Landmarker (later, optional) | Webcam to 52 blendshapes | "Apache License Version 2.0" | Apache notice | `@mediapipe/tasks-vision` + model | LICENSE + model card |
| NVIDIA Audio2Face-3D (later, optional) | Offline high-quality speech to ARKit shapes | "Use of this model is governed by the NVIDIA Open Model License"; "ready for commercial/non-commercial use" | Follow NVIDIA Open Model License terms | Audio2Face-3D-v3.0 | Model card + license |
| ARKit 52 names | Shape-key names only | No licence found for the names; de-facto standard, Apple trademark | Do not claim Apple certification; do not copy Apple text | — | Note in licences file |
| Three.js 0.180.0 | Runtime (already used) | MIT | Keep MIT notice (existing) | — | Existing |
| STRADA (MIT, 49c6e86) | Renderer, shaders, road test chunk | MIT ("Leonxlnx and Strada contributors") | Keep MIT notice (existing) | — | Existing |
| Blender 5.3.1 | Authoring tool | GPL (tool not shipped) | No | — | — |

Rejected for licence or service reasons: Ready Player Me (service closed 31
January 2026; creator avatars non-commercial), Bandai Namco Research Motion
Dataset (CC BY-NC 4.0), Ubisoft LAFAN1 (CC BY-NC-ND 4.0), Faceit (paid),
Meta OVRLipSync (end of life, no browser), Kenney and VRoid characters (style
does not fit the canon look, for heroes).

Suggested credit block additions (only for what we ship): Quaternius — optional
under CC0; MakeHuman Community — optional under CC0; "Lip sync: Rhubarb Lip
Sync (MIT), Daniel Wolf" if used; "Face capture: MediaPipe (Apache-2.0)" if
used; CC-BY pack authors by name if a CC-BY pack is used.

---

## 9. Open items for Aryan

1. **MPFB2 on Blender 5.3.1.** The add-on lists Blender 4.2+ and its notes
   name 5.2, not 5.3. Approve a quick headless install in a scratch Blender
   profile to test character creation (about 10 minutes), or approve a Blender
   4.2 LTS install for authoring only.
2. **Download the CC0 packs.** MakeHuman system assets, Skins 02, Hair 01,
   Bodyparts 05, Suits 01, Shirts 01, Pants 01, Shoes 01, Faceunits 01
   (about 100 MB in total; free downloads). The research did not download
   them.
3. **Character Bible §17/§19 wording.** The R15/studs/Roblox lighting lines
   need a web-era restatement through the HEADMASTER. The canon look, ages,
   anchors and rules stay as they are.
4. **Test map.** Confirm the first character test runs in a scratch copy of
   the STRADA clone (with the wet ground and lamp wall block from section 7),
   not in the live game tree, and that no game code changes until the test
   passes.
5. **Scope of M3 characters.** Confirm whether all 11 canon people get a web
   model in M3 or only Elias first (this doc proposes Elias first, then the
   other 10 after the triangle budget is fixed).
6. **Voice and lip-sync.** The Bible default is text only. Lip-sync stays
   optional until voice is decided.

---

## 10. Sources (checked 2026-12-21)

Characters and rigs:

- MakeHuman licence: https://static.makehumancommunity.org/about/license.html
- MakeHuman asset packs index: https://static.makehumancommunity.org/assets/assetpacks/index.html
- Faceunits 01: https://static.makehumancommunity.org/assets/assetpacks/faceunits01.html
- Suits 01: https://static.makehumancommunity.org/assets/assetpacks/suits01.html
- MPFB docs, rigging: https://static.makehumancommunity.org/mpfb/docs/characters/rig.html
- MPFB extension page and versions: https://extensions.blender.org/add-ons/mpfb/ , https://extensions.blender.org/add-ons/mpfb/versions
- MPFB 2.0.18 release notes: https://static.makehumancommunity.org/mpfb/releases/release_2018.html
- MPFB repository and manifest: https://github.com/makehumancommunity/mpfb2
- Adobe Mixamo FAQ: https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html
- Adobe Mixamo Additional Terms: https://wwwimages2.adobe.com/content/dam/cc/en/legal/servicetou/Mixamo-Addl-Terms-en_US-20210623.pdf
- Adobe staff licensing FAQ: https://community.adobe.com/t5/mixamo-discussions/mixamo-faq-licensing-royalties-ownership-eula-and-tos/td-p/13234775
- Quaternius licence page: https://quaternius.com/license.html ; Universal Base Characters: https://quaternius.com/packs/universalbasecharacters.html ; Ultimate Modular Men: https://quaternius.com/packs/ultimatemodularcharacters.html
- Ready Player Me licensing: https://docs.readyplayer.me/ready-player-me/support/terms-of-use ; FAQ: https://docs.readyplayer.me/ready-player-me/faq
- Blender Studio Human Base Meshes: https://www.blender.org/download/demo-files/ ; https://developer.blender.org/docs/features/asset_system/asset_bundles/human_base_meshes
- VRoid Studio guidelines: https://vroid.com/en/studio/guidelines ; VRM 1.0 licence: https://vrm.dev/en/licenses/1.0
- Kenney support: https://kenney.nl/support ; https://kenney.nl/assets/animated-characters-protagonists
- Sketchfab/Fab downloading help: https://support.fab.com/s/article/Downloading-3D-models?language=en_US

Animation:

- Quaternius UAL1: https://quaternius.com/packs/universalanimationlibrary.html ; Standard clip list: https://quaternius.com/assets/images/fullres/universalanimationlibrary/standard.jpg ; Godot store listing: https://store.godotengine.org/asset/quaternius/universal-animation-library/
- Quaternius UAL2: https://quaternius.com/packs/universalanimationlibrary2.html
- KayKit Character Animations: https://kaylousberg.itch.io/kaykit-character-animations ; https://kaylousberg.com/game-assets/character-animations
- CMU mocap: http://mocap.cs.cmu.edu/ ; http://mocap.cs.cmu.edu/faqs.php
- 100STYLE: https://ianxmason.com/100style/ ; https://zenodo.org/records/8127870
- Rokoko pricing and FAQ: https://www.rokoko.com/pricing ; https://create.rokoko.com/faq ; https://www.rokoko.com/services-terms-of-use
- Bandai Namco Research Motion Dataset: https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset
- Ubisoft LAFAN1: https://github.com/ubisoft/ubisoft-laforge-animation-dataset

Face and lip-sync:

- Rhubarb Lip Sync: https://github.com/DanielSWolf/rhubarb-lip-sync ; https://github.com/DanielSWolf/rhubarb-lip-sync/blob/master/LICENSE.md
- wawa-lipsync: https://www.npmjs.com/package/wawa-lipsync ; https://github.com/wass08/wawa-lipsync/blob/main/LICENSE
- MediaPipe Face Landmarker: https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js
- Audio2Face-3D: https://github.com/NVIDIA/Audio2Face-3D ; https://huggingface.co/nvidia/Audio2Face-3D-v3.0
- OVRLipSync: https://developers.meta.com/horizon/documentation/native/audio-ovrlipsync-native
- Papagayo-NG: https://morevnaproject.org/papagayo-ng ; https://github.com/morevnaproject-org/papagayo-ng
- ARKit blend shape locations: https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapelocation
- Faceit (paid, excluded): https://faceit-doc.readthedocs.io/ ; https://blendermarket.com/products/faceit

Three.js and glTF (r180):

- GLTFLoader: https://threejs.org/docs/pages/GLTFLoader.html
- Animation system manual: https://threejs.org/manual/pages/animation-system.html
- SkinnedMesh: https://github.com/mrdoob/three.js/blob/dev/docs/pages/SkinnedMesh.html.md
- SkeletonUtils (retargetClip): https://github.com/mrdoob/three.js/blob/dev/docs/pages/module-SkeletonUtils.html.md
- Object3D customDepthMaterial: https://threejs.org/docs/pages/Object3D.html
- Skinning examples: https://threejs.org/examples/webgl_animation_skinning_blending.html , https://threejs.org/examples/webgl_animation_skinning_morph.html
- glTF Transform: https://gltf-transform.dev/
- glTF 2.0 specification (skins, morph targets): https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html

## 11. Test results, 2026-12-21 (M3 character test, Elias at the Half Light door)

This section records what the scratch test did. It changes no earlier section.

**Ruling 5 note.** The R15 rig, the 20 studs face-read rule and the Roblox lighting
lines in CHARACTER_BIBLE.md sections 17 and 19 are out of date for the web game.
This test uses metres, the web performance budgets and the Art Bible lighting
rules (one warm key, one cool fill, edge light). Do not copy a Roblox-era number
from the Bible into the web build.

**Where it ran.** Scratch copy `scratch/c_tmp/strada_char_test`
(a clone of STRADA plus new files only), Blender 5.3.1, MPFB2 2.0.18, Chrome 159
(ANGLE, Direct3D 11, AMD Radeon Pro 5300M), 1920x1080 window. Nothing in
`game` was changed. No Unreal file was touched.

### 11.1 Step 1: headless MPFB2 build (worked)

- MPFB2 2.0.18 installs and runs headless on Blender 5.3.1. Blender 4.2 is not needed.
- Pack data must sit in `blender_res/extensions/.user/user_default/mpfb/data/`
  (`LocationService.get_user_data()`). A copy in `blender_res/mpfb/data` is ignored.
- Build time: about 30-45 s per mode (`meta` then `export`), exit 0 both times.
- All packs and the add-on are free and need no account. Downloads: 9 CC0 MakeHuman
  packs plus the add-on zip, about 760 MB unpacked (more than the 100 MB named in
  ruling 2: the system asset pack alone is 280 MB).
- Fix found on the way: MPFB fits clothes, hair and beard to the *basis* mesh, not
  the shape-key mix. The script now bakes the macro targets (age, proportions, race
  and the rest) into the mesh before it adds the rig and the assets. Without that
  step the hair sits on the forehead and the beard rings the face.
- Fix found on the way: the body skin poked through the suit. The export now keeps
  only the body faces of the head, the neck and the hands (7,786 of 19,158 vertices
  before helper removal; 52 morph targets kept). The suit can no longer show skin.
- Fix found on the way: the CC0 skin has plain skin colour where the eye spheres
  map. `prep_textures.py` now paints sclera, blue-grey iris, pupil and highlight
  into that small UV rectangle, next to the left-hand scar.

Elias, as built (all CC0 MakeHuman parts):

| Part | Asset | Note |
| --- | --- | --- |
| Body | MPFB2 macro: male, age 0.52, muscle 0.56, weight 0.44, proportions 0.66, height 0.56, caucasian | 1.80 m tall |
| Skin | `young_caucasian_male` | plus painted scar (left hand) and eyes |
| Outfit | `male_elegantsuit01` | jacket, shirt, tie; tinted slate grey in the shader |
| Boots | `culturalibre_male_boots` | |
| Hair | `short04` | |
| Beard | `wdg_scruffy_beard` | the nearest CC0 asset; it reads heavier than one-day stubble |
| Brows | `eyebrow001` | |
| Rig | MPFB `mixamo` | 52 bones, `mixamorig:*` |
| Face keys | Faceunits 01, 52 ARKit-named shape keys | blink and jaw tested |

Output: `elias.glb`, 3,269,464 bytes (3.27 MB), 7 WebP textures at 1024 px or less,
65,194 triangles after export. Files: `tools/strada/mpfb_char_test/build_elias.py`,
`prep_textures.py`.

### 11.2 Step 2: GLB in scratch STRADA (worked)

- `GLTFLoader` loads `elias.glb` and `ual1.glb`. Playwright opens `/?test=1` headless
  with the GPU flags used by the other STRADA tools.
- `src/figure.js` replaces each glTF material with one custom `ShaderMaterial` that
  uses the STRADA `common` chunks, skinning and morph-target chunks. It has five
  recipes (skin, cloth, leather, hair, beard): tint, saturation, gloss, sheen and
  ambient gain. One warm lamp point light (uniform pool) lights the figure.
- Shadows: every Elias mesh sets `castShadow` and `receiveShadow`. STRADA's
  `MeshDepthMaterial` pass draws the skinned body, so the suit casts a sun shadow
  (screenshot `04_afternoon_sun_shadow.jpg`).
- Mirror pass: the figure and the stage stay on layer 0, which the mirror camera
  already sees. The dump of the mirror texture (`10_mirror_buffer.jpg`) shows the
  stage wall, the door frame and Elias' boots and legs in the mirrored door
  opening. The wet-road puddle shot (`05_puddle_mirror_low.jpg`) shows the wet
  road surface but no clear figure reflection at that camera height.
- Shader fixes: `common` already defines `sat`, so the uniform is named `chroma`;
  `damp` must be declared in the fragment shader of every custom material.
- GLSL note: the glTF exporter writes `mixamorig:Hips`; `GLTFLoader` strips the colon
  in `PropertyBinding`. The bone map is matched on names without punctuation.

### 11.3 Step 3: animations (worked, with limits)

- `ual1.glb` (Quaternius UAL1 Standard, CC0) holds 43 clips, 65 joints, Unreal-style
  bone names. Five clips are retargeted at load: `Idle_Loop` (2.5 s), `Walk_Loop`
  (1.33 s), `Interact` (2.0 s), `Idle_Talking_Loop`, `PickUp_Table`.
- Retarget method: the clips are sampled at 30 fps. For each of 52 mapped bones the
  target takes the source *world* orientation, converted to a target local rotation
  top-down. The pelvis position takes the scaled hip delta. This is not
  `SkeletonUtils.retargetClip`: a delta-from-rest retarget doubled the arm drop,
  because the MPFB Mixamo rest pose is an A-pose and the UAL1 rest pose is a T-pose.
- `AnimationMixer` runs on the first `SkinnedMesh` (the tracks bind through
  `.bones[name]`). `root.updateMatrixWorld(true)` runs after every update because
  STRADA sets `scene.matrixWorldAutoUpdate=false`.
- The clips play, the walk has a forward lean and arm swing, and Interact reaches
  forward. Limits: the clips are in place (no root motion), the hands close into
  loose fists in idle, and the retarget cost at load was not timed on its own.

### 11.4 Step 4: 4 s Half Light shot (worked)

- Stage (`src/half-light.js`): 16 m wall, plinth, pavement, door, lit warm window,
  dark window, sign "THE HALF LIGHT", lamp on a bracket, all in STRADA's lit and
  emissive shaders. It stands beside the road at `roadPoint(d=30, l=3.4)`.
- STRADA has no London preset yet. The shot uses the sunset palette (sky 2) with
  Rain (weather 2) as the dusk-rain stand-in.
- Camera: 51 deg FOV push-in, 4 s ease, 1.93 m to 1.51 m from the face, looking at
  the face area with the figure on the left third.
- Light: lamp point light at (-0.95, 2.55, 0.96) local, power 1.6, radius 1.55 as
  the warm key. The cool fill comes from the STRADA sky and ambient terms. The
  low sunset sun gives the warm edge on the shoulders.
- Depth of field: the lens hook is overridden for the stills: focus on the face,
  iris radius 0.0105, and `g.refine(s, i)` runs 15 accumulation samples.
- Bars: a DOM overlay for the 2.39:1 letterbox (top and bottom black bars) shows
  only during the shot.
- Working files: `tools/strada/mpfb_char_test/figure.js`, `half-light.js`,
  `char-test.mjs`.

### 11.5 Step 5: frame time and fps at 1080p, High preset (numbers)

Test setup: 1920x1080 canvas, quality 3 (High), `dynamic=false`, no motion blur,
fixed `scale=1`, mirror texture 1367x769, shadow map 2304, probe 320. Chrome was
started with `--disable-frame-rate-limit --disable-gpu-vsync`, so the frame rate is
uncapped, not a 60 Hz vsync result. Each run is 8 s after 20 warm-up frames; the
first 10 frames are dropped. GPU ms is the `EXT_disjoint_timer_query_webgl2` average.

| Case | Frames | Avg fps | Avg frame ms | p99 ms | Frames over 16.6 ms | GPU ms | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Baseline, no character, gameplay view | 993 | 124.3 | 8.04 | 10.9 | 1 | 7.81 | 136 | 503,973 |
| Elias idle, cinematic shot camera | 904 | 113.1 | 8.84 | 26.3 | 26 | 8.34 | 138 | 591,832 |
| Elias idle, gameplay view | 814 | 102.0 | 9.81 | 15.3 | 2 | 7.97 | 154 | 634,361 |
| Elias walk, gameplay view | 765 | 95.8 | 10.44 | 20.7 | 9 | 8.40 | 154 | 634,361 |

- Elias adds 65,194 triangles and 52 morph targets, plus 2 to 18 draw calls.
- Frame cost of one character on this GPU: about +0.8 ms in the shot camera and
  about +1.8 to +2.4 ms in the gameplay view. The GPU timer stays near 8 ms, so the
  extra time is mostly CPU and driver (skinning upload, morph targets, extra draws).
- The 26 slow frames in the shot run are in the first moments (shadow, mirror and
  probe refresh after the camera change).
- This is one GPU (AMD Radeon Pro 5300M). The low-end laptop floor is not tested.
- 65k triangles is above the first-party budget line in the Art Bible. LODs or a
  decimated crowd mesh are needed before many figures stand in one frame. One
  hero cutscene figure is fine.

### 11.6 Step 6: screenshots (viewed) and files

Screenshots are in `docs/pipeline/char_test_shots/` (960 px previews of the 1080p
originals; `report.json` holds the full numbers):

| File | Shows |
| --- | --- |
| `01_shot_t0.jpg` | Shot start: 2.39:1 bars, warm lamp, grey suit, soft background |
| `02_shot_t2_blink.jpg` | Shot at 2 s: eyes closed with `eyeBlinkLeft/Right` |
| `03_shot_t4_end.jpg` | Shot end: closer frame, lamp rim on the shoulder |
| `04_afternoon_sun_shadow.jpg` | Afternoon sun: suit shadow on the wall, full figure, no poke-through |
| `05_puddle_mirror_low.jpg` | Wet road, rain, full stage with sign and lamp |
| `06_walk.jpg` | `Walk_Loop` mid-stride |
| `07_interact.jpg` | `Interact` reach pose |
| `08_portrait.jpg`, `08_face_crop.jpg` | Close-up: hair, brows, beard, painted eyes |
| `09_idle_full.jpg` | `Idle_Loop`, whole figure |
| `10_mirror_buffer.jpg` | Raw mirror-pass buffer: stage and Elias legs in the mirrored door |

### 11.7 What failed or is still weak

- No London preset in STRADA yet; the stage is a road-shoulder stand-in.
- The beard is fuller than the canon stubble; no CC0 one-day stubble asset exists.
- The face is readable at shot distance, not at extreme close-up: painted eyes,
  no eye material, coarse hair and beard cards.
- The body skin under the clothes is deleted, which is fine for a clothed figure
  and wrong the day Elias needs a different outfit that shows more skin.
- Hands are loose fists in Idle_Loop; no hand fix was made.
- The mirror proof is the raw mirror buffer, not a clear figure reflection on a
  puddle.
- Runtime retarget in the browser costs load time; not measured. Offline baking
  in Blender is the next step if load time matters.
- FPS was measured on one mid-range laptop GPU with vsync off, not on the phone
  floor or a 60 Hz cap.
- `npm test` of the scratch copy was not run: no STRADA source file was edited,
  only new files were added.

### 11.8 Next steps

1. Bella and Nate with the same script: new macro set, new parts, same export.
2. Offline retarget to bake clips and drop the UAL1 GLB from runtime.
3. LOD pass: decimate crowd copy to 15-20k triangles, keep 65k for cutscenes.
4. Wire `figure.js` and the Half Light stage into the game copy after Chat 10
   finishes the campaign spine, behind the STRADA `?test=1` hooks or a real scene.
