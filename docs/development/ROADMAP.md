# Development Roadmap

## Guiding strategy
Polish a complete first chapter before expanding the world. See the [milestone acceptance criteria](MILESTONES.md) for verification status.

| Phase | Focus | Exit condition |
|---|---|---|
| M0 | Stabilization | Existing chapter completes reliably |
| M1 | Gameplay and UX polish | Clear onboarding, pause/settings and ending |
| M2 | World enhancement | Exploration has meaningful optional rewards |
| M3 | QA and playtesting | No release-blocking defects; performance characterized |
| M4 | Public distribution | Hosted build, landing page and release assets ready |
| M5 | Public launch | Demo public and feedback process active |

## M0 — Stabilization
- Verify existing dialogue input gating, focus loss, pointer lock, camera collision and the complete chapter route.
- Harden startup retry and teardown, including navigation while assets are loading.
- Cover world bounds and lifecycle failures in the browser suite.
- Verify the production build and release package.

## M1 — Gameplay and UX
- Improve onboarding and control instructions.
- Add a full-game pause menu and extend the existing controls settings with audio controls.
- Extend local persistence to chapter completion and new preferences.
- Add English localization.
- Improve completion sequence.

## M2 — World and discovery
- Improve environmental composition.
- Add interactive objects and optional artifacts.
- Prototype Echoes story fragments.
- Improve guide dialogue and contextual feedback.

## M3 — Quality
- Expand automated tests.
- Test target browsers and hardware profiles.
- Conduct Arabic content review.
- Run external playtests and prioritize feedback.

## M4/M5 — Launch
- Verify asset rights and privacy disclosures.
- Deploy static production build.
- Publish trailer, screenshots and landing page.
- Release playable demo and gather feedback.

## Scope protection
Do not add multiplayer, backend accounts, cloud saves or large additional regions to Chapter One without an explicit product decision.
