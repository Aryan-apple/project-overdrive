# Contributing to Project Overdrive

Thank you for your interest. This repository holds the public Project Overdrive
design documents and a public copy of the browser prototype. The game is an
early work in progress.

## Good ways to help

- Report a bug you can reproduce on the live build or in a local run.
- Report a wrong fact, a broken link or a stale note in the docs. Quote the
  source that proves the correct fact.
- Suggest a clearer README, FAQ or pipeline note.
- Propose a design, story or mission idea as an issue. Do not edit the canon
  documents unless the owner has agreed to the change in an issue first.
- Fix a doc typo or a broken link with a small pull request.

## Ground rules

- Keep the MIT licence and the credits intact. Read
  [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) and
  [game/README.md](game/README.md) before you add any file that came from
  another project.
- Do not add paid assets, brand names, logos or real car marks.
- Do not add secrets, tokens, private e-mail addresses or local drive paths.
- Do not claim that a feature works unless a test or a playtest shows it.
- One topic per commit. Use a short, plain subject line.
- Be respectful. Read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Report a bug

Open an issue with the bug report template. Include:

1. The address: the live site, with or without `?map=london`, or a local run.
2. Your browser, operating system and device.
3. The steps that show the problem.
4. What you expected and what happened.
5. Any console errors, if you can see them.

Do not report security problems in a public issue. Follow
[SECURITY.md](SECURITY.md).

## Run the game locally

You need Node.js 22.22 or newer and a browser with WebGL 2.

```sh
cd game
npm install
npm run dev
```

Open `http://127.0.0.1:5173/` for Passo Sera, or
`http://127.0.0.1:5173/?map=london` for the London loop.

Other commands in `game/`:

```sh
npm test        # Node test suite
npm run build   # static site in game/dist/
```

Limits of this public copy:

- The whole public test suite runs from a clean clone: 85 test files, 550 tests, all pass with `npm test`, and nothing is skipped or missing.
- `game/tools/` holds internal build helpers that the public code does not use.
- The untouched STRADA clone (`original/`) is not included. The
  `< Original STRADA` menu button opens the upstream
  [Leonxlnx/Strada](https://github.com/Leonxlnx/Strada) repository on GitHub.
- Character model files, the Unreal project, source Blender files and some
  third-party items are left out on purpose. See
  [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md).

Controls are listed in [CONTROLS.md](CONTROLS.md).

## Pull requests

1. Branch from `public`.
2. Keep the change small and focused.
3. For a docs change, check that every relative link points to a file that
   exists and that every number or claim matches its source.
4. Say what you checked. Write "docs only" when you did not run code.
5. If you add third-party text or assets, add the credit and licence row to
   [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) in the same pull request.

Pull requests are reviewed by the project owner. Only the owner merges to
`public`. Read [GOVERNANCE.md](GOVERNANCE.md) for triage labels and release
policy and [MAINTAINERS.md](MAINTAINERS.md) for the maintainer record.

## Docs upkeep checks

Before you commit a docs change, check these:

1. **Links.** Open each relative link you touched. The target file must exist
   at that path from the file you edited. Do not link to a folder that is not in
   this tree.
2. **File names and commands.** Every path, file name, symbol and command you
   write must exist in the tree. Run a command before you quote it. For a test
   command, say what it does. Do not claim a result you did not see.
3. **Dates and numbers.** Match the source: file counts, sizes, commit hashes,
   release dates and test results. Say what date or commit you measured.
4. **No local paths or private data.** Run this quick scan from the repository
   root and fix what it finds:

   ```sh
   git grep -n -I -E 'PROJECT_OVERDRIVE[_]|/Users[/]|/home[/]|[A-Za-z]:[\\/]|private[-]handle|[A-Za-z0-9._%+-]+[@][A-Za-z0-9.-]+[.][A-Za-z]{2,}' -- '*.md' '*.js' '*.json' '*.html'
   ```

   No output is good. The scan checks `CONTRIBUTING.md` too and looks for local
   drive paths, user-folder paths, private handles and e-mail addresses. Also
   check that your change adds no token or key.
5. **Stale notes.** Do not rewrite history in `docs/pipeline/`. If an old note
   says something is not done and the code now does it, add a short status line
   at the top of the note and name the file that proves it. Relative studio
   paths such as `assets/london/` in those notes are expected. Explain them in
   `docs/README.md`; do not delete them.
6. **Record the change.** Add a line to the `CHANGELOG.md` upkeep entry. If you
   add third-party text or a file, add its row to `PUBLIC_REPO_LICENCES.md`. If
   a release fact changes, update the Releases table in `README.md`.

## Licence of your contribution

By contributing, you agree that your contribution is licensed under the MIT
Licence, the same as the rest of Project Overdrive code and docs. See
[LICENCE](LICENCE). Third-party material keeps its own licence and credit.
