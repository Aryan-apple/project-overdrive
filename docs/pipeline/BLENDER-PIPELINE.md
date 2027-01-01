# Blender asset pipeline

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Status: **proposal for approval**. Version 1.0, 2026-12-14. Owner: HEADMASTER.

This document adds the Blender source stage to `asset-import-workflow.md`
(private studio record, not in this public copy). That file stays the rule for
external assets, licences and upload. This file adds the source tree, naming,
export presets, vehicle and environment workflows, and GitHub versioning.

Read with `ART_DIRECTION.md` (sections 4, 8 and 10; private studio record, not in
this public copy), [TECHNICAL_ARCHITECTURE.md](../../TECHNICAL_ARCHITECTURE.md)
(sections 3 and 14), [GAME_DESIGN_DOCUMENT.md](../../GAME_DESIGN_DOCUMENT.md)
(content rules), [SECURITY.md](../../SECURITY.md) (approval gates) and `AGENTS.md`
(role ownership; private studio record, not in this public copy).

Production modelling starts only after the owner approves this pipeline. The one
test asset in section 13 is the only Blender asset made so far.

## 1. Scope and gates

In scope:
- Original meshes, materials, textures and animation made in Blender.
- Vehicle bodies, environment kits, props and cinematic assets.

Out of scope:
- External asset sourcing, which keeps its own workflow.
- Vehicle physics code and the live car.
- UI, audio, story and gameplay code.

Gates:

| Gate | Who approves | What it allows |
| --- | --- | --- |
| A. Pipeline | Owner | Any production modelling |
| B. Look | Art Direction + Environment | The asset looks correct |
| C. Import | UI/UX + QA | The asset is correct in Studio |
| D. Vehicle | Vehicles + Gameplay | A body may touch a car |

No production asset enters the place without gates B and C. No vehicle body enters
a car without gate D. The test asset in section 13 is built and its source checks
pass; its Studio check (gate C) is not done yet. Record:
`docs/tasks/BLENDER-TEST-ASSET-REPORT.md` (private studio record, not in this
public copy).

## 2. Roles

| Role | Owns in this pipeline | Must approve |
| --- | --- | --- |
| HEADMASTER | Pipeline, naming, budgets, registry, merge, version tags | A, changes to this document |
| Art Direction + Environment | Environment kits, material palette, visual consistency | B for environment and props |
| Vehicles + Gameplay | Vehicle requirements, contract, handling test | D for a vehicle body |
| UI/UX + QA | Import validation, test record, device and frame checks | C for every asset |
| Cinematics + Audio/Animation | Cinematic props, rigs, animation export | B for cinematic assets |
| RESEARCH | Current Blender, glTF/FBX and Roblox facts | No gate; reports facts |
| OPTIMISATION | Triangle, texture, part and frame budgets | No gate; can block a budget fail |

Handoff rule: the requesting role writes its requirements in the asset manifest
before modelling starts. A spoken or chat-only requirement does not count.

## 3. Folder structure

**The tree is not written here.** One tree, in `docs/blender/IMPORT_GUIDE.md`,
section 1, and it is the class tree:
`assets/blender/{source, exports/roblox, textures, references, library}/<class>/`.
`ADR-007-one-asset-tree-one-register.md` records the decision. These are private
studio records, not in this public copy.

Rules:
- `assets/blender/source/<class>/` is the source of truth. An export is generated and
  never edited.
- One `.blend` file per asset version. Do not keep several assets in one file unless
  they share a material library.
- The shared material library goes in `assets/blender/library/materials/`. It holds the
  palette and the named materials. Link it; do not copy values by hand.
- `assets/blender/references/<class>/` holds the look check and the Studio capture for
  each approved version.
- `assets/manifests/` holds one JSON per asset version. It is a record, not a tree.
- No `.rbxl`, `.rbxm` or `.rbxmx` in `assets/`. They are build output and are ignored.
- No file lives outside this tree. A downloaded source goes to a temporary folder,
  is checked, and only its approved derivative enters `assets/`.

## 4. Naming

| Thing | Pattern | Example |
| --- | --- | --- |
| Asset ID | `DOMAIN_NAME` | `PROP_BOLLARD_DOCKLANDS` |
| Source file | `domain_name_v###.blend` | `prop_bollard_docklands_v001.blend` |
| Export file | `domain_name_v###.glb` | `prop_bollard_docklands_v001.glb` |
| Texture file | `t_domain_name_map_size.png` | `t_prop_bollard_metal_basecolor_1k.png` |
| Material | `M_Domain_Name` | `M_Prop_Metal_Graphite` |
| Mesh object | `Domain_Name_Part` | `Prop_Bollard_Docklands_Body` |
| Roblox instance | `Domain_Name` | `Prop_Bollard_Docklands` |
| Animation | `Anim_Character_Action` | `Anim_Cast_Elena_Walk` |

Domains: `PROP`, `ENV`, `VEH`, `CHAR`, `ANIM`, `CINE`, `MAT`.

Rules:
- Files use lowercase snake case. Instance and material names use the case shown.
- `v###` starts at `v001` and never repeats. An approved version is immutable. A fix
  is the next version.
- The Roblox instance name has no version. The asset ID and version live in the
  manifest and the registry.
- A texture name carries the asset, the map and the size. Maps are `basecolor`,
  `normal`, `roughness`, `metalness`, `orm`, `emissive` and `ao`.
- No real brand, badge or trade dress. Use a fictional marque. This is a content
  rule from the game design document.
- Do not use the car contract names for a new object: `Car`, `Chassis`, `HubFL`,
  `HubFR`, `HubRL`, `HubRR`, `ForceFL`, `ForceFR`, `ForceRL`, `ForceRR`, `Engine`,
  `Drag`, `WheelFL`, `WheelFR`, `WheelRL`, `WheelRR`, `VehicleSeat`.

## 5. Scale, orientation and pivot

The project conversion is **1 stud = 0.28 m**, so **1 m = 3.571 studs**. The source
is built in metres at unit scale 1.0. This is the same rule as the import workflow.

| Item | Rule |
| --- | --- |
| Units | Metric, unit scale 1.0 |
| Blender axes | Z up, -Y front |
| Roblox axes | Y up, -Z front |
| Pivot | World origin at the bottom centre of the asset |
| Ground | Lowest vertex at Z = 0 |
| Transforms | Rotation and scale applied; location free |
| Negative scale | Not allowed |
| Snapping | Environment on a 4-stud grid; props on their kit grid |

Steps before export:
1. Put the asset on the world origin.
2. Centre it on X and Y by its footprint, not by its bounding sphere.
3. Apply rotation and scale on every mesh.
4. Set every mesh origin to the world origin. The exporter then writes one pivot for
   the asset.
5. Record the height in metres and one asymmetric feature, for example "the white
   reflector is on -Y". Record a second feature for a mirror check.

The importer will change scale and may change yaw. This is expected. Measure the
result; do not trust the source numbers. The scale fix is `Model:ScaleTo` with the
measured factor, never a non-uniform resize of a `MeshPart`.

The measured GLB mapping for this pipeline is recorded in the test report:
`docs/tasks/BLENDER-TEST-ASSET-REPORT.md` (private studio record, not in this
public copy). Use that mapping for placement until a new test proves a different
one.

## 6. Geometry, materials and textures

Starting budgets. They replace no number in `ART_DIRECTION.md` or
`TECHNICAL_ARCHITECTURE.md`; they sit under those limits.

| Asset class | Triangle target | Hard cap per mesh | Texture | Parts | LOD |
| --- | --- | --- | --- | --- | --- |
| Small prop | 1,500 | 5,000 | 1,024 | 4 or less | 1 |
| Street or environment module | 5,000 | 15,000 | 1,024 to 2,048 | 8 or less | 2 |
| Hero vehicle body | 15,000 | 20,000 | 2,048 | 12 or less | 2 |
| Traffic vehicle | 3,000 | 8,000 | 1,024 | 8 or less | 1 |
| Character | 12,000 | 20,000 | 2,048 | 8 or less | 2 |
| Cinematic prop | 8,000 | 20,000 | 2,048 | 12 or less | 1 |

The engine limit is 20,000 triangles per mesh. A mesh over the cap is split or
decimated on a copy before export. A failed upload still leaves a permanent asset.

Materials:
- One material per mesh. Split a multi-material mesh before export. Roblox repairs
  and colour checks work by mesh and material name.
- Use Principled BSDF only. Bake a procedural texture to an image before export.
- Set Base Color, Metallic and Roughness. Use Emission only for a light lens.
- Use transparency only where the art direction allows it.
- Four materials or fewer per asset. More than four is a design problem, not a
  texture problem.
- Name every material and every mesh. Unnamed parts cannot be matched after import.
- The engine texture ceiling is 4,096 px. Our ceiling is 1,024 for a prop and 2,048
  for a hero asset. Use a power of two.
- Base color and emission are sRGB. Normal, roughness, metalness and AO are linear.
- A flat-colour map is not worth an upload. Use the material colour instead.
- Roblox `SurfaceAppearance` takes Colour, Normal, Roughness and Metalness maps
  separately. Split an ORM map before upload.

Optimisation:
- Merge meshes that share a material. Keep meshes that need a separate material,
  a separate pivot or a separate collision response.
- The visible mesh uses `CanCollide = false`. Add a simple collision proxy: `Box`
  for a prop and a crate, `Hull` for a car body. Never use
  `PreciseConvexDecomposition` on a part that physics touches every frame.
- LOD 0 is the full mesh. LOD 1 is about half the triangles and keeps the silhouette.
  Test LOD 1 at the phone camera distance, not in the viewport close-up.
- A new asset must not raise the phone frame time above 33 ms. Measure with
  `MicroProfiler` in the London scene, with rain and the grade on.

## 7. Export presets

GLB is the primary format: one file, materials and textures inside. FBX is the
fallback until a test proves it better for a case.

GLB preset:

| Setting | Value |
| --- | --- |
| Format | `glb` |
| Objects | Selected asset root and meshes only |
| Modifiers | Applied on export |
| Up axis | +Y |
| Materials | Export |
| Images | Embedded |
| Cameras and lights | Off |
| Animations | Off for a static asset; on for an animation asset |

FBX fallback preset:

| Setting | Value |
| --- | --- |
| Format | Binary FBX |
| Objects | Selected meshes only |
| Unit scale | Apply, 1.0 |
| Axes | Forward -Z, up Y |
| Modifiers | Applied |
| Textures | Embedded |
| Cameras and lights | Off |

Rules:
- Export only the asset collection. Do not export the whole file if it holds other
  assets.
- The export file name matches the source file name.
- Run `tools/blender/build_test_asset.py` or the asset's own build script. It writes
  a `.build.json` report with dimensions, triangle counts and material values.
- Check the triangle count and the file size against the current upload limit before
  the upload. The limit is in the upload tool description. Split the asset if the
  file is too large.
- A GLB must open in a viewer before upload. A broken GLB is not worth a permanent
  asset.
- The `.blend` file is saved before export. A `.blend1` backup is never committed.

## 8. Import and validation

The full upload sequence is in `asset-import-workflow.md` (private studio
record, not in this public copy), sections 5 and 6. The short form:

1. Export the GLB from the approved source.
2. Upload with Open Cloud, `assetType: "Model"`, `asset:write` and `asset:read`, from
   an approved upload folder. Uploads are permanent. The owner says yes to each
   production upload. The first test upload was ordered as part of the milestone.
3. Poll the operation until `done`. Read the asset ID and the moderation state. A
   rejected model stops there. Do not upload it again.
4. Insert into a test folder. For production, the unmodified copy goes to
   `ServerStorage.AssetSource.<Name>` and the playable copy to
   `ReplicatedStorage.Assets.<Domain>.<Name>`.
5. Run the QA check list. Repair only the playable copy. Record every repair.
6. Take a Studio screenshot that shows the material colours and the front feature.
7. Write the manifest, the registry row and, for an external asset, the licence row.
8. Save the place only after QA signs the record. A test asset is removed unless the
   owner says to keep it.

QA check list:

| Check | Pass condition | Evidence |
| --- | --- | --- |
| Mesh count | Every source mesh is present | Source list and Studio count |
| Triangle count | At or under the class budget | Build report |
| Material count | One material per mesh, four or fewer per asset | Build report |
| Plain colour | Studio colour matches the source sRGB value | Colour values |
| Textures | Every source map is present, or the flat-colour rule applies | Map IDs |
| Scale | Height in studs equals metres / 0.28 within 1 percent | World-space measurement |
| Orientation | Front feature is on -Z; second feature is on the recorded side | Screenshot and coordinates |
| Pivot | Bottom centre at the placement point | Position check |
| Anchoring | Every `BasePart` is anchored | Property check |
| Collision | Visual mesh is non-collidable; proxy is correct | Property check |
| Part count | At or under the class budget | Studio count |
| Frame | Phone frame time stays at 33 ms or less | MicroProfiler |
| Look | Matches the reference under the London grade and rain | Screenshot |

The package caveat applies: if the inserted model is a package, repairs live only on
that copy. A re-insert brings the import problems back. For production, publish the
repaired copy as a new version or keep it as an unlinked local copy, with owner
approval.

## 9. Vehicle workflow

This phase does not touch the vehicle system. The workflow is ready for a later
approved phase. No vehicle body is in production.

Before modelling, Vehicles + Gameplay supplies:
- Car class and fictional marque.
- Wheelbase, track, wheel radius and suspension travel.
- Seat and driver position.
- Collision box and ground clearance.
- LOD and damage-part list.
- Triangle and texture budget.
- The handling test plan.

Rules:
- The car contract names and their relationships do not change. Read the contract
  in `asset-import-workflow.md` (private studio record, not in this public copy),
  section 6.
- The body is a separate visible mesh. The wheels are separate. Glass, lights and
  trim are separate meshes by material.
- No script, no `VehicleSeat`, no physics part and no `Chassis` in the mesh. The
  vehicle code adds those.
- The body pivot is at ground level, on the centreline, at the centre of the
  wheelbase. -Y is the front. Wheels sit at the contract positions.
- Proportions: wheelbase 18 to 24 studs, width 8 to 10 studs, wheel radius 1.0 to
  1.3 studs, car length 15 studs or more. `ART_DIRECTION.md`, section 8.3.
- Attach the visible body to `Car.Chassis` with welds. Set `CanCollide = false`. The
  car's collision box stays the only colliding part.
- Test on a duplicate car in a test place. Do not change the live car or
  `src/server/Vehicle`.
- Gates: Art Direction look, Vehicles handling, QA import. All three, before merge.
- A new body that needs a code or contract change is a joint task with Vehicles +
  Gameplay. It is not an art-only change.

## 10. Environment workflow

Art Direction + Environment owns the kit. The kit starts with London.

Kit pieces:
- Road surface and markings.
- Pavement, kerb and crossing.
- Facade module and roof edge.
- Street furniture: lamp, bollard, sign, bin, barrier.
- Set dressing: puddle decal, drain, wet patch.

Rules:
- One kit per city. London uses slate, gunmetal, wet black and warm sodium pools.
  No sun disc, no dry-road look. Keep Canary Wharf glass and Victorian brick in
  separate districts.
- Modules snap to a 4-stud grid. Pivots sit at ground level. No gaps and no overlaps
  at a join.
- Share one material palette and one texture atlas per kit. Do not make a new
  material for every module.
- Split a module by material. Merge the parts that share a material.
- Use a collision proxy for a walkable or blocking surface. The visible mesh does not
  collide. No per-triangle collision on a road.
- LOD 1 for every module that can be seen from 100 studs or more.
- No script in an environment asset. Lights and audio emitters are placed by the
  Environment code, not baked into the mesh.
- Test the kit in the London place with rain and the grade on. Compare against the
  blockout. Do not replace the blockout; add beside it for the look check.
- Gates: Environment look, QA import, OPTIMISATION budget. The HEADMASTER approves a
  kit before it enters the streaming set.

## 11. Props, cinematics and animation

Props:
- Prefix `PROP_` for a gameplay prop and `CINE_` for a cinematic prop.
- A prop uses the small-prop budget. A cinematic prop uses the cinematic budget.
- A gameplay prop gets a collision proxy. A cinematic prop does not collide unless
  the scene needs it.
- A prop that a player can touch is anchored. A physics prop is a joint task with
  Gameplay.

Animation:
- One rig and one action per file. Bake the action at 30 FPS.
- Export the mesh, the armature and the action in GLB. No camera, no light and no
  control rig.
- Root motion is off unless Cinematics + Audio/Animation and Gameplay agree. Record
  the decision in the manifest.
- Name the action `Anim_Character_Action`. Keep the rig bone names stable across
  versions.
- Test in the Animation Editor and in a Studio playtest before upload. A loop must
  close without a pop.
- Audio emitters and animation events are added by code. Do not bake a sound or a
  script into the model.

Cinematics:
- A cinematic prop is stored under `ServerStorage.Cinematics.<Scene>`.
- It is removed or hidden when the scene ends. It never blocks the driving line.
- The scene owner checks the prop in the actual camera framing, not in the viewport.

## 12. GitHub versioning

Binary files need Git LFS. The repository has a `.gitattributes` file with the rules.
`git lfs` 3.8.0 is installed on this machine. The repository has no remote yet; the
owner creates it.

One-time setup for a clone:
```
git lfs install
git add .gitattributes
git commit -m "chore: add Git LFS rules for art assets"
```

Per asset version:
1. Branch: `asset/<asset_id_lower>-v###`.
2. Add the `.blend`, the `.glb`, the build report, the manifest and the reference
   images. Add the `.fbx` only if it is the chosen format or a tested fallback.
3. Commit: `asset(<asset_id_lower>): add <what> v###`.
4. Open a review. The reviewer needs the source, the export, the build report, the
   Studio verification and a screenshot. A binary diff is not a review.
5. After gates B and C, the HEADMASTER merges and tags:
   `asset-<asset_id_lower>-v###`.
6. Write the version, the Roblox asset ID and the status in the one register,
   `docs/blender/ASSET_REGISTER.md` (private studio record, not in this public
   copy).

Manifest fields: see `assets/manifests/README.md`. The manifest is the
machine-readable record. The register is the one-line index.
`assets/ASSET-REGISTRY.md` is a pointer to it
(`ADR-007-one-asset-tree-one-register.md`). These are private studio records,
not in this public copy.

Rules:
- An approved version is immutable. Never replace its files. A fix is a new version.
- The source and the export share one version number.
- Commit the `.blend` source. Do not commit a `.blend1` backup, a cache folder or a
  temporary render.
- LFS storage is limited. The free quota is 1 GB of storage and 1 GB of bandwidth per
  month. Keep the current and previous approved version in LFS. Move an older
  version to a release archive, or ask the owner for a data pack before the limit.
- A rejected Roblox upload is never re-uploaded. Record it and make a new version if
  the source changes.
- External assets keep their licence row in `licences.md` (private studio
  record, not in this public copy). An original asset records
  "Original work, PROJECT OVERDRIVE" in its manifest.

## 13. Test asset: Docklands bollard

Purpose: prove the source, export, upload, import and verification path. It is not a
production asset.

| Item | Value |
| --- | --- |
| Asset ID | `PROP_BOLLARD_DOCKLANDS` |
| Version | `v001` |
| Source | `assets/blender/props/prop_bollard_docklands_v001.blend` |
| Export | `assets/exports/props/prop_bollard_docklands_v001.glb` |
| Size | 0.42 m x 0.42 m x 0.88 m |
| Expected height | 3.143 studs |
| Materials | Graphite metal, amber band, chalk-white reflector |
| Front feature | White reflector on -Y |
| Second feature | Amber reflector on +X |

The result is recorded in `docs/tasks/BLENDER-TEST-ASSET-REPORT.md` (private
studio record, not in this public copy).
This section is updated with the measured scale, orientation and material result
after the import.

## 14. Approval

The owner approves this pipeline before production modelling. A later change to a
budget, a naming rule or a gate needs a new version of this document.

- [ ] Folder structure and naming
- [ ] Scale, orientation and pivot rules
- [ ] Geometry, material and texture budgets
- [ ] GLB and FBX export presets
- [ ] Import and QA check list
- [ ] Vehicle workflow
- [ ] Environment workflow
- [ ] Prop, cinematic and animation rules
- [ ] GitHub and Git LFS method
- [ ] Test asset result
- [ ] Permission to start production modelling

Until the last box is ticked, the only allowed Blender work is a test asset or a
fix to this pipeline.
