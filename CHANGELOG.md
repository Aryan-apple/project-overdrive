# Changelog

This file lists the public releases and the internal milestones that led to
them. Dates are in 2026 and 2027.

## London atmosphere, sky and facade pass — 2027-01-02

- Ported the v012 sky atlas (`game/public/london/v012_sky/`) and v012 facade pages (`game/public/london/v012_facades/`) onto `public` with manifests, READMEs and licence rows. The sky atlas packs three Poly Haven CC0 HDRIs into one 2,048 x 1,024 PNG (overcast day, dusk, rainy night). The facade pages pack five Poly Haven CC0 texture sets plus the original v008 glass grid tile into three 2,048 x 1,024 pages in the v008 4 x 2 layout, with the same six cells, tile sizes and material names. No AI images, no brands, no paid files.
- Added three new modules: `game/src/london-atmosphere.js` (sky atlas loader and `londonSkyMap`/`londonSkyOn` uniforms), `game/src/london-facades.js` (page loader that swaps the v008 textures and disposes the old ones) and `game/src/london-spray.js` (one transparent billboard mesh on layer 2, at most 96 quads, using the shared STRADA weather and light uniforms). Narrow wiring lines in `game/src/main.js` load both kits and update the spray each frame. The v007 building kit, road, mirror, shadows and map are unchanged.
- `game/src/light.js`: the London day, dusk and night styles now sample the sky atlas for all three times; add urban haze depth (`londonHaze` + `aerial`), a palette-matched London night (key, bounce, mist), light night rain (`u.rain = 0.36`) and dry-weather wet streets for day and dusk (`After rain`, rain 0). The STRADA valley styles keep their previous values and sky path.
- `game/src/optics.js`: night exposure, bloom restraint and grade by time of day inside the existing `#ifdef LONDON_NIGHT` block. `game/src/london-surface.js`: sample the v012 roughness page (R roughness, G AO) when present and keep the v008 fallback. `game/src/surface.js`: continuous London rain rings under `LONDON_ROAD` replace the popping ring cell; the valley road shader is unchanged.
- Added `game/tests/london-atmosphere.test.js` (8 tests): kit manifests and file hashes, tile layout against v008, light style values for day, dusk, night and valley, sky shader switch, road ring shader split, facade AO/roughness sampling, spray states and loaders. `npm test` passes with 86 test files and 558 tests; `npm run build` and the relative-link check pass.
- Recorded the STRADA system classification, perf probe numbers and proof views in `docs/pipeline/OVERDRIVE_LONDON_ATMOSPHERE.md`.

## London district rollout — 2027-01-01

- Rolled the existing v009 detail rows, v009b rooms and v011 street-life kit across every built London street chunk (0-40; City tunnel chunk 26 and seam chunk 41 stay clear) with per-district placement profiles in `game/src/london-streetlife.js`. No new kit, asset, texture, material, licence row or draw path is added: v011 still builds one merged vertex-colour LOD0/LOD1 mesh per chunk (80 meshes).
- District furniture density now differs: North/Half Light keeps the benchmark mix; Westminster drops phone boxes and cafes for park planters, green/cream tone and wider bollard spacing; South Bank gets dense cafes/planters and its phone/post/bus stops on the building side; Mayfair language stays restrained on City-edge stone/stucco rows only with no Mayfair set or sign; City has a tight bollard line, two bookshop planters and no cafes/phones; Docklands is sparse with dim warm fixtures; Canary Wharf has formal lobby planters, a bus stop and cool-white fixtures/lobby panes; Camden gets dense warm cafes/planters and two phone boxes.
- Added per-district lamp spacing and warm/cool balance in `game/src/london-districts.js` (cool white City/Canary fixtures, warm dim docks, dense warm South Bank, cream Mayfair edge, warm Camden; City office ground-floor lobby panes and Canary lobby panes tuned) and district sign/awning tone palettes reusing existing trim materials in `game/src/london-architecture.js`.
- Extended `game/tests/london-streetlife.test.js` with rollout coverage, district furniture mix/density, fixture balance and palette reuse tests. Recorded every district choice and its reason in `docs/pipeline/OVERDRIVE_LONDON_ART_ASSETS.md` section 10. No STRADA, gameplay, map, v004 parked-car or AccuCities changes.

## London street detail, interiors and street-life pass — 2027-01-01

- Wired the v009 street-level detail kit and the v009b shop interior rooms into the London build through `game/src/london-buildings.js`, `game/src/london-interiors.js` and `game/src/city.js`. Both merge into the existing v007 family meshes; no new material family or draw call is added. The four room states share one packed index buffer so mirror/main switches only change `drawRange` and do not re-upload indices per frame.
- Ported the v011 street-life kit from the main game worktree: `game/public/london/v011/streetlife-kit.json` and `game/src/london-streetlife.js` add phone booths, post boxes, cafe sets, planters, bollards and bus stops as one merged vertex-colour LOD draw per active chunk. `game/src/main.js` loads it at London start.
- Updated the README, current build notes, licence map and credits for the wired kits. No STRADA, gameplay, London map layout or AccuCities changes; the v004 parked cars stay in the public build.

## London buildings and AccuCities pass — 2027-01-01

- Added procedural street architecture for the v001 terraces and v007 blocks in `game/src/london-architecture.js` and `game/src/london-buildings.js`: stone window surrounds, cornices, parapets, balconettes, dormers, roof stacks, drainpipes, signs and merged v001 ground-floor shopfronts. Replaces the old v005 shop cards while keeping the spill and halo.
- Added the AccuCities TQ3280 NE district blocks in `game/public/london/accucities/` as mid-range and background skyline blocks, 120-180 m outside the road loop. The GLBs are CC BY-SA 4.0 with the credit line in `game/CREDITS.md` and `PUBLIC_REPO_LICENCES.md`; raw Unreal source files are not published.
- Updated `game/src/london-surface.js`: analytic wet masonry streaks and grime, one fields sample on pavement, and v008 roughness derived from albedo and normal to drop a texture sample.

## v0.2.3 — 2027-01-01

Tag `v0.2.3` marks the 2027-01-01 readiness snapshot. The release note is:

> Project Overdrive v0.2.3 collects the maintenance and readiness work on the
> public branch.
>
> - Maintainer and governance records: `MAINTAINERS.md`, `GOVERNANCE.md` and
>   `.github/CODEOWNERS` updates.
> - Current build guide: `docs/CURRENT_BUILD.md` plus archive banners on the old
>   Unreal and Blender notes.
> - London loading text on `?map=london`, including the `Ready in London`
>   message and London loop captions.
> - The `Original STRADA` button now points at the upstream `Leonxlnx/Strada`
>   repository on GitHub.
> - Package metadata uses the project name `project-overdrive` and version
>   `0.2.3`.
> - All relative links resolve. The open-source readiness record is in
>   `docs/OPEN_SOURCE_READINESS.md`.

Changes in this snapshot:

- Added `docs/OPEN_SOURCE_READINESS.md` with the official Codex for Open Source
  criteria, current public evidence and the honest verdict.
- Set the required CI status check `check` on `public`, with `enforce_admins`
  true and no required pull requests or reviews.
- Updated `game/package.json` and `game/package-lock.json` to version `0.2.3`.
- Updated the README Releases table, download link and FAQ for `v0.2.3`.

## Maintenance and polish — 2027-01-01

Small docs and UI text changes. No change to game look or gameplay. The STRADA
benchmark street and its shaders are unchanged.

- Maintainer record in `MAINTAINERS.md`: role, best-effort response expectation
  and how to become a maintainer. `.github/CODEOWNERS` names `@Aryan-apple` for
  `*` and `game/`.
- Added `GOVERNANCE.md` with triage labels and release policy, including that a
  release zip is built from its tag. Linked from `CONTRIBUTING.md` and
  `README.md`.
- Added `docs/CURRENT_BUILD.md` and linked it from the README, `docs/README.md`
  and `CONTRIBUTING.md`. Added an archive banner to the 25 Unreal and Blender
  notes in `docs/pipeline/`. No files were moved.
- The `Original STRADA` menu button now opens the upstream
  `Leonxlnx/Strada` repository on GitHub. Updated README, `CONTRIBUTING.md` and
  the menu test.
- The loading screen on `?map=london` uses London loop captions and the ready
  text `Ready in London`. Passo Sera loading text is unchanged. Added
  `game/tests/london-loading.test.js`.
- Updated `game/package.json` and `game/package-lock.json` to version `0.2.2`.
- Removed the relative-link allowlist. The public docs have 0 missing relative
  links.
- Updated test counts (83 files, 540 tests) and removed the stale failing-test
  note from `ARCHITECTURE.md`.
- README last-updated date set to the commit date of this batch (2027-01-01).

## Docs upkeep — 2027-01-01

Documentation only. No game code changed.

- Added `v0.2.2` tag and release with the credits screen CSS fix from
  `bd5ac6f`. Updated the README Releases table and download steps.
- Paid assets wording in `README.md` and `FAQ.md`: state plainly that no paid
  asset is in the project. The AccuCities sample and Mixamo rigs are free to
  use, but their licences forbid sharing the files.
- Added `game/README.md` (licence boundary), `DEPLOYING.md` (Vercel settings)
  and `game/server/README.md` (optional Cloudflare Worker steps).
- Updated `PUBLIC_REPO_LICENCES.md` and `ASSETS_LICENCE.md`: the London kits
  v001 to v009b were made for this project by our own scripts; v006 is CC0;
  the public history contains a personal email address and old local folder
  paths and was not rewritten.
- Added the scrubbed open-source audit report at
  `docs/audits/OPEN_SOURCE_AUDIT_2027-01-01.md`.
- `CONTRIBUTING.md`: replaced the scan pattern that named a private handle and
  surname with generic patterns and included the file in the scan.
- `CONTROLS.md`: checked the page against `game/src/input.js` and
  `game/src/menu.js`. Removed `B` from the gamepad pause row: in the code, `B`
  does not open the pause menu, it goes back in an open menu. The photo mode
  table now matches the code: `Up` / `Down` change pitch and `Left` / `Right`
  orbit the camera, `C` changes the view, the gamepad bumpers change aperture
  and focus, and `Enter` / `Space` save a PNG. Added the close keys.
  Corrected the aperture names to the labels in `game/src/lens.js`.

## Docs upkeep — 2026-12-31

Documentation only. No game code changed.

- README roadmap: corrected the London kits line. The game loads kits v004 to
  v007, the v008 facade pages and the v006 landmark LOD chains. The v009
  detail kit and the v009b interior rooms are in the repository, with tests,
  but the game code in this snapshot does not load them yet.
- `game/public/london/v005/README.md`: the note said `shop-kit.json` is not
  part of the asset copy. It is in the public tree, and
  `game/src/london-shops.js` loads it at runtime. Updated the note.
- README and `ARCHITECTURE.md`: the pipeline docs count is now 47 notes in
  `docs/pipeline/` plus the gameplay audit in `docs/pipeline/audit/`, which
  matches `docs/README.md`. The old line said 48 notes.
- `game/public/london/v008/HANDOFF.md`: added a status note for the public
  tree. The wiring the handoff asks for is already in
  `game/src/london-buildings.js` and `game/src/london-surface.js`.
- README: in the Docs section, added a short start point for new readers
  (`FAQ.md`, then the "First hour with the code" section of
  `ARCHITECTURE.md`).
- Checked the GitHub links in the README, FAQ and issue templates on
  2026-12-31: all return HTTP 200. The default branch is `public`, so the
  `git clone` command in the FAQ works without a branch flag.

## Docs upkeep — 2026-12-30

Documentation and repository upkeep only. No game code changed.

- Added `CONTROLS.md`, `FAQ.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` and
  `SECURITY.md`.
- Added issue templates and a pull request template in `.github/`.
- README: linked the new guides. Corrected the London kit status: the v009
  detail kit and v009b interior rooms are in the tree, but the game code in
  this snapshot does not load them yet. Noted that three test files need the
  excluded `game/tools/` folder. Pointed the download section at the newest
  zip (`v0.1.3`).
- Corrected the stale placement notes in the `game/public/london/` v004, v006
  and v007 READMEs.
- Recorded the Contributor Covenant text in `PUBLIC_REPO_LICENCES.md`.
- Added `ARCHITECTURE.md` (repository map, browser build stack and the London
  stage) and `docs/README.md` (index of the 48 pipeline notes).
- README: new Releases table for the four zips and the `v0.2.0` tag, and links
  to the new pages.
- Added `v0.2.0` release note text below, ready to paste into the GitHub
  release page.
- `ARCHITECTURE.md`: new section "First hour with the code".
- Re-scanned the public tree for local paths and secrets. Replaced 3 Git Bash
  absolute paths in `docs/pipeline/STRADA_WEB_RUN.md` and
  `docs/pipeline/OVERDRIVE_PERF_BASELINE.md` with repo-relative paths. Result
  recorded in `PUBLIC_REPO_LICENCES.md`, section 5.
- `CONTRIBUTING.md`: new section "Docs upkeep checks" with a local-path scan
  command.
- `game/public/london/v008/README.md` and `v009/README.md`: added status notes
  for the public tree and matched the claims to the loader code. The v008 pages
  load through `game/src/london-buildings.js`; v009 is not loaded yet. The v009
  test count is now the measured result in this tree (19 pass).
- Checked the old live address `project-overdrive-sigma.vercel.app` on
  2026-12-30: HTTP 200, same page, same JavaScript bundle and same London pack
  manifest as `project-overdrivebeta.vercel.app`.

## v0.2.0 — 2026-12-22

Tag `v0.2.0` marks this snapshot (commit `6e2899e`). The release now has a zip
asset built from this tag.

London work moved from the private working tree into the public build and the live site.

- London runtime kits added to `game/public/london/`: street props v004, shopfront glow v005, landmark LOD chains v006 (Elizabeth Tower, Tower Bridge at 244 m), building kit v007, facade texture pages v008, street-level detail kit v009 and shop interior rooms v009b.
- New London modules in `game/src/`: buildings, landmarks, river, districts, props, shops, signals and audio, with their tests.
- Game snapshot entered the public tree at tag `v0.2.0` (commit `6e2899e`). `game/LICENSE` keeps the STRADA MIT notice.
- Licence gate updated: the new London kits were made for this project by our own scripts and are original MIT work; the v006 landmarks are CC0 (3DMR, ambientCG); Vinish.dev and character files stay out.
- Live URL: [https://project-overdrivebeta.vercel.app/](https://project-overdrivebeta.vercel.app/) (add `?map=london`).

### Release note text for GitHub (v0.2.0)

Paste the block below into the `v0.2.0` release page when the zip is attached.
Change the Download line to the zip link at that time.

````markdown
Project Overdrive v0.2.0 moves the London runtime work into the public build and
the live site.

**Download: not attached yet.** There is no zip file on this release page. Until
a zip is added, play the live build or use the source on the `public` branch.
The newest zip on the releases page is `project-overdrive-v0.1.3.zip`.

## Play now

- Passo Sera: https://project-overdrivebeta.vercel.app/
- London loop: https://project-overdrivebeta.vercel.app/?map=london

## What is in v0.2.0

- London runtime kits in `game/public/london/`: street props v004, shopfront
  glow v005, landmark LOD chains v006 (Elizabeth Tower, Tower Bridge at 244 m),
  building kit v007, facade texture pages v008, street-level detail kit v009 and
  shop interior rooms v009b.
- New London modules in `game/src/`: buildings, landmarks, river, districts,
  props, shops, signals and audio, with their tests. The game loads v001, v004,
  v005, v006 and v007 (with the v008 pages) on the London map. The v009 and
  v009b kits are in the tree with tests and placement plans, but the game code
  in this snapshot does not load them yet.
- Game snapshot entered the public tree at tag `v0.2.0` (commit `6e2899e`).
  `game/LICENSE` keeps the STRADA MIT notice.
- Licence gate updated: the new London kits were made for this project by our own scripts and are original MIT work; the v006
  landmarks derive from CC0 3DMR models and ambientCG textures. Vinish.dev
  files and character model files stay out. See `PUBLIC_REPO_LICENCES.md`.
- New guides on the `public` branch: `ARCHITECTURE.md`, `docs/README.md`,
  `CONTROLS.md`, `FAQ.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` and
  `SECURITY.md`.

## Run the source

You need Node.js 22.22 or newer. Download the zip (or clone the `public` branch
and enter `game/`), then run:

```sh
cd game
npm install
npm run dev
```

Open http://127.0.0.1:5173/ for Passo Sera, or add `?map=london` for the London
loop.

## Still not finished

This is an early prototype. Passo Sera is playable: free drive, time trial, road
race, garage, cockpit views and photo mode. The London loop is in progress. The
Paris and Italy maps, most campaign missions, real character models and
animation, police pursuit and the full London loop are not built yet.
````

## v0.1.3 — 2026-12-22

Live URL moved to [https://project-overdrivebeta.vercel.app/](https://project-overdrivebeta.vercel.app/) after the Vercel project rename to `project-overdrive-beta`. The old `project-overdrive-sigma.vercel.app` address still works. No game code changed. Checked 2026-12-30: the old address returns HTTP 200 and serves the same page, JavaScript bundle and London pack manifest as the new address.

- README: the "Play in your browser" links now use the new address, with the `?map=london` link kept.
- Release asset: `project-overdrive-v0.1.3.zip` (the public tree at this tag).

## v0.1.2 — 2026-12-22

Browser build deployed to Vercel and live at
[https://project-overdrive-sigma.vercel.app/](https://project-overdrive-sigma.vercel.app/).
No game code changed.

- README: new "Play in your browser" line with the live link and the `?map=london` address.
- Release asset: `project-overdrive-v0.1.2.zip` (the public tree at this tag).

## v0.1.1 — 2026-12-22

README and project history pass. No game code changed.

- README: new sections for the roadmap, where the project is going, the project
  history and engine, art and Blender asset kits, and how the work is organised.
- README: new status line and a link to this changelog.
- Added this `CHANGELOG.md`.
- Release asset: `project-overdrive-v0.1.1.zip` (the public tree at this tag).

## v0.1.0 — 2026-12-22

First public release. Open prototype.

- Design documents: `STORY_BIBLE.md`, `CHARACTER_BIBLE.md`,
  `GAME_DESIGN_DOCUMENT.md`, `MISSION_DESIGN.md` and
  `TECHNICAL_ARCHITECTURE.md`, plus the production notes in `docs/pipeline/`.
- Licence gate: `PUBLIC_REPO_LICENCES.md` lists every third-party item, credit
  line and excluded item.
- Playable browser prototype: Passo Sera (free drive, time trial, road race,
  garage, cockpit views, photo mode), the Project Overdrive main menu with the
  `Passo Sera` / `London` switch, the London loop in progress, and the campaign
  framework with the stand-in prologue mission (PR-01).
- Release asset: `project-overdrive-v0.1.0.zip`.

## Internal milestone — 2026-12-22

London assets and nightlife work in the private working tree. Not a public
release.

- London building kit v007 built and checked: 11 building variants, 22 GLBs
  (LOD0 and LOD1). Not placed in the game yet.
- v008 facade texture pages: 6 tiles x 3 maps (basecolour, normal, roughness),
  1,024 px, seamless.
- London street prop kit v004 and shop glow kit v005 runtime copies.
- Nightlife modules: signal and audio code with tests.

## Internal milestone — 2026-12-21

Start of the browser build and the first London assets. Not a public release.

- Design documents and pipeline notes collected in the docs repository.
- Direction change: the game moves from Unreal Engine 4.27.2 to a browser build
  on the open-source STRADA engine.
- STRADA web port, with Passo Sera as the playable route.
- London slice v001 to v003 (Half Light bar front, terrace block, street
  furniture, Elizabeth Tower, Parliament frontage, skyline) and London pack
  v001.
