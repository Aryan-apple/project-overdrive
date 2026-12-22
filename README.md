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

## Download and play

Take the release zip from the [v0.1.0 release](https://github.com/Aryan-apple/project-overdrive/releases/tag/v0.1.0):
[project-overdrive-v0.1.0.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.1.0/project-overdrive-v0.1.0.zip).
It holds the `game/` folder and the root files a player needs. There is no
installer: you run it from the unzipped folder with Node.js.

1. Unzip the file.
2. Open a terminal in the `game` folder.
3. Run the two commands below.
4. Open the address printed by Vite (normally `http://127.0.0.1:5173/`).

```sh
cd game
npm install
npm run dev
```

You need Node.js 22.22 or a newer release. See [Run it](#run-it) for the other
addresses and commands.

## Contents

- [Download and play](#download-and-play)
- [The story](#the-story)
- [People and cars](#people-and-cars)
- [Chapters and missions](#chapters-and-missions)
- [What works now](#what-works-now)
- [Run it](#run-it)
- [Docs](#docs)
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
  and mouse support, and a link to the original STRADA game.
- **London loop (in progress):** open `?map=london` or pick `London` in the
  menu. The loop is about 2.1 miles. The start of the loop uses the first real
  London assets: terraces, the Half Light bar front, street lamps and furniture,
  road paint, the Elizabeth Tower, the Parliament frontage and the skyline. The
  rest of the loop uses grey-box blocks.
- **Campaign framework:** mission records for the whole campaign, a dialogue
  and cutscene framework, and a stand-in prologue mission (PR-01) that wraps
  the Passo Sera time trial.
- **London look:** in progress. Textured facades and lamp pools are in this
  snapshot. Shopfront glow, street life and further London work are not all in
  this snapshot.

Not built yet: Paris and Italy maps, most missions, real character models and
animation, police pursuit, and the full London loop.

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

- The `< Original STRADA` button in the menu opens `./original/`. The untouched
  STRADA clone is not included in this repository. To use that button, clone
  [Leonxlnx/Strada](https://github.com/Leonxlnx/Strada) at commit `49c6e86`
  into a folder named `original` next to `game/`.
- `game/tools/` is not included, so npm scripts that call it (such as
  `npm run portable`) do not work in this copy.
- This snapshot is the committed game repository at `overdrive` commit
  `2f4421c`. Uncommitted work-in-progress changes are not included.

## Docs

| File | Contents |
| --- | --- |
| [GAME_DESIGN_DOCUMENT.md](GAME_DESIGN_DOCUMENT.md) | Pillars, driving, garage, races, pursuit, HUD and the vertical slice |
| [STORY_BIBLE.md](STORY_BIBLE.md) | Storyline: premise, chapters, reveals and both endings (spoilers) |
| [CHARACTER_BIBLE.md](CHARACTER_BIBLE.md) | Cast, voices, relationships and visual identity |
| [MISSION_DESIGN.md](MISSION_DESIGN.md) | Mission list, rules and fail states |
| [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) | Technical design |
| [docs/pipeline/](docs/pipeline/) | Build pipeline and production notes |
| [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) | Licence gate: every item, credit line and exclusion |

The design documents are targets, not a report of working code. They were
written when Roblox was the first planned platform; the playable build here is
browser-based. A few links inside the documents point to internal studio files
(for example `ROADMAP.md` and `AGENTS.md`) that are not part of this public
copy.

## Credits and licence

- **Project Overdrive code and docs:** MIT. See [LICENCE](LICENCE).
- **STRADA engine, vehicles and world assets:** MIT, © 2026 Leonxlnx and Strada
  contributors. See [game/LICENSE](game/LICENSE). Vehicle models, cockpits,
  props and world assets come from
  [Strada](https://github.com/Leonxlnx/Strada) at commit `49c6e86`.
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
- **London pack v001 and loading plates:** original Project Overdrive work.
- Items that are not cleared for publication (such as the AccuCities sample
  and Mixamo-sourced character files) are not included. See
  [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md).

[PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) lists every third-party
item, its credit line, its licence notice and every item left out on purpose.

## Disclaimer

Project Overdrive is an early work in progress. All people, companies, events
and car marques in the story are fictional. The game is not affiliated with or
endorsed by any real brand, organisation or engine provider.
