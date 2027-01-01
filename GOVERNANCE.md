# Governance

This file holds the triage and release policy for the project. The maintainer
record is in [MAINTAINERS.md](MAINTAINERS.md).

## Triage policy

The maintainer reviews new issues and pull requests when time permits. There is
no guaranteed response time.

The repository uses these labels:

| Label | Use on |
| --- | --- |
| `bug` | A reproducible defect in the game, site, tests or build. |
| `documentation` | A wrong or missing fact, broken link or stale note in docs or comments. |
| `enhancement` | A proposed feature or improvement, including story or design proposals. |
| `question` | A question about use, design or the code. |
| `accessibility` | A barrier that affects people with disabilities. |
| `good first issue` | A small, well-scoped task for a first contribution. |
| `help wanted` | Work the maintainer wants help with. |
| `duplicate` | The same issue or pull request already exists. |
| `invalid` | The report does not match the code, cannot be reproduced or is outside scope. |
| `wontfix` | A valid item that the project will not fix or add. |

Rules:

- Security reports go through [SECURITY.md](SECURITY.md), never a public issue.
- Changes to the story, characters, endings or mission list need the owner's
  approval before merge.
- The maintainer closes duplicates with a link to the original item, invalid
  items with the reason, and wontfix items with the decision.
- Licence, credit and asset provenance questions follow
  [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) and
  [ASSETS_LICENCE.md](ASSETS_LICENCE.md).
- Game code changes must pass CI: relative-link check, `npm ci`, `npm test` and
  `npm run build`.

## Release policy

- Releases are tags on the `public` branch, named `vMAJOR.MINOR.PATCH`.
- A release is cut when the owner decides the current `public` snapshot is
  worth sharing. Typical reasons are a visible game or UI change, a licence or
  release record change, or a fix users need. Docs-only upkeep does not always
  need a release.
- Before a release: CI must pass on the exact commit, [CHANGELOG.md](CHANGELOG.md)
  must have the entry, the licence and credit records must be current, and the
  README Releases table must be updated.
- The tag must point at the tested commit. The release zip must be built from
  that tag with `git archive` (or an equivalent tag export), so its files match
  the tag tree. Check the file count and digest, then upload the zip to the
  release page.
- The release note must be short and true. Name only changes that are in the
  tag.
- Only the maintainer publishes tags and releases.
