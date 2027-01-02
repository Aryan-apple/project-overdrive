# Current build

This file tells a new contributor what the browser game is today. The five
design documents at the repository root are design targets. They are not a
report of working code.

## Stack

- Browser game in plain JavaScript (ES modules).
- Three.js 0.180, WebGL 2 and Vite 7.3.8 (build tool).
- Node.js 22.22 or newer.
- No UI framework and no TypeScript.
- Solo play needs no server, database or environment variables. The optional
  two-seat drive Worker in `game/server/` is not needed for solo play.
- There is no ESLint or Prettier config yet. Formatting and linting are manual.
  Do not claim that a lint or format command exists.

## Maps

| Map | How to open it | What is there |
| --- | --- | --- |
| Passo Sera | Default, `/` | 24 km STRADA route. Free drive, time trial, road race, garage, cockpit views and photo mode. |
| London loop | `?map=london`, or pick `London` in the menu | About 3.3 km closed loop in 6 sectors. Loads London kits v001, v004, v005, v006 landmark LODs, v007 with the v008 facade pages (swapped at runtime for the v012 facade pages), v009 street detail, v009b shop interiors and v011 street life. It also loads the v012 sky atlas and the London atmosphere layer: day, dusk and night sky, urban haze, light night rain, continuous road rings and road spray. |

## Run and test

From the repository root:

```sh
cd game
npm ci
npm run dev
```

- Open `http://127.0.0.1:5173/` for Passo Sera.
- Open `http://127.0.0.1:5173/?map=london` for London.
- Run the Node test suite with `npm test` in `game/`. There are 86 test files,
  558 tests. The suite runs from a clean clone with nothing skipped.
- Build the static site with `npm run build` in `game/`. The output folder is
  `game/dist/`.
- CI runs the relative-link check, `npm ci`, `npm test` and `npm run build`.
- Vercel settings are in [DEPLOYING.md](../DEPLOYING.md).
- Optional Cloudflare Worker steps are in
  [game/server/README.md](../game/server/README.md).

## What is real today

- Passo Sera free drive, time trial, road race, garage, cockpit views and photo
  mode work in the browser build.
- The main menu has the `Passo Sera` / `London` switch, settings, controls and
  the Credits & licences screen. The `Original STRADA` button opens the upstream
  [Leonxlnx/Strada](https://github.com/Leonxlnx/Strada) repository on GitHub.
- The London loop loads and can be driven. It uses the London packages listed
  above. The loading screen shows London text on `?map=london`, including the
  ready message `Ready in London` and the London loop sector names. The loading
  plate images are the existing Project Overdrive plates.
- The campaign framework and the stand-in prologue mission (PR-01) exist. PR-01
  wraps the Passo Sera time trial.
- The test suite runs 86 files in Node. CI checks links, tests and the build.
- The licence records are in [PUBLIC_REPO_LICENCES.md](../PUBLIC_REPO_LICENCES.md)
  and [ASSETS_LICENCE.md](../ASSETS_LICENCE.md).

## What is prototype or not built

- The campaign is a framework with a stand-in prologue. Most missions are not
  built.
- Paris and Italy maps are not built.
- Real character models and animation are not in the public game.
- Police pursuit is not built.
- The full London loop look is in progress. The v009 street-level detail kit,
  the v009b shop interior rooms and the v011 street-life kit are wired into the
  London build across all built street chunks, with per-district furniture mix,
  lamp spacing and warm/cool balance. The v012 sky atlas and facade pages are
  wired into the London build with the atmosphere, facade and spray modules
  (`london-atmosphere.js`, `london-facades.js`, `london-spray.js`). The v012
  street-level kit stays in the private working tree.
- The loading plate photos are Passo Sera scenery. On `?map=london` the caption
  text names London loop sectors so the screen does not show Passo Sera names.
- The Unreal Engine 4.27.2 project is frozen and is not in this repository.

## Note folders and archive notes

- `docs/pipeline/` holds 48 production notes and one gameplay audit. Some notes
  describe the frozen Unreal and Blender phase. Each of those notes starts with
  an **Archive** banner: it describes past work and is not a current build
  instruction. The files stay in place so existing links do not break.
- `docs/pipeline/audit/GAMEPLAY_AUDIT.md` is a past gameplay audit.
- `docs/audits/OPEN_SOURCE_AUDIT_2027-01-01.md` is a snapshot audit from
  2027-01-01. Later fixes are recorded in git history and `CHANGELOG.md`.
- The design documents at the root were written for Roblox and later Unreal.
  Read them as targets for the full game, not as current build instructions.
