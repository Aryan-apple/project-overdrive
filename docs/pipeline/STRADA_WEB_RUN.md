# STRADA web run — local setup handover (Stage 2, 3, 4)

Date: 2026-12-21. Author: Freebuff (Buffy). Status: the original game runs from localhost in Chrome.

This is the first step of the browser-first direction for Project Overdrive. The Unreal project and the London map are not touched.

## Where things are

| Path | What it is |
| --- | --- |
| `original` | Fresh clone of `https://github.com/Leonxlnx/Strada`, commit `49c6e86`. Read-only. Do not edit. |
| `game` | Working copy of `original`. Has its own git. Branch `overdrive`. All our changes go here. |
| `tools/chrome` | Portable Google Chrome for Testing 159.0.8154.112 (free, no install, used for the check). |
| `screenshots` | 18 PNG screenshots + `report.json` from the check run. |
| `scratch/strada_web` | Logs (`verify.log`) and 960 px JPG previews (`small\`). |
| `game/tools/verify-overdrive.mjs` | Our check script (only file we added to `game`). |

`game` has the git remote `upstream` = GitHub Strada. We did not push and did not deploy anything.

The older read-only clone at `scratch/strada` is the same commit. It was not used for the run.

## Stack found

| Part | What it is |
| --- | --- |
| Language | Plain JavaScript (ES modules), no TypeScript. 172 files in `src/`. |
| 3D engine | Three.js `0.180.0` (WebGL 2). |
| Build tool | Vite `7.3.8` (dev server + `dist/` build, esbuild 0.28.2 inside). |
| Physics / driving | Own code, no physics library. `src/drive.js` fixed step 1/120 s, `chassis.js` (tyres, suspension, gearbox), `contact.js` (crash, damage), `race.js`, `traffic.js`, `damage-core.js`. |
| Terrain | Own code. `src/route.js` defines the 24 km road. Landscape packets stream through web workers (`src/scatter-worker.js`, `src/damage-worker.js`). |
| Audio | Web Audio API with AudioWorklet. Real-time synthesizers in `src/engine.js`, `sonic-*.js` (engine, tyres, wind, rain, traffic, impacts) + `src/audio.js`. Two music tracks (mp3): Afterglow, Highline. |
| Other libraries | `qrcode-generator` 2.0.4 (QR codes for private drive). Dev: `linkedom`, `playwright` 1.66.0 (tests). |
| Backend / server code | Optional only. `server/index.js` is a Cloudflare Worker (same-origin relay for 2-player "private drive") with a D1 SQL database (`server/drizzle/0000_private_drive.sql`). Solo play, time trial and road race need no server, no account and no network. The page made 0 external requests in the check. |
| Assets | `public/` 90 MB: `models` 32 MB, `surface` 48 MB, `sound` 6.6 MB, `plates` 3.6 MB. `art/` 54 MB of editable Blender files (not needed to run). |

This is the author's own game "STRADA · Passo Sera". One 24 km road, 6 regions, 3 cars (Verona Corsa 6S, Falco R, Strale 82), free drive, time trial, 5 AI rivals in a road race.

## Node version

- README asks for Node.js 22.22 or a compatible recent version.
- This PC has Node `v26.15.0` and npm `11.21.3` (git 2.56.0). It works with the project.
- No Node version manager (nvm, fnm, volta) is installed. Not needed so far.

## Install and run commands

Run these in Git Bash from `game`:

```sh
cd /e/PROJECT_OVERDRIVE_WEB/game
npm ci                 # install packages (38 packages, ~30 s)
npm run dev            # Vite dev server on http://127.0.0.1:5173/
```

Open `http://127.0.0.1:5173/` in Chrome. Wait for the loading gallery to close, then press W (or Esc for the menu).

Other commands that work:

```sh
npm run build          # static site in dist/ (92 MB), works, exit 0
npm run preview        # serve dist/ on 127.0.0.1:4173
npm run portable       # build + single-file play/Strada.html
```

Run our check (needs the dev server on 127.0.0.1:5173):

```sh
cd /e/PROJECT_OVERDRIVE_WEB/game
node tools/verify-overdrive.mjs      # writes screenshots/*.png + report.json
```

The script uses the portable Chrome in `tools/chrome`. To use another Chrome, set `CHROME=<path to chrome.exe>`. To check another URL, set `URL=...`.

Note: the dev server from this session may still be running on port 5173. If the port is busy, start it again with `npm run dev -- --port 5174 --strictPort`.

## What was checked (2026-12-21, Chrome for Testing 159, 1440x810, this PC)

Hardware: AMD Radeon Pro 5300M through ANGLE / Direct3D 11, WebGL 2.0. 12 CPU threads.

| Check | Result |
| --- | --- |
| First load from localhost (dev server) | OK, 13.5 s. 250 requests, ~86.6 MB. |
| Start view (Lago di Sera, parked) | OK. 132 draw calls, 767k triangles. |
| Pause menu, Settings, Route map | OK. |
| Road race | OK. 6 cars (player + 5 rivals), starts on throttle. At 122 m: 110 km/h, 3rd gear, 4th of 6, timer running. 211 draw calls, 1.15M triangles. |
| Race pause + Standings | OK, shows 4 / 6. |
| Free drive with cruise (V) | OK. 60 fps measured (327 frames, median 16.7 ms, 95% 17.2 ms, 0 stalls), 94 km/h at 266 m. HUD on. |
| Route menu: start at all 6 sections | OK. Lago di Sera, Bosco Verde, San Luca, Val di Rocca, Passo delle Aquile, Costa d'Oro all load and draw. |
| Photo mode | OK, orbit view and photo controls show. |
| Garage (all 3 cars) | OK. Corsa 6S, Falco R, Strale 82 all load after switching. |
| Console errors | 0. |
| Page errors | 0. |
| Failed requests (HTTP 4xx/5xx, network) | 0. |
| Console warnings | 0. |
| External requests | 0. |

Graphics look complete and are not changed in any way: wet road with reflections, puddles, guardrails, yellow chevrons, rocks, ferns, trees, villages, tunnel, sky and haze, cars with paint, wheels, lights, spoiler and interior.

## Screenshots (`screenshots`)

| File | Shows |
| --- | --- |
| `01_start_lago_di_sera.png` | Start view at Lago di Sera |
| `02_menu_pause.png` | Pause menu |
| `03_menu_settings.png` | Settings page |
| `04_menu_road_race.png` | Road race start page |
| `05_race_running.png` | Road race, player at speed |
| `06_race_pause.png` | Pause during race (rivals behind) |
| `07_race_standings.png` | Standings |
| `08_free_drive_cruise.png` | Free drive on cruise |
| `09_bosco_verde.png` | Bosco Verde (old forest) |
| `10_san_luca.png` | San Luca (villages) |
| `11_val_di_rocca.png` | Val di Rocca (upper valley) |
| `12_passo_delle_aquile.png` | Passo delle Aquile (mountain pass) |
| `13_costa_d_oro.png` | Costa d'Oro (sunset coast) |
| `14_menu_route.png` | Route map page |
| `15_photo_mode.png` | Photo mode |
| `16_garage_verona_corsa_6s.png` | Garage: Corsa 6S |
| `17_garage_verona_falco_r.png` | Garage: Falco R |
| `18_garage_verona_strale_82.png` | Garage: Strale 82 |

`report.json` has the raw numbers (load time, GPU, fps, state at each step, error lists).

## Problems and blockers

1. **Google Chrome is not installed on this PC.** There is no `chrome.exe` in Program Files, LocalAppData or the registry. Installed browsers: Brave, Microsoft Edge, and Playwright Chromium. The check ran in Google Chrome for Testing 159 (the official free test build of Chrome, same engine) from `tools\chrome`. For normal play, Aryan can open `http://127.0.0.1:5173/` in Brave or Edge, or install Chrome (free). No admin rights were used and no system settings were changed.
2. **npm warns about one install script.** npm 11 blocks `esbuild@0.28.2` postinstall by default. Dev server, build and the check all work anyway. No action needed.
3. **Large bundle warning.** `npm run build` warns that the JS chunk is 1.87 MB (617 kB gzip). It is a warning, not an error.
4. **Audio was not heard.** The check runs headless and muted (AudioContext was not readable from the page). The audio code and the two mp3 tracks are present, but sound output is not verified. Aryan should press W in a normal Chrome window and listen.
5. **Not checked yet:** gamepad, touch layout, phone sizes, Photo mode "Save photo" download, fullscreen, time trial finish, car damage and repair, and the 2-player "private drive" (needs the Cloudflare Worker + D1, not deployed, per the rules). The author's own tests `npm test`, `node tools/drive-check.mjs`, `check-interface.mjs`, `check-duo.mjs` were not run.
6. **Disk:** `original` 289 MB, `game` ~300 MB plus 92 MB `dist/`, Chrome for Testing ~0.5 GB. E: has 84 GB free.

## What we need from Aryan

- Confirm the engine direction is final, and confirm we can start Stage 5 (first Overdrive changes) in `game`.
- If you want a normal Chrome install for daily use, say so (free download, may need an admin prompt).
- Tell us if the old Unreal repo files in `UnrealProject/_REPO` (Stage 6/7 STRADA Unreal edits from 2026-12-21) should stay as they are. They are untouched and not delivered to the Unreal map.
