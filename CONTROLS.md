# Controls

This page lists the controls of the **browser prototype in `game/`**. They come
from `game/index.html` (loading screen strip), `game/src/input.js` (keyboard and
gamepad) and `game/src/menu.js` (photo mode). If the code and this page
disagree, the code is right.

[GAME_DESIGN_DOCUMENT.md](GAME_DESIGN_DOCUMENT.md), section 16, holds a
different table. That table is a design target for the planned campaign, not
the current build. For example, the design target gives `C` as look back; in the
browser build, `C` changes the camera and `Q` / `E` / `B` look around.

## Driving (keyboard)

| Action | Keys |
| --- | --- |
| Throttle | `W` or `Up` |
| Brake and reverse | `S` or `Down` |
| Steer | `A` / `D` or `Left` / `Right` |
| Handbrake | `Space` |
| Gear down, gear up (manual gearbox only) | `Z`, `X` |
| Look left, look right, look behind | `Q`, `E`, `B` |
| Cycle camera view | `C` |
| Reset the car on the road | `R` |
| Cruise (autopilot) | `V` |
| Sound on or off | `M` |
| Next music track | `N` |
| Show or hide the HUD | `H` |
| Fullscreen | `F` |
| Photo mode | `P` |
| Pause menu | `Esc` |

## Driving (gamepad)

Use a gamepad in standard mapping. The stick dead zone is 0.098.

| Action | Control |
| --- | --- |
| Throttle | Right trigger |
| Brake and reverse | Left trigger |
| Steer | Left stick |
| Look left and right | Right stick, left and right |
| Look behind | Right stick up, or right bumper when the manual gearbox is off |
| Handbrake | `A` |
| Recover the car | `X` |
| Cycle camera view | `Y` |
| Gear down, gear up (manual gearbox only) | Left bumper, right bumper |
| Cruise | Left stick press |
| Photo mode | Back / View |
| Pause menu | `Start` / `Menu` |
| Back in a menu | `B` |

## Touch

Phones and tablets use on-screen controls. Touch settings in the menu change
the steering style (slider or buttons), reach, button size, contrast and the
pedal side.

## Menus

Use the pointer, the arrow keys with `Enter`, or the gamepad. The `+` and `-`
keys (and the numpad plus and minus keys) adjust values on menu rows.

## Photo mode

Press `P` to open photo mode. It freezes the simulation.

| Action | Control |
| --- | --- |
| Orbit the camera | Drag with the pointer, or `Left` / `Right` |
| Zoom | Mouse wheel, or `+` / `-` |
| Change camera pitch | `Up` / `Down` |
| Change the view (3 exterior, 4 cabin) | `C` |
| Aperture (Deep focus, ƒ/2.8, ƒ/1.4) | `F`, or left bumper |
| Focus distance | `G`, or right bumper. The button shows only when an aperture is set. |
| Save a PNG | `Enter`, `Space`, or the save button |
| Close photo mode | `P` or `Esc` |

Photo mode saves a PNG to your device. It does not upload the image.

## Source notes

- Keyboard and gamepad maps: `game/src/input.js`.
- Photo mode keys: `game/src/menu.js` (the photo page and `key()`), the
  aperture and focus lists in `game/src/lens.js` and
  `game/src/photo-views.js`, and `docs/pipeline/STRADA_WEB_VEHICLES.md`,
  section 4.3.
- Camera, look and cruise details: `docs/pipeline/STRADA_WEB_ARCHITECTURE.md`
  (Input and feedback) and `docs/pipeline/STRADA_WEB_VEHICLES.md`.
- Loading screen strip: `game/index.html`.
