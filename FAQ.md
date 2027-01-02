# Frequently asked questions

## What is Project Overdrive?

A story-driven racing game that runs in the browser with WebGL and Three.js. It
is built on the open-source STRADA engine by Leonxlnx and Strada contributors
(MIT). The story follows Elias Mercer, a disgraced stunt driver, through London,
Paris and Italy. See [STORY_BIBLE.md](STORY_BIBLE.md) for the full plot
(spoilers).

## Is the game finished?

No. It is an early prototype. This is what works today:

- **Passo Sera**, the STRADA mountain route (24 km / 14.9 mi): free drive, time
  trial, road race, garage, cockpit views and photo mode.
- **The Project Overdrive main menu** with a `Passo Sera` / `London` switch.
- **The London loop, in progress.** The first assets and the start of the loop
  work. The full loop is not finished.
- **The campaign framework** and a stand-in prologue mission (PR-01).

Not built yet: the Paris and Italy maps, most campaign missions, real character
models and animation, police pursuit, and the full London loop. See
[README.md](README.md) and [CHANGELOG.md](CHANGELOG.md).

## How do I play it?

Open [https://project-overdrivebeta.vercel.app/](https://project-overdrivebeta.vercel.app/)
in a browser with WebGL 2. Add `?map=london` to the address, or pick `London`
in the main menu, to open the London loop.

To run it on your own machine you need Node.js 22.22 or newer:

```sh
git clone https://github.com/Aryan-apple/project-overdrive.git
cd project-overdrive/game
npm install
npm run dev
```

## Is it free?

Yes. Project Overdrive code and docs are MIT licensed. The prototype has no
paid features, no ads and no purchases. No paid asset is in the project. The
raw AccuCities Unreal source and Mixamo rigs are not shared; the converted
AccuCities TQ3280 NE district GLBs are published under CC BY-SA 4.0.

## Why do the design documents talk about Roblox and Unreal?

The design documents were written when Roblox was the first planned platform.
The project then moved to Unreal Engine 4.27.2, and then to a browser build on
STRADA. The five design documents are kept as the story and design target. They
are not a report of the browser code. The browser build is what you can play.

## How do I switch between Passo Sera and London?

Use the `Passo Sera` / `London` switch in the main menu, or open the page with
`?map=london` in the address.

## Which controls does the browser build use?

[CONTROLS.md](CONTROLS.md) lists the keyboard, gamepad, touch, menu and photo
mode controls for the current build. The controls table in
[GAME_DESIGN_DOCUMENT.md](GAME_DESIGN_DOCUMENT.md), section 16, is the design
target and uses some different keys.

## Why are there no character models?

The character model files are free to use, but their licence forbids sharing
the files, so they stay out of this repository. The game uses stand-in figures. The folder
`game/src/campaign/data/characters/` explains how to drop in a model of your
own. See [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md).

## What is left out of this repository?

The public tree is a subset of the working tree. It leaves out `game/tools/`,
the original STRADA clone, the Unreal project, character model files, source
Blender files, brand marks and some third-party assets.
[PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) lists each item and the
reason.

## Does `npm test` work in this copy?

Yes. From `game/`, run `npm test`. The whole suite runs from a clean clone with
nothing skipped: 86 test files, 558 tests, all pass on Node.js 22.22 and newer.
`game/tools/` holds internal build helpers that the public code does not use.

## What is in the release zips?

The releases page has eight zips for `v0.1.0` to `v0.1.3`, `v0.2.0`, `v0.2.1`,
`v0.2.2` and `v0.2.3`. The newest zip is
[project-overdrive-v0.2.3.zip](https://github.com/Aryan-apple/project-overdrive/releases/download/v0.2.3/project-overdrive-v0.2.3.zip).
Each zip is the public tree at its tag. The `v0.2.3` zip (2027-01-01) includes
the open-source readiness record, maintainer and governance records, the
current build guide and the London loading text.

## Can I use the code and assets?

- **Project Overdrive code, docs and original assets:** MIT. Keep the notice in
  [LICENCE](LICENCE). This covers the London kits v001 to v011 except the CC0
  v006 landmarks.
- **STRADA engine, vehicles and world data:** MIT, © 2026 Leonxlnx and Strada
  contributors. [game/LICENSE](game/LICENSE) covers STRADA-derived files only;
  see [game/README.md](game/README.md). Keep that notice and the credit line in
  [README.md](README.md).
- **Music:** "Hypnothis" and "Water Prelude" by Kevin MacLeod are CC BY 4.0.
  You must keep the credit lines in
  [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md), section 4, where the music
  is used.
- **Other third-party items:** each keeps its own licence. See
  [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md).

The story uses fictional car marques: Ashcroft, Vettori and Delacroix. The
current prototype uses the three STRADA cars: Verona Corsa 6S, Verona Falco R
and Verona Strale 82. No real car brand or logo is used.

## Is there multiplayer?

The prototype is single player. Solo play needs no server, no account and no
network. An optional two-seat "private drive" relay is in `game/server/`
(a Cloudflare Worker with a D1 database). It is not deployed by this repository.

## Does the game collect data about me?

The game code has no accounts and no analytics. Settings and best times are
saved in your browser's `localStorage`.

## Can I contribute?

Yes. Read [CONTRIBUTING.md](CONTRIBUTING.md) and
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). For a change to the story, a
character, an ending or the mission list, open an issue first: the project owner
must approve canon changes. For a security problem, follow
[SECURITY.md](SECURITY.md).
