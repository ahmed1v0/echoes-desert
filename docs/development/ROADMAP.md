# Development Roadmap

## Guiding strategy
Polish a complete first chapter before expanding the world. The phases below are proposed; update status only after implementation and verification.

| Phase | Focus | Exit condition |
|---|---|---|
| M0 | Stabilization | Existing chapter completes reliably |
| M1 | Gameplay and UX polish | Clear onboarding, pause/settings and ending |
| M2 | World enhancement | Exploration has meaningful optional rewards |
| M3 | QA and playtesting | No release-blocking defects; performance characterized |
| M4 | Public distribution | Hosted build, landing page and release assets ready |
| M5 | Public launch | Demo public and feedback process active |

## M0 — Stabilization
- Fix dialogue input leakage and stuck-key cases.
- Verify controller/camera/collision edge cases.
- Verify loading failure and retry behavior.
- Verify production build and release packaging.
- Add regression tests for critical path.

## M1 — Gameplay and UX
- Improve onboarding and control instructions.
- Add pause and settings.
- Add audio controls.
- Add local settings/completion persistence.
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
