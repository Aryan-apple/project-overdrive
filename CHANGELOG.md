# Changelog

This file lists the public releases and the internal milestones that led to
them. All dates are in 2026.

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

## v0.2.0 — 2026-12-22

Tag `v0.2.0` marks this snapshot (commit `6e2899e`). It has no zip asset yet;
the newest zip asset is `project-overdrive-v0.1.3.zip`.

London work moved from the private working tree into the public build and the live site.

- London runtime kits added to `game/public/london/`: street props v004, shopfront glow v005, landmark LOD chains v006 (Elizabeth Tower, Tower Bridge at 244 m), building kit v007, facade texture pages v008, street-level detail kit v009 and shop interior rooms v009b.
- New London modules in `game/src/`: buildings, landmarks, river, districts, props, shops, signals and audio, with their tests.
- Game snapshot updated to `overdrive` commit `2c777b8`. `game/LICENSE` keeps the STRADA MIT notice.
- Licence gate updated: the new London kits are original work; the v006 landmarks are CC0 (3DMR, ambientCG); Vinish.dev and character files stay out.
- Live URL: [https://project-overdrivebeta.vercel.app/](https://project-overdrivebeta.vercel.app/) (add `?map=london`).

## v0.1.3 — 2026-12-22

Live URL moved to [https://project-overdrivebeta.vercel.app/](https://project-overdrivebeta.vercel.app/) after the Vercel project rename to `project-overdrive-beta`. The old `project-overdrive-sigma.vercel.app` address still works. No game code changed.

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
