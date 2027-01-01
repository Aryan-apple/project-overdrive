# Open source audit — 2027-01-01

> Snapshot note: This report records the public repository on 2027-01-01. Later
> commits fixed some findings. The findings, severities and proposed fixes are
> kept as written for the audit date.

I finished the read-only audit of the public repo, the release zips, the git
history and the live beta. I changed no repo file, saved no report, and cleaned
up all temporary files. The `public` worktree was clean.

## What I checked and saw

- Repo: `Aryan-apple/project-overdrive`, default branch `public`, public, MIT
  detected, 1 branch, 28 commits, 1 contributor, created 2026-12-22, last push
  2027-01-01. 1 star, 0 forks, 0 watchers, 0 issues, 0 pull requests, 0 GitHub
  Actions workflows, 0 rulesets, branch `public` not protected. 610 tracked
  files. Tags: `v0.1.0` to `v0.2.0`. Releases: `v0.1.0` to `v0.1.3`, all
  published 2026-12-22; no GitHub release for `v0.2.0`.
- Fresh export of `public`: `npm ci` works. `npm run build` works. It produced
  `index-BF8I6fdd.js` and `index-DKEVeHUU.css`, the same files the live site
  serves. So the live site matches the current `public` source.
- Tests on the fresh export: 82 files, 522 tests, 519 pass, 3 fail. `npm test`
  exits with code 1.
- Live beta: Passo Sera reached the main menu with 0 console errors, 0 failed
  requests and 0 HTTP 4xx responses. London (`?map=london`) reached the menu in
  about 20 seconds in headless software WebGL, also with 0 errors or 404s. I
  did not play either map.
- Secrets and keys: no API keys, tokens, private keys or `.env` files in tracked
  files or public git history. `npm audit --omit=dev`: 0 vulnerabilities.
  `npm audit` full: 3 high vulnerabilities in a dev dependency.
- Upstream `Leonxlnx/Strada`: MIT, commit `49c6e86` exists, licence text matches
  `game/LICENSE`.
- Counts in docs: 202 JS modules, 4 CSS files, 82 tests, 47 pipeline notes plus
  1 audit, 610 files. These match.

## Problems found

### 1. `npm test` fails on a fresh clone — High

- **Location:** `game/tests/coach-lod.test.js:7`,
  `game/tests/london-interiors.test.js:9`, `game/tests/private-room.test.js:5`
  import from `game/tools/`, which is not published.
- **Why it matters:** The main verification command exits 1. A contributor or
  reviewer cannot get a green run. `PUBLIC_REPO_LICENCES.md`, section 3, also
  says "`npm test` ... do not use `tools/`", which is false. The README admits
  the 3 failures, but the suite still fails.
- **Proposed fix:** Publish the 3 small MIT helper modules under `game/tools/`
  (keep the tests), or rewrite the 3 tests to be self-contained, or remove
  those 3 test files from the public copy and update all counts (82 -> 79).
  Also remove the 4 dead scripts in `game/package.json` (`portable`,
  `verify:portable`, `verify:route`, `verify:shaders`) or mark them private-only.
- **Verify:** In a fresh clone: `cd game && npm ci && npm test` must exit 0.

### 2. Release zips are not the documented tree — High

- **Location:** `README.md:52-53` says each zip is "the public tree at its tag:
  the docs, the changelog, the licence gate and the `game/` folder". The
  `v0.1.0` row at line 62 also promises the design documents.
- **What I found:** I opened `project-overdrive-v0.1.3.zip` (378 files) and
  `project-overdrive-v0.1.0.zip`. `v0.1.3` contains only `README.md`,
  `CHANGELOG.md`, `LICENCE`, `PUBLIC_REPO_LICENCES.md` and `game/`. The tag
  tree has 423 files and includes `STORY_BIBLE.md`, `GAME_DESIGN_DOCUMENT.md`,
  `CHARACTER_BIBLE.md`, `MISSION_DESIGN.md`, `TECHNICAL_ARCHITECTURE.md` and
  `docs/`. `v0.1.0` also lacks `CHANGELOG.md` and all design docs. The `v0.1.3`
  zip's own README points the download link to `v0.1.0`.
- **Why it matters:** The release record is false. Downloaders do not get the
  docs the release notes promise. Programme review can see the mismatch.
- **Proposed fix:** Build each zip with `git archive` from its tag so it matches
  the tag. Then update the Releases table text. Add a `v0.2.0` release and zip,
  or state clearly that no current release exists.
- **Verify:** `unzip -Z1` each asset must show the root design docs and
  `docs/pipeline/`. Compare file counts with
  `git ls-tree -r --name-only <tag>`.

### 3. The deployed game has no music attribution — High

- **Location:** `game/public/sound/Afterglow.mp3` ("Hypnothis") and
  `Highline.mp3` ("Water Prelude"), Kevin MacLeod, CC BY 4.0.
  `PUBLIC_REPO_LICENCES.md`, section 4, says to copy the credit lines "where
  the music is used". `game/CREDITS.md` holds them at the repo root of `game/`,
  but Vite does not copy it to `dist/`.
- **What I found:** Live bundle `index-BF8I6fdd.js` contains no "MacLeod",
  "incompetech", "Hypnothis", "Water Prelude" or "CC BY". `game/src/` has no
  credits screen. Live `/CREDITS.md` returns 404. `dist/` has no `CREDITS.md`
  or `README.md`.
- **Why it matters:** CC BY 4.0 needs attribution when the work is distributed.
  The live site distributes both tracks without the credit. This is a licence
  compliance gap.
- **Proposed fix:** Add a Credits/Licences screen in the menu with both required
  credit lines and links. Copy a `THIRD_PARTY_NOTICES.md` (or `CREDITS.md`) into
  `game/public/` so it ships in `dist/` and is reachable from the live site.
- **Verify:** Rebuild; grep `dist/` for "Kevin MacLeod", "Hypnothis",
  "Water Prelude" and "incompetech"; open the menu credits page on the live
  build.

### 4. Asset licence ownership is unclear — High

- **Location:** root `LICENCE` (MIT, "Project Overdrive contributors"),
  `game/LICENSE` (MIT, "Leonxlnx and Strada contributors"), `README.md`
  "Credits and licence", `PUBLIC_REPO_LICENCES.md` sections 1 and 2,
  `game/CREDITS.md:1-3`.
- **Why it matters:** `game/LICENSE` sits at the top of `game/` and can be read
  as covering everything below it. That includes Overdrive London assets, the
  CC BY 4.0 music and the OFL font. `game/CREDITS.md` still says "Partial
  third-party asset inventory" and "items marked to check still need a source
  and licence review before release", while `PUBLIC_REPO_LICENCES.md` says the
  tree is cleared. There is no separate asset licence or notice file that maps
  each folder to its licence. MIT on code does not make third-party assets MIT.
- **Proposed fix:** Add `ASSETS_LICENCE.md` or `NOTICE` with one row per asset
  folder/file and its licence. Add short licence notices beside the music
  (CC BY 4.0) and London packs (original MIT; v006 CC0). Rewrite `game/LICENSE`
  or add `game/README.md` to state that it covers STRADA-derived files only,
  not the whole `game/` folder. Reconcile `game/CREDITS.md` with
  `PUBLIC_REPO_LICENCES.md`.
- **Verify:** Every folder under `game/public/` has an explicit licence row or
  file. No doc says "to check" for files that are published.

### 5. Documentation contradicts itself on paid assets and tests — Medium

- **Location:** `README.md`, "Art, assets and Blender" says "Some bought or
  licensed assets cannot be shared." `FAQ.md`, "Is it free?", says "The project
  also uses no paid assets."
- **Why it matters:** One of these statements is wrong. Contributors cannot
  trust the licence record.
- **Proposed fix:** Check whether any asset was bought. Change one statement. If
  the Fab/AccuCities item was a free sample, say "licensed" not "bought".
- **Verify:** Read both statements; they must agree with
  `PUBLIC_REPO_LICENCES.md` section 3.

### 6. No CI and no enforced quality gate — Medium

- **Location:** repo root (no `.github/workflows/`), GitHub API reports 0
  workflows and 0 workflow runs. `README.md` "How the work is organised" claims
  "Every change is checked against the tests and a performance gate before it
  counts as done." Branch `public` is not protected.
- **Why it matters:** Nothing proves the claim. PRs or pushes can break the
  build with no check. The programme weighs active maintenance and verification.
- **Proposed fix:** Add one workflow: `npm ci`, `npm test`, `npm run build`,
  plus a docs relative-link check. Run it on push and pull requests. Protect
  `public` and require the check. Fix finding 1 first, or the workflow will be
  red.
- **Verify:** A workflow run appears on GitHub and passes. Direct push to
  `public` is blocked or reported.

### 7. README download steps are wrong — Medium

- **Location:** `README.md`, "Download and play", steps 2-3 and the code block:
  step 2 says "Open a terminal in the `game` folder", then step 3 runs `cd game`.
- **Why it matters:** If the terminal is already in `game/`, `cd game` fails. I
  confirmed the zip extracts `game/` at the root, so the correct start point is
  the unzipped root.
- **Proposed fix:** Change step 2 to "Open a terminal in the unzipped folder",
  or remove `cd game` from the block. Fix the same wording in `CONTRIBUTING.md`
  and `FAQ.md` if needed. Rebuild the zips after the README fix.
- **Verify:** Unzip on a clean machine, follow the steps word for word, and the
  dev server starts.

### 8. Private handle and personal data leaked in the public repo — Medium

- **Location:** `CONTRIBUTING.md:104` contains a private handle and surname in
  its own scan command. The command excludes `CONTRIBUTING.md`, so it cannot
  catch itself. Public commit `6e2899e` is authored and committed with a
  personal email address. Earlier public commits contain an old local folder
  path (later removed by commit `1135bd9`, but still in history).
  `PUBLIC_REPO_LICENCES.md`, section 5, claims "email addresses: 0 hits".
- **Why it matters:** The repo's own rule forbids personal email addresses and
  local paths. The public record exposes a personal email address and an old
  local folder path. The audit claim is false. No keys or tokens were found.
- **History status:** The public history was not rewritten. The owner decided
  to keep the old history rather than force-push and change public commit
  hashes, tags and releases.
- **Proposed fix:** Replace the private handle and surname in the scan command
  with a generic pattern (for example `private-handle`) and scan
  `CONTRIBUTING.md` too. Correct the "0 hits" claim in
  `PUBLIC_REPO_LICENCES.md` to match the history. If the owner later approves a
  history rewrite, replace the author email and strip the old local folder path.
- **Verify:** `git grep` returns nothing for the private handle and surname.
  `git log public --format='%ae'` shows only the GitHub noreply address. A
  history scan shows no local paths.

### 9. Provenance points to commits and branches that do not exist publicly — Medium

- **Location:** `README.md` "Run it" note ("This snapshot is the committed game
  repository at `overdrive` commit `2c777b8`"), `PUBLIC_REPO_LICENCES.md`
  section 5 (same commit, branches `master` and `overdrive`), `CHANGELOG.md`
  v0.2.0.
- **What I found:** `git cat-file -t 2c777b8` fails. No branch or object with
  that ID exists in the public repo or the local shared repo. GitHub has only
  branch `public`. `master` and `overdrive` are local-only branches.
- **Why it matters:** Reviewers cannot verify where the game tree came from.
  The import claim is unprovable.
- **Proposed fix:** Point to the actual public commit `6e2899e` (or publish the
  game repo commit) and replace `master`/`overdrive` references with `public`.
  If the private repos are the source, say so and give a public commit for
  verification.
- **Verify:** Every commit hash named in docs resolves with
  `git rev-parse --verify <hash>^{commit}`. Every branch name exists on the
  remote.

### 10. Dependencies, package metadata and CI hygiene — Medium

- **Location:** `game/package.json`: `playwright` 1.66.0 in `devDependencies`
  has no consumer in the public tree (only excluded `tools/`). `linkedom`
  0.18.15 pulls `htmlparser2` -> `domutils` with 3 high `npm audit` advisories.
  `name` is `"strada-passosera"`, `version` is `"1.0.0"`, `private` is `true`,
  there is no `license` field and no `engines` field.
- **Why it matters:** `playwright` adds install weight with no public test using
  it. `linkedom` fails `npm audit` (dev-only; runtime audit is clean). The
  package still identifies as STRADA, not Project Overdrive, and does not
  declare the Node 22.22 requirement.
- **Proposed fix:** Remove `playwright` or add a real smoke test that uses it.
  Add an `overrides` entry or replace `linkedom` with a non-vulnerable parser;
  verify `npm audit` is clean. Set `name: "project-overdrive"`, a version that
  matches the repo (for example `0.2.0`), `"license": "MIT"`,
  `"engines": {"node": ">=22.22"}`.
- **Verify:** `npm ls playwright` shows nothing, `npm audit` is clean, and
  `npm ci` on Node 22.22 and Node 26 passes.

### 11. Missing deployment and server setup instructions — Medium

- **Location:** no `vercel.json`, no `wrangler.toml`, no `DEPLOYING.md`.
  `ARCHITECTURE.md` and `SECURITY.md` mention the Vercel site and the optional
  Cloudflare Worker but do not say how to deploy either. `game/server/index.js`
  needs `DB`, `STRADA_HOST_SHA256` and `ASSETS`.
- **Why it matters:** A contributor cannot reproduce the live deployment or run
  the optional server. The Worker test also fails in the public tree (finding 1).
- **Proposed fix:** Document the Vercel project settings (root `game/`, build
  `npm run build`, output `game/dist/`). Add a `game/server/README.md` with D1
  setup, schema apply, environment variables and remote deployment steps. State
  clearly that solo play needs none of this.
- **Verify:** Follow the steps on a fresh clone and a fresh Cloudflare account,
  or state that the current owner deployment is the only supported one.

### 12. Broken relative links in public docs — Medium

- **Location:** 24 broken relative links. `GAME_DESIGN_DOCUMENT.md` ->
  `ROADMAP.md` (x2), `AGENTS.md`; `TECHNICAL_ARCHITECTURE.md` ->
  `docs/blender/CHARACTER_SOURCING_PLAN.md`, `AGENTS.md` (x2), `ROADMAP.md`;
  `docs/pipeline/BLENDER-PIPELINE.md` -> 17 links to missing internal files
  (`../tasks/...`, `../decisions/...`, `../knowledge/...`,
  `../../ART_DIRECTION.md`, `../../AGENTS.md`, etc.);
  `docs/pipeline/OVERDRIVE_ART_BIBLE.md` -> `ART_DIRECTION.md`,
  `UI_DIRECTION.md`; `docs/pipeline/UNREAL-PIPELINE.md` ->
  `STREET_PROPS_BUILD_REPORT.md`.
- **Why it matters:** The README warns about a few internal links, but there are
  24. Canon docs link to files that do not exist in the public tree.
- **Proposed fix:** In the five root docs, turn missing links into plain text or
  link to a `docs/INTERNAL_NOTES.md` that explains what is private. In pipeline
  notes, add a status note with the missing-link list, or remove the links. Run
  a link check in CI.
- **Verify:** Link-check script returns 0 missing relative links.

### 13. Missing contributor and maintenance policies — Medium

- **Location:** repo root and `.github/`.
- **What exists:** `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`,
  issue templates, PR template. Good.
- **What is missing:** `CODEOWNERS` or `MAINTAINERS.md`, a triage/response
  policy, a release policy, a support statement, branch protection, and any
  public record of who can merge or release. `SECURITY.md` gives a GitHub
  private-reporting link; I could not check unauthenticated whether private
  vulnerability reporting is enabled in repo settings.
- **Why it matters:** An applicant must show a working maintainer role and a
  maintained project. Right now the only visible maintainer is one GitHub
  account with 28/28 commits.
- **Proposed fix:** Add `MAINTAINERS.md` and `CODEOWNERS` (owner as maintainer,
  reviewers if any). Add a short release and triage policy to `CONTRIBUTING.md`
  or `GOVERNANCE.md`. Enable branch protection. Confirm private vulnerability
  reporting is on in GitHub settings.
- **Verify:** Files exist and match repository permissions. Security advisory
  form is reachable on GitHub.

### 14. Release hygiene: latest code is not released — Medium

- **Location:** GitHub releases page; `CHANGELOG.md` v0.2.0 section;
  `README.md` Releases table.
- **What I found:** `v0.2.0` is a tag only, with no release and no zip. All 4
  release zips were built 2026-12-22 from pre-London-kit game code. They contain
  only London `v001`, not the v004–v009b kits now in `public`. The `v0.2.0`
  release note text sits in `CHANGELOG.md` waiting to be pasted.
- **Why it matters:** The repo is active after release day, but no downloadable
  release shows that work. The newest release does not match the live site or
  the README status.
- **Proposed fix:** Publish the `v0.2.0` GitHub release with a zip built from the
  tag, or rebuild the release zips from the tags after fixing finding 2. Update
  the README table.
- **Verify:** A release exists for the current version; its zip matches its tag;
  the release date and notes are accurate.

### 15. Docs are hard to use for a new contributor — Low/Medium

- **Location:** `docs/pipeline/` (47 notes, many internal),
  `game/public/london/v006/README.md` (very long staging log with private-tree
  paths, "Chat 7", "Headmaster", the owner's login), five root design docs
  written for Roblox/Unreal, `game/src/` has 202 flat JS modules with no
  lint/format config.
- **Why it matters:** The repo mixes a public game with internal studio process
  records. Contributors will struggle to find the current build truth versus
  old plans. The README and FAQ warn about this, but the size of the internal
  material still hurts.
- **Proposed fix:** Add a short `docs/CURRENT_BUILD.md` that lists what is real
  today. Mark old Unreal/Blender notes clearly as archive, or move them to
  `docs/archive/`. Move the v006 staging log out of `game/public/` and leave a
  short runtime README there. Add an ESLint/Prettier config or document that
  there is none. Add a short "how the 202 modules are grouped" developer map
  (ARCHITECTURE.md partly does this).
- **Verify:** New reader can find build/run facts in under 5 minutes. No
  published folder README references private paths without a status warning.

### 16. Dead button on the live demo — Low

- **Location:** `game/src/menu.js:16` (`ORIGINAL_URL='./original/'`), button at
  `game/src/menu.js:352`, click handler at `game/src/menu.js:456`. README "Run
  it" notes `original/` is not included.
- **What I found:** Live `https://project-overdrivebeta.vercel.app/original/`
  returns 404.
- **Why it matters:** The live menu has a button that always fails.
- **Proposed fix:** Hide the button when the original folder is absent
  (build-time flag or runtime check), or link it to the upstream STRADA
  repo/site. Update README.
- **Verify:** On the live site, every menu button opens a valid target.

### 17. Small stale facts — Low

- **Location:** `README.md:17` says "Last updated: 2026-12-31", but
  CONTROLS/CHANGELOG have a 2027-01-01 commit. Live London loading message says
  "Ready at Lago di Sera" (a Passo Sera name) and loading plates show Passo Sera
  place text for the London map. `game/package.json` calls the game
  `strada-passosera` v1.0.0 while the project is v0.2.0.
- **Why it matters:** Small trust and polish issues. They make the project look
  less controlled than it is.
- **Proposed fix:** Regenerate the date on docs commits, use map-specific
  loading text for London, rename the package as in finding 10.
- **Verify:** Dates match the latest commit. London loading screen shows London
  text.

## Does the project fit the OpenAI Codex for Open Source programme today?

Honest answer: **not yet, as a "widely used" project.** It is 10 days old, has
1 star, 0 forks, 0 external contributors, 0 issues, 0 pull requests, 0 CI runs
and 4 stale release zips. Its only maintainer is the owner. The programme has
no published thresholds, but it says it weighs usage, ecosystem importance,
active maintenance evidence, role or permissions, and capacity. On those
points the repo is weak right now.

What is genuinely good:

- The public repo exists, is MIT, and GitHub detects it.
- There is a working browser build. Fresh clone installs, builds, and matches
  the live bundle.
- 519 of 522 tests pass. The live Passo Sera and London builds loaded without
  console errors in my headless check.
- The team already writes honest "prototype, not finished" notes. It already
  added `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue and PR
  templates, and a licence record.
- No secrets or API keys are committed.

What weakens the application now:

- The test command fails out of the box.
- The release record is inaccurate.
- Asset licence boundaries are unclear, and the live site lacks the required
  CC BY music credit.
- No CI, no branch protection, no maintainer policy, no traction.
- A personal email address and an old local folder path are in public history,
  and the repo's own "0 hits" claim is wrong.
- The repo has 610 files but one contributor and no external users yet.

It can be applied to "as an early project that matters to the ecosystem,
explain why" only after the high and medium fixes above. The honest pitch would
be: an open browser racing-game project built on MIT STRADA, with working tests
and a playable demo, used as a public learning/asset pipeline experiment. Do not
claim wide usage.

## The five worst problems

1. `npm test` fails on a fresh clone (3 tests import missing `game/tools/`).
2. Release zips and release notes do not match the repo (zips omit design docs
   and current London kits; `v0.2.0` has no release).
3. Live site distributes CC BY 4.0 music with no attribution, and asset licence
   ownership is unclear across root `LICENCE`, `game/LICENSE`, `game/CREDITS.md`
   and `PUBLIC_REPO_LICENCES.md`.
4. No CI, no branch protection, and no documented maintainer/triage/release
   policy. "Every change is checked" is not enforced.
5. A personal email address and an old local folder path remain in public git
   history, and `CONTRIBUTING.md:104` itself leaks a private handle and surname
   while claiming the scan finds 0 emails.

## Suggested order of work after the audit

1. **Stop the bleeding (docs honesty, 1 day):** Fix README download steps, the
   Releases table, the "bought assets" contradiction, the false "0 hits" licence
   claim, and the dead commit references. Rename the CONTRIBUTING scan pattern.
   Do not push to `public` until the next step is ready to go with it, or keep
   the commits small and checked.
2. **Make verification pass (1–2 days):** Decide what to do with the 3
   missing-tool tests. Fix `package.json` metadata, remove unused `playwright`,
   handle the `linkedom` audit advisory. Run `npm ci`, `npm test` and
   `npm run build` locally until all exit 0.
3. **Add the maintenance gate (1 day):** Add GitHub Actions for install, test,
   build and relative-link check. Protect `public`. Enable private vulnerability
   reporting. Add `MAINTAINERS.md`, `CODEOWNERS` and a short release/triage
   policy.
4. **Fix licences and deployment (2–3 days):** Add an asset licence map,
   per-folder notices, an in-game credits screen, and ship the credits text in
   `dist/`. Document Vercel settings and the optional Worker setup.
5. **Fix releases (1 day):** Rebuild zips from tags with full docs, publish
   `v0.2.0` release and zip, update the releases table. Verify zip contents and
   commands.
6. **Clean docs and history (needs owner decision):** Fix 24 broken links, prune
   or archive internal studio notes, and decide whether to rewrite history for
   the personal email address and old local folder path.
7. **Only then apply:** write the application with measured facts. State that
   the project is early, show the passing CI, the live demo, the licence record,
   the maintainer role and the concrete ecosystem benefit.

## What I need from the owner

- **Save and commit the report?** I did not write
  `docs/audits/OPEN_SOURCE_AUDIT_2027-01-01.md`, because Phase Zero said report
  first and prefer waiting. Tell me if I should add it to the local `public`
  clone and commit only that file.
- **Three missing tests:** Publish the 3 `game/tools/` helpers under MIT,
  rewrite those tests, or remove those 3 tests from the public copy? This is the
  first blocker.
- **Licence ownership:** Confirm whether any assets were bought (README vs FAQ
  conflict). Confirm the intended licence boundary for `game/` versus the root,
  and who owns the London kit provenance.
- **Git history:** Do you approve a history rewrite to remove the personal email
  address and the old local folder path from public history? That needs a force
  push and owner approval. If no, we document it.
- **Release and deployment access:** Confirm I may fix the release zips and add
  a `v0.2.0` release. Tell me the Vercel project settings (root folder, build
  command, output folder) because they are not in the repo.
- **Programme decision:** Confirm that the owner is the sole owner/maintainer
  applying, and whether we should pursue "early project that matters" framing
  or wait until there is external usage and CI history.

I found no committed secrets, but I did find failing verification, inaccurate
release claims, a real live attribution gap, unclear asset ownership, and no
automated maintenance evidence. The repo is a decent prototype with unusually
good paperwork for its age, but it is not yet a strong open-source programme
application.
