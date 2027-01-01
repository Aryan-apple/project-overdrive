# Deploying Project Overdrive

## Live site on Vercel

The live prototype is at
[https://project-overdrivebeta.vercel.app/](https://project-overdrivebeta.vercel.app/).
Add `?map=london` to open the London loop.

Use these Vercel project settings:

| Setting | Value |
| --- | --- |
| Git branch | `public` |
| Project root | `game/` |
| Build command | `npm run build` |
| Output folder | `dist` (`game/dist` from the repository root) |

The build needs Node.js 22.22 or newer. The game is a static site. Solo play
needs no server, database or environment variables. The deploy serves the
files in `game/dist/`, including `THIRD_PARTY_NOTICES.md`.

The `public` branch is the source of the live site. A release zip is a fixed
snapshot and is not the deploy source.

## Optional two-seat private drive Worker

The two-seat private drive relay in `game/server/` is optional. It is a
Cloudflare Worker with a D1 database. The live site does not need it for solo
play. See [game/server/README.md](game/server/README.md) for the setup steps.
