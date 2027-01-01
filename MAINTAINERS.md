# Maintainers

Project Overdrive is maintained by **Aryan** ([@Aryan-apple](https://github.com/Aryan-apple)),
who is the sole maintainer and code owner for this repository.

## Triage policy

- Issues and pull requests are reviewed when time permits. There is no
  guaranteed response time or turnaround commitment.
- Security reports follow [SECURITY.md](SECURITY.md), not public issues.
- Keep reports and pull requests focused. Include the steps, files or map
  involved, and the command output for game code changes.
- Changes to the story, characters, endings or mission list need the owner's
  approval before merge.
- The owner decides whether a contribution fits the project scope and may
  close items that do not fit.
- Game code changes must pass the CI checks: link check, `npm ci`, `npm test`
  and `npm run build`.
- Licence, credit or asset provenance questions follow
  [PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md) and
  [ASSETS_LICENCE.md](ASSETS_LICENCE.md).

## Release policy

- Releases are marked with tags on the `public` branch.
- The [CHANGELOG.md](CHANGELOG.md) entry and the CI checks must be complete
  before a release is published.
- Release source archives are built from the release tag with `git archive`,
  so an archive contains the exact tree of its tag.
- The licence records and third-party notices are checked before a release.
- The owner is the only person who publishes a release.
