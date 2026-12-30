# Security policy

## Supported versions

Security fixes go to the `public` branch and the live prototype at
[https://project-overdrivebeta.vercel.app/](https://project-overdrivebeta.vercel.app/).
Release zips are snapshots and do not get fixes.

## Report a vulnerability

Do not open a public issue for a security problem.

Use GitHub private vulnerability reporting:

1. Open [https://github.com/Aryan-apple/project-overdrive/security](https://github.com/Aryan-apple/project-overdrive/security).
2. Select **Report a vulnerability**.
3. Describe the problem, the steps to reproduce it, the browser and the commit
   or address you used.

Include the impact: what an attacker could do, and what they need to start.

## What is in scope

- The browser game in `game/` and the live prototype site.
- Documentation that leaks a secret, a token, a private key or private personal
  data.
- A missing credit or licence breach in a file in this tree.

The public tree is a static browser game. It has no accounts, no payments and no
analytics. Settings and best times stay in the browser's `localStorage`.

`game/server/index.js` is an optional Cloudflare Worker for the two-seat private
drive. This repository does not deploy it. If you host your own copy, you own
its configuration and its database.

## What to expect

This is a small volunteer project with no bug bounty. The maintainer reviews
reports on a best-effort basis and will credit you in the fix if you want.
