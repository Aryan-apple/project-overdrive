# Project Overdrive

[![Licence: MIT](https://img.shields.io/badge/licence-MIT-green.svg)](LICENCE)
[![Engine: Three.js 0.180](https://img.shields.io/badge/engine-Three.js%200.180-blue.svg)](game/package.json)
[![Status: prototype](https://img.shields.io/badge/status-prototype-orange.svg)](#what-works-now)
[![Playable: browser](https://img.shields.io/badge/playable-browser-brightgreen.svg)](#download-and-play)

Project Overdrive is a browser racing game with a crime story. It runs in the
browser with WebGL and Three.js. It is built on the open-source **STRADA**
engine by Leonxlnx and Strada contributors (MIT).

**This is an early work in progress.** The design documents describe the full
game. The browser build is a playable prototype, not the finished campaign.

![Passo Sera at sunset, the start of the free drive](game/public/plates/1.webp)

**Status:** version `v0.2.3`, an open prototype. Last updated: 2027-01-01. See
[CHANGELOG.md](CHANGELOG.md).

**Play in your browser:** [https://project-overdrivebeta.vercel.app/](https://project-overdrivebeta.vercel.app/).
This is the current prototype build from branch `public`. Add `?map=london` to
the address to open the London loop:
[https://project-overdrivebeta.vercel.app/?map=london](https://project-overdrivebeta.vercel.app/?map=london).

## Download and play

Take the newest release zip from the [v0.2.3 release](https://github.com/Aryan-apple/project-overdrive/releases/tag/v0.2.3):
[project-overdrive-v0.2.3.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.2.3/project-overdrive-v0.2.3.zip).
It holds the public tree at the `v0.2.3` tag (2027-01-01), including the
maintainer and governance records, the current build guide, the London loading
text and the clean relative links. There is no installer: you run the game from
the unzipped folder with Node.js.

1. Unzip the file.
2. Open a terminal in the unzipped folder.
3. Run the two commands below.
4. Open the address printed by Vite (normally `http://127.0.0.1:5173/`).

```sh
cd game
npm install
npm run dev
```

You need Node.js 22.22 or a newer release. See [Run it](#run-it) for the other
addresses and commands.

## Releases

The [releases page](https://github.com/Aryan-apple/project-overdrive/releases)
holds eight zip files. Each zip is the public tree at its tag: the docs, the
changelog, the licence gate and the `game/` folder. The `v0.1.0` to `v0.1.3`
zips were first published on 2026-12-22 and rebuilt from their tags on
2027-01-01. The `v0.2.0`, `v0.2.1`, `v0.2.2` and `v0.2.3` releases were published
on 2027-01-01.

| Version | Zip | What it is |
| --- | --- | --- |
| `v0.2.3` | [project-overdrive-v0.2.3.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.2.3/project-overdrive-v0.2.3.zip) | Current release, tag `v0.2.3`. Adds the open-source readiness record, maintainer and governance records, current build guide, London loading text, upstream Original STRADA link, package metadata fix and clean relative links. |
| `v0.2.2` | [project-overdrive-v0.2.2.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.2.2/project-overdrive-v0.2.2.zip) | Release on commit `bd5ac6f`. Fixes the Credits & licences screen layout so all credit lines and the third-party notices link fit on desktop. Also carries the README Releases table update. |
| `v0.2.1` | [project-overdrive-v0.2.1.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.2.1/project-overdrive-v0.2.1.zip) | Tag on commit `8d8a0fa`. Adds the CI workflow and relative-link check, self-contained tests, maintainer and licence records, folder notices, and the credits and licences screen. |
| `v0.2.0` | [project-overdrive-v0.2.0.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.2.0/project-overdrive-v0.2.0.zip) | Tag on commit `6e2899e` (2026-12-22). Adds the London runtime kits v004 to v009b and the London modules in `game/src/`. |
| `v0.1.3` | [project-overdrive-v0.1.3.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.1.3/project-overdrive-v0.1.3.zip) | Live address moved to `project-overdrivebeta.vercel.app`. No game code change. |
| `v0.1.2` | [project-overdrive-v0.1.2.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.1.2/project-overdrive-v0.1.2.zip) | First live deployment on Vercel, at the old address `project-overdrive-sigma.vercel.app`. No game code change. |
| `v0.1.1` | [project-overdrive-v0.1.1.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.1.1/project-overdrive-v0.1.1.zip) | README and project history pass. Added `CHANGELOG.md`. No game code change. |
| `v0.1.0` | [project-overdrive-v0.1.0.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.1.0/project-overdrive-v0.1.0.zip) | First public release: the design documents, the licence gate and the browser prototype (Passo Sera, the start of the London loop and the campaign framework). |

## Contents

- [Download and play](#download-and-play)
- [Releases](#releases)
- [The story](#the-story)
- [People and cars](#people-and-cars)
- [Chapters and missions](#chapters-and-missions)
- [What works now](#what-works-now)
- [Roadmap](#roadmap)
- [Where the project is going](#where-the-project-is-going)
- [Project history and engine](#project-history-and-engine)
- [Art, assets and Blender](#art-assets-and-blender)
- [How the work is organised](#how-the-work-is-organised)
- [Run it](#run-it)
- [Docs](#docs)
- [Research](#research)
- [Contributing](#contributing)
- [Credits and licence](#credits-and-licence)
- [Disclaimer](#disclaimer)

## The story

Elias Mercer was a professional stunt driver. One film-set shot went wrong. He
took the blame, lost his career, and lost Isabella Hart, the actress he loved.
She disappeared.

Eighteen months later, Elias works at a London bar called The Half Light. He
hears about an underground race. The race leads to a crew. The crew leads to a
job in Paris. The job leads to the people who took Isabella. To get her back,
Elias must choose between the woman he loves and the people who trust him.

[STORY_BIBLE.md](STORY_BIBLE.md) has the full plot, timeline, reveals and both
endings. It contains spoilers.

## People and cars

| Character | Role |
| --- | --- |
| Elias Mercer | Disgraced stunt driver and the player character |
| Isabella Hart | Actress, Elias's partner, missing |
| Nathan Cole | Bartender, recruiter and Elias's best friend |
| Marco De Luca | Rival driver who becomes a friend |
| Chloe Bennett | Technology and intelligence specialist |
| Daniel Reyes | Mechanic and garage owner |
| Sophie Laurent | French intelligence contact |
| Victor Moretti | Businessman behind the network |
| Adrian Cross | London fixer and race organiser |
| Lucien Vasseur | Paris luxury businessman |
| Anton Varga | Leader of the fictional Meridian Front |

The story uses three fictional car marques: **Ashcroft**, **Vettori** and
**Delacroix**. No real car brands or logos are used.

The current browser build uses the three STRADA cars: **Verona Corsa 6S**,
**Verona Falco R** and **Verona Strale 82**.

## Chapters and missions

The campaign has a prologue and three chapters. This table is the design
target.

| Chapter | Missions |
| --- | --- |
| Prologue | PR-01 The Last Stunt |
| 1 — London | L-01 Closing Time; L-02 Nine Drivers; L-03 The Handover; L-04 Garage Rules; L-05 Dockside; L-06 The Long Way Round; L-07 Canary Wharf; L-08 Proof |
| 2 — Paris | PA-01 Crossing; PA-02 Maison Éternelle; PA-03 The List; PA-04 Bridges; PA-05 The Relic; PA-06 The Fall |
| 3 — Italy | IT-01 Arrival; IT-02 The Villa; IT-03 Amalfi Run; IT-04 The Offer; IT-05 The Relic of St Andrews; IT-06A The Sacrifice; IT-06B The Last Drive |

Every mission is described in [MISSION_DESIGN.md](MISSION_DESIGN.md).

## What works now

- **Passo Sera** (the STRADA mountain route, 24 km / 14.9 mi): free drive, time
  trial, road race, garage, cockpit views and photo mode.
- **Project Overdrive main menu:** a `Passo Sera` / `London` switch, keyboard
  and mouse support, and a link to the upstream STRADA repository.
- **London loop (in progress):** open `?map=london` or pick `London` in the
  menu. The loop is about 2.1 miles (3.3 km). It uses the London pack v001
  (Half Light bar front, terraces, street furniture, road paint, Parliament
  frontage and skyline), the building kit v007 with the v008 facade pages
  (replaced at runtime by the v012 facade pages), the v004 street props, the
  v005 shopfront glow and the v006 landmark LOD chains (Elizabeth Tower and
  Tower Bridge), the v009 street-level detail kit, the v009b shop interior
  rooms, the v011 street-life kit and the v012 sky atlas. The loader in
  `game/src/main.js` loads v001, v004, v005, v006, v007, the v012 sky atlas and
  facade pages, v009b interiors and v011 street life; the v007 building runtime
  reads the v009 details.
- **Campaign framework:** mission records for the whole campaign, a dialogue
  and cutscene framework, and a stand-in prologue mission (PR-01) that wraps
  the Passo Sera time trial.
- **London look:** in progress. Textured facades, facade pages, shopfront glow,
  landmark LOD chains, street-level detail, shop interiors and street-life props
  are in the game. The v012 sky atlas and facade pages drive the London
  atmosphere layer: overcast day, dusk and rainy night skies, haze depth, light
  night rain, wet-road rings, road spray and roughness/AO facade response.
  Further London polish is still in the private working tree: the v012
  street-level kit and its runtime module.

Not built yet: Paris and Italy maps, most missions, real character models and
animation, police pursuit, and the full London loop.

## Roadmap

The items below match what is in this repository today.

- [x] Design documents: game, story, characters, missions and technical architecture
- [x] Browser build on the STRADA engine: Passo Sera free drive, time trial, road race, garage, cockpit views and photo mode
- [x] Main menu with the `Passo Sera` / `London` switch
- [x] Campaign framework and the stand-in prologue mission (PR-01)
- [x] First real London assets at the start of the loop: terraces, the Half Light bar front, street furniture, road paint, the Elizabeth Tower, the Parliament frontage and the skyline
- [x] Licence gate for the public tree: [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md)
- [x] London building kit v007 and the v008 facade texture pages, built, checked and imported into the game
- [x] London runtime kits v004 to v007, the v008 facade texture pages and the v006 landmark LOD chains imported into the game
- [x] London street-level detail kit v009, shop interior rooms v009b and street-life kit v011 wired into the game
- [ ] The full London loop and the rest of the London look
- [ ] The Paris map
- [ ] The Italy map
- [ ] The rest of the campaign missions
- [ ] Real character models and animation
- [ ] Police pursuit

## Where the project is going

London is the current focus. Paris is the next city. Italy comes after Paris.
The campaign is a prologue and three chapters. [MISSION_DESIGN.md](MISSION_DESIGN.md)
holds the mission list, the rules and the fail states.

These are design targets. This file gives no dates.

## Project history and engine

The game was first built in Unreal Engine 4.27.2. That work is finished and kept
frozen. It is not part of this repository.

This repository is now a browser build, written in JavaScript with WebGL and
Three.js, built on the open-source **STRADA** engine. The team moved to the
browser because the browser build runs anywhere with no engine install. It also
lets the team work faster on the look and on the story.

## Art, assets and Blender

The art is built in Blender 5.3.1 and exported as GLB for the browser. These
asset kits exist in the project:

| Kit | Note |
| --- | --- |
| London building kit v007 | 11 building variants for the rest of the London loop (stucco bays, mansion blocks, City offices, the Canary Wharf tower base and Docklands sheds), each as LOD0 and LOD1. Built, checked and imported into the game. |
| v008 facade texture pages | 18 seamless pages (6 tiles x basecolour, normal and roughness, 1,024 px) for the v007 building facades. Packed into three runtime pages in the game. |
| Landmark set | The Elizabeth Tower, the Parliament frontage and the skyline from slice v003 are in the public build. The v006 landmark LOD chains (Elizabeth Tower and Tower Bridge, LOD0 to LOD2) are in the game; they derive from 3DMR CC0 models and ambientCG CC0 textures. The wider set from the Unreal era (Admiralty Arch, Nelson's Column, Buckingham Palace and gantries) is frozen and still needs a GLB export. A London Eye silhouette for the loop is not built yet. |
| Character set | The Elias test model (65,194 triangles, 52 bones, 52 face shapes) is built with MPFB2 and CC0 MakeHuman assets. It needs a budget pass before it can be used in crowds. Bella and Nathan are planned, not built. The character model files are not in the public tree because their source licence does not allow sharing. |
| Props kit v004 | 12 street prop variants: two plane trees, railing, fence, bench, blank sign and awning, chimney, sill, cornice and three parked cars. Built, checked and placed in the game. |
| Shop glow kit v005 | 13 shop pieces: lit interior cards, invented-name sign fascias, awnings, doors and pavement spill, with three texture atlases. In the game. |
| Street-level detail kit v009 | 14 variants of narrow and wide shopfronts, entrances and warehouse doors, each as LOD0 and LOD1 (9,395 / 1,206 triangles). Wired into the game. |
| Shop interior rooms v009b | 7 shallow interior rooms for the v009 shopfronts, each as LOD0 and LOD1 (1,456 / 70 triangles), 152 rooms in the placement plan. Wired into the game. |
| Street-life kit v011 | Phone booths, post boxes, cafe sets, planters, bollards and bus stops, built as merged per-chunk LOD meshes and distributed by district across all built street chunks. In the game. |
| Sky atlas v012 | One 2,048 x 1,024 sky atlas with overcast day, dusk and rainy night cells. Resampled from three Poly Haven CC0 HDRIs by our own script. In the game; it replaces the procedural London sky when present. |
| Facade pages v012 | Three 2,048 x 1,024 facade pages (albedo, normal, roughness + AO) in the v008 4 x 2 layout, with the same six tiles and material names. Five tiles come from Poly Haven CC0 texture sets; the glass tile is the original v008 work. In the game; it replaces the v008 pages at runtime. |

The public tree is a subset of the working tree. Some licensed assets cannot be
shared. No paid asset is in the project. The raw AccuCities Unreal source and Mixamo
rigs are not shared. The converted AccuCities TQ3280 NE district GLBs are in
`game/public/london/accucities/` under CC BY-SA 4.0.
[PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) lists the licences and what
is left out.

## How the work is organised

- The studio works in parallel lanes: game code, Blender assets, asset integration and checks, audio and licences, and research.
- Game code changes are checked by CI: relative-link check, tests and build.
- Only checked work goes into this public tree.

## Run it

You need Node.js 22.22 or a newer release.

```sh
cd game
npm install
npm run dev
```

Open the address printed by Vite (normally `http://127.0.0.1:5173/`).

- `http://127.0.0.1:5173/` opens Passo Sera.
- `http://127.0.0.1:5173/?map=london` opens the London loop.
- Pick `London` or `Passo Sera` in the main menu to switch.

Other commands in `game/`:

```sh
npm test        # Node test suite
npm run build   # static site in game/dist/
```

Notes:

- The `< Original STRADA` button in the menu opens the upstream
  [Leonxlnx/Strada](https://github.com/Leonxlnx/Strada) repository on GitHub.
  The untouched STRADA clone is not included in this repository.
- The whole public test suite runs from a clean clone: 86 test files, 558 tests, all pass with `npm test`, and nothing is skipped or missing.
- `game/tools/` holds internal build helpers that the public code does not use.
- This file describes the `public` branch. Release snapshots are the tags in
  the table above.

## Docs

New to the project? Start with [FAQ.md](FAQ.md), then read
[ARCHITECTURE.md](ARCHITECTURE.md), section "First hour with the code".

| File | Contents |
| --- | --- |
| [GAME_DESIGN_DOCUMENT.md](GAME_DESIGN_DOCUMENT.md) | Pillars, driving, garage, races, pursuit, HUD and the vertical slice |
| [STORY_BIBLE.md](STORY_BIBLE.md) | Storyline: premise, chapters, reveals and both endings (spoilers) |
| [CHARACTER_BIBLE.md](CHARACTER_BIBLE.md) | Cast, voices, relationships and visual identity |
| [MISSION_DESIGN.md](MISSION_DESIGN.md) | Mission list, rules and fail states |
| [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) | Technical design |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Repository map, browser build stack, frame loop and the London stage |
| [docs/CURRENT_BUILD.md](docs/CURRENT_BUILD.md) | What works today, how to run and test, and which notes are archive |
| [docs/OPEN_SOURCE_READINESS.md](docs/OPEN_SOURCE_READINESS.md) | Official Codex for Open Source criteria, current evidence, audit status and honest verdict |
| [DEPLOYING.md](DEPLOYING.md) | Vercel project settings and the optional Cloudflare Worker steps |
| [docs/README.md](docs/README.md) | Index of the 47 pipeline notes in `docs/pipeline/` and the gameplay audit, grouped by topic |
| [CONTROLS.md](CONTROLS.md) | Keyboard, gamepad, touch, menu and photo mode controls for the browser build |
| [FAQ.md](FAQ.md) | Common questions about the game, the docs, releases and licences |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to report a bug, run the game and send a pull request |
| [MAINTAINERS.md](MAINTAINERS.md) | Maintainer, role and how to become one |
| [GOVERNANCE.md](GOVERNANCE.md) | Triage labels and release policy |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Contributor Covenant 2.1 |
| [SECURITY.md](SECURITY.md) | How to report a security problem |
| [docs/pipeline/](docs/pipeline/) | Build pipeline and production notes |
| [CHANGELOG.md](CHANGELOG.md) | Releases and internal milestones |
| [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) | Licence gate: every item, credit line and exclusion |
| [ASSETS_LICENCE.md](ASSETS_LICENCE.md) | Asset licence map for the public tree |
| [game/README.md](game/README.md) | Licence boundary for the `game/` folder |

The design documents are targets, not a report of working code. They were
written when Roblox was the first planned platform; the playable build here is
browser-based. For the current build state, read
[docs/CURRENT_BUILD.md](docs/CURRENT_BUILD.md). Old Unreal and Blender notes in
`docs/pipeline/` carry an archive banner and describe past work.

## Research

The engineering research hub in [docs/research/](docs/research/README.md)
records the research, comparisons, experiments and technical decisions behind
the browser build. It states what was measured, on which commit, and what is
still thin or unverified. It is a public work record that needs independent
checking.

## Contributing

Bug reports, docs fixes and small, focused pull requests are welcome. Read
[CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
first. [FAQ.md](FAQ.md) answers common questions. Report security problems as
described in [SECURITY.md](SECURITY.md), not in a public issue.

A change to the story, a character, an ending or the mission list needs the
owner's approval. Open an issue to propose it.

## Credits and licence

- **Project Overdrive code, docs and original assets:** MIT. See [LICENCE](LICENCE).
  This covers the London kits v001 to v011, the v012 atmosphere, facade and
  spray code, and the original glass tile in v012_facades, except the CC0 v006
  landmarks and the CC0 Poly Haven files listed below.
- **STRADA engine, vehicles and world assets:** MIT, © 2026 Leonxlnx and Strada
  contributors. [game/LICENSE](game/LICENSE) covers STRADA-derived files only;
  see [game/README.md](game/README.md). Vehicle models, cockpits, props and
  world assets come from [Strada](https://github.com/Leonxlnx/Strada) at commit
  `49c6e86`.
- **Three.js** (MIT) and **qrcode-generator** (MIT): runtime dependencies.
  Notices are in [game/THREE-LICENSE.txt](game/THREE-LICENSE.txt) and
  [game/QR-LICENSE.txt](game/QR-LICENSE.txt).
- **Inter font** (SIL Open Font License 1.1): © 2016 The Inter Project
  Authors. Licence text is in
  [game/public/fonts/INTER-LICENSE.txt](game/public/fonts/INTER-LICENSE.txt).
- **Music:**
  - "Hypnothis" Kevin MacLeod (incompetech.com), licensed under Creative
    Commons: By Attribution 4.0,
    https://creativecommons.org/licenses/by/4.0/
  - "Water Prelude" Kevin MacLeod (incompetech.com), licensed under Creative
    Commons: By Attribution 4.0,
    https://creativecommons.org/licenses/by/4.0/

  The files keep the legacy STRADA names `Afterglow.mp3` and `Highline.mp3`.
- **London pack v001, runtime kits v004 to v011 and loading plates:** original
  Project Overdrive work made for this project by our own scripts; MIT under
  the root [LICENCE](LICENCE). The v006 landmark LOD chains (Elizabeth Tower
  and Tower Bridge) are CC0 1.0: they derive from 3DMR models 117 and 122 by
  ysimonx (CC0 1.0) and ambientCG textures (CC0 1.0). Courtesy note: footprint
  data © OpenStreetMap contributors (ODbL).
- **Poly Haven files in the v012 sky atlas and facade pages:** CC0 1.0. The
  sky atlas uses three HDRIs (`kloofendal_overcast_puresky`,
  `kloppenheim_01_puresky`, `kloppenheim_07_puresky`) and the facade pages use
  five texture sets (`brick_wall_10`, `yellow_bricks`,
  `seaworn_sandstone_brick`, `painted_plaster_wall`, `painted_worn_brick`)
  from [Poly Haven](https://polyhaven.com). No credit is required; courtesy
  credit to Poly Haven. The v012 glass grid tile is original v008 work under
  the root LICENCE. Source URLs and SHA-256 are in the kit manifests and
  READMEs.
- Raw AccuCities Unreal source files and Mixamo-sourced character files are not
  included. The converted AccuCities TQ3280 NE district blocks are included
  under CC BY-SA 4.0. No paid asset is in the project. See
  [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md).

[PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) lists every third-party
item, its credit line, its licence notice and every item left out on purpose.

## Disclaimer

Project Overdrive is an early work in progress. All people, companies, events
and car marques in the story are fictional. The game is not affiliated with or
endorsed by any real brand, organisation or engine provider.
