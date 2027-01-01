# Open Source Readiness

Checked on 2027-01-01 against the official Codex for Open Source pages:

- [Codex for Open Source Program Terms](https://developers.openai.com/codex/codex-for-oss-terms), section 2
- [Codex for Open Source application page](https://openai.com/form/codex-for-oss)
- [Codex for Open Source developer page](https://developers.openai.com/community/codex-for-oss)

## What this repository is

Project Overdrive is an early browser racing-game prototype built with plain
JavaScript, Three.js 0.180, WebGL 2 and Vite on the open-source MIT STRADA
engine. It has a 24 km Passo Sera route, an early 3.3 km London loop, a campaign
framework with one stand-in mission, 540 passing Node tests, a MIT licence, a
CI workflow and one maintainer. It is not finished, and it has no external users
yet.

## Official criteria and current state

The Program Terms, section 2, say:

> To be considered for the Program, applicants must have a valid ChatGPT account
> and provide accurate and complete information about themselves, their
> repositories, and their role in maintaining or administering those
> repositories. OpenAI may consider factors such as repository usage, ecosystem
> importance, evidence of active maintenance, role or permissions, and Program
> capacity. Submission of an application does not guarantee selection, funding,
> or access.

The application page says:

> Maintainers of active open-source projects can apply. We look for projects
> with meaningful usage, broad adoption, or clear importance to the software
> ecosystem. We review signals such as repository usage, ecosystem importance,
> and evidence of active maintenance. That can include pull request review,
> issue triage, release management, and other ongoing responsibilities carried
> by primary or core maintainers.

OpenAI publishes no numeric thresholds for stars, forks, downloads or commit
counts on these pages. This table does not invent any.

| Official criterion | Honest current state | Public evidence |
| --- | --- | --- |
| Valid ChatGPT account | The applicant must have a valid ChatGPT account and give the email linked to it. This is private to the applicant and cannot be checked in the repo. The public GitHub profile exists. | Official [Program Terms](https://developers.openai.com/codex/codex-for-oss-terms), section 2; [application page](https://openai.com/form/codex-for-oss); public profile `https://github.com/Aryan-apple`. |
| Accurate and complete information about the applicant, repositories and maintainer role | The public record is consistent and modest: one repository, one maintainer and no claim of wide adoption. The repo clearly says it is an early prototype. | [README.md](../README.md), [MAINTAINERS.md](../MAINTAINERS.md), [GOVERNANCE.md](../GOVERNANCE.md), [CHANGELOG.md](../CHANGELOG.md), [.github/CODEOWNERS](../.github/CODEOWNERS). |
| Repository usage | **Weak.** GitHub API on 2027-01-01: 1 star, 0 forks, 0 watchers, 0 open issues, 0 open pull requests, 1 contributor (`Aryan-apple`). The game has no accounts or analytics, so there are no user numbers to show. The live site answered HTTP 200 at `/` and `/?map=london` on 2027-01-01; that shows availability, not usage. | GitHub API `GET /repos/Aryan-apple/project-overdrive` and `GET /repos/Aryan-apple/project-overdrive/contributors`, 2027-01-01; [ARCHITECTURE.md](../ARCHITECTURE.md) ("no accounts and no analytics"); live site `https://project-overdrivebeta.vercel.app/`. |
| Ecosystem importance | **Weak.** This is a small game prototype, not a library, dependency or tool that other projects build on. It uses MIT STRADA at commit `49c6e86`; it is not a dependency with downstream users. There are 0 forks and no known dependent projects. | [README.md](../README.md), [game/README.md](../game/README.md), [game/LICENSE](../game/LICENSE), upstream `https://github.com/Leonxlnx/Strada` at commit `49c6e86`; GitHub API, 2027-01-01. |
| Evidence of active maintenance | **Modest and early.** The repository was created on 2026-12-22. Commits, releases and maintenance work run through 2027-01-01. CI runs the relative-link check, `npm ci`, `npm test` and `npm run build`. Releases have tag-built zips. The maintainer has no public record yet of reviewing external pull requests or triaging external issues, because there have been 0 issues and 0 pull requests. | `.github/workflows/ci.yml`; CI run `53188097400` on `b773432` (success, 2027-01-01); commits `ed06b06`, `58069ee`, `a2d2227`, `8d8a0fa`, `b773432`; [CHANGELOG.md](../CHANGELOG.md); GitHub API, 2027-01-01. |
| Role or permissions | **Clear for this repository.** `Aryan-apple` is the repository owner and sole maintainer. `CODEOWNERS` names `@Aryan-apple` for `*` and `game/`. The maintainer can merge, tag, release and close issues. Branch protection on `public` requires the `check` status check and blocks force pushes and deletions. | [MAINTAINERS.md](../MAINTAINERS.md), [GOVERNANCE.md](../GOVERNANCE.md), [.github/CODEOWNERS](../.github/CODEOWNERS), [SECURITY.md](../SECURITY.md); GitHub API branch protection and contributor data, 2027-01-01. |
| Program capacity | **Unknown and outside the project's control.** OpenAI decides capacity and selection in its sole discretion. The project has no evidence to offer for this criterion. | Official [Program Terms](https://developers.openai.com/codex/codex-for-oss-terms), section 2; [official developer page](https://developers.openai.com/community/codex-for-oss). |

## Audit findings

The [open-source audit](audits/OPEN_SOURCE_AUDIT_2027-01-01.md) was published
on 2027-01-01. This table records the status of every finding on 2027-01-01.

| Finding | Severity | Status | Date | Public evidence |
| --- | --- | --- | --- | --- |
| 1. `npm test` fails on a fresh clone | High | Closed | 2027-01-01 | `ed06b06` made tests self-contained; CI run `53188097400` passed; local run on 2027-01-01: 83 files, 540 pass, 0 fail. |
| 2. Release zips are not the documented tree | High | Closed | 2027-01-01 | `d28258d` updated the Releases table for rebuilt zips; releases `v0.1.0` to `v0.2.2` have zips; `v0.2.2` zip matched its tag; `v0.2.3` zip is built from its tag. |
| 3. The deployed game has no music attribution | High | Closed | 2027-01-01 | `8d8a0fa` added the Credits & licences screen and third-party notices; `game/public/THIRD_PARTY_NOTICES.md` ships in `dist/`; `game/CREDITS.md` keeps both music credit lines. |
| 4. Asset licence ownership is unclear | High | Closed | 2027-01-01 | `8d8a0fa` added `ASSETS_LICENCE.md`, notices and credits; `0080c67` set the licence boundary in `game/README.md`. |
| 5. Docs contradict each other on paid assets and tests | Medium | Closed | 2027-01-01 | `1a79c6f` and `7b6424d`: README and FAQ state that no paid asset is in the project. |
| 6. No CI and no enforced quality gate | Medium | Closed | 2027-01-01 | `58069ee` added CI; branch protection blocks force pushes and deletions; this batch set the required status check `check` on `public` with `enforce_admins` true and no required pull requests or reviews. Branch protection API, 2027-01-01; CI run `53188097400`. |
| 7. README download steps are wrong | Medium | Closed | 2027-01-01 | `1a79c6f` fixed the steps to open a terminal in the unzipped folder. |
| 8. Private handle and personal data in the public repo | Medium | Partly open | 2027-01-01 | `c2b4d77` removed the private handle and surname from the scan pattern; current tree scan is clean; `PUBLIC_REPO_LICENCES.md` section 5 and audit finding 8 state that history keeps a personal email address and an old local folder path. The history was not rewritten. See the limits below. |
| 9. Provenance points at commits and branches that do not exist publicly | Medium | Closed | 2027-01-01 | `0080c67` and `1a79c6f` point to public snapshot `6e2899e` and the `public` branch. |
| 10. Dependencies, package metadata and CI hygiene | Medium | Closed | 2027-01-01 | `ed06b06` removed unused `playwright` and set package metadata; `overrides.domutils` is `4.1.2`; `npm audit` reports 0 on 2027-01-01; `61ba79c` set version `0.2.2`; this batch sets version `0.2.3` and the name is `project-overdrive`. |
| 11. Missing deployment and server setup instructions | Medium | Closed | 2027-01-01 | `aef6496` added `DEPLOYING.md` and `game/server/README.md`. |
| 12. Broken relative links in public docs | Medium | Closed | 2027-01-01 | `43eca5b` replaced private-target links with plain text; `e8d60c5` removed the allowlist; link check passes with 0 missing targets. |
| 13. Missing contributor and maintenance policies | Medium | Closed | 2027-01-01 | `a2d2227` added the first maintainer policy; `c0842dc` expanded `MAINTAINERS.md`, added `GOVERNANCE.md` and updated `.github/CODEOWNERS`; branch protection is enabled; private vulnerability reporting is enabled (repo setting, 2027-01-01). |
| 14. Release hygiene: latest code is not released | Medium | Closed | 2027-01-01 | Releases `v0.2.0` to `v0.2.3` exist with tag-built zips; the README table lists them. |
| 15. Docs are hard to use for a new contributor | Low/Medium | Closed for agreed scope | 2027-01-01 | `43eca5b` added `docs/CURRENT_BUILD.md`, 25 archive banners and the no-ESLint/no-Prettier note. Owner decision: no ESLint or Prettier config for now; the v006 staging log stays in place and already has a public status warning. |
| 16. Dead button on the live demo | Low | Closed | 2027-01-01 | `090c69a` points the Original STRADA button at `https://github.com/Leonxlnx/Strada`; `7a9005b` updated the docs; the built `dist/` has that URL and no `./original/`. |
| 17. Small stale facts | Low | Closed | 2027-01-01 | `6456724` adds London loading text; `61ba79c` sets the package version; `7a9005b` sets the README date to 2027-01-01; `c88063c` corrects test counts; browser check on `?map=london` on 2027-01-01 showed `Half Light` / `London loop` and no `Lago di Sera`. |

## Residual limits and the required check

Three limits are recorded here:

1. **No required status check until this batch.** This was open in the audit
   until 2027-01-01. It is now closed. Branch protection on `public` requires
   the `check` context from GitHub Actions, with `enforce_admins` true. Required
   pull requests and required reviews are off, so the single maintainer can
   still push when CI is green. Evidence: branch protection API, 2027-01-01.
2. **A personal email address and an old local folder path stay in public
   history.** The current tree is clean, but the history was not rewritten. The
   owner chose to keep it, because a rewrite needs a force push and changes
   public commit hashes, tags and releases. Evidence:
   `PUBLIC_REPO_LICENCES.md` section 5; audit finding 8.
3. **No external users yet.** GitHub API on 2027-01-01: 1 star, 0 forks, 0
   watchers, 0 open issues, 0 pull requests, 1 contributor. The game has no
   analytics. There are no external users, forks or downstream projects to
   show. Evidence: GitHub API, 2027-01-01; `ARCHITECTURE.md`.

## Should this apply now?

The project can defend a real, public MIT repository with a working browser
build, 540 passing tests, CI, a required status check, tag-built release zips,
licence and credit records, and clear maintainer, governance and security
files.

It cannot defend usage, ecosystem importance or a long maintenance record. It
has 1 star, 0 forks, 0 external contributors, no external issues or pull
requests, no downstream dependents and a history that is 10 days old. The
official pages say projects that do not fit the criteria but play an important
role in the ecosystem may still apply and explain why. This project has no such
role to claim today.

**Verdict: do not apply as a strong candidate today; the maintenance evidence is real, but usage and ecosystem importance are too weak.**
