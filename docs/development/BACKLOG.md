# Product and Engineering Backlog

Statuses are intentionally **Proposed** until verified in code. Reprioritize based on audit and playtest evidence.

| ID | Priority | Item | Acceptance criteria |
|---|---|---|---|
| ED-001 | P0 | Gate movement during dialogue | No movement while dialogue is open; held keys cleared |
| ED-002 | P0 | Verify controller/camera edge cases | No stuck input, camera clipping or critical route traps |
| ED-003 | P0 | Asset loading failure handling | Clear error state and safe retry/exit |
| ED-004 | P0 | Production build verification | Build and packaged release run from clean output |
| ED-005 | P1 | Pause menu | Pause/resume works without duplicate loops |
| ED-006 | P1 | Audio settings | Master/music/effects controls persist |
| ED-007 | P1 | Local persistence | Versioned settings and completion state restore safely |
| ED-008 | P1 | Mission ending | Lookout triggers a clear completion sequence |
| ED-009 | P1 | English localization | All first-chapter UI and mission content translated |
| ED-010 | P1 | First-time onboarding | Controls and objective understandable without external help |
| ED-011 | P2 | Optional discoveries | Discoveries provide immediate feedback and can be revisited |
| ED-012 | P2 | Echoes mechanic prototype | Discovery can trigger an optional story fragment |
| ED-013 | P1 | Hardware profiling | Minimum/recommended profiles measured and documented |
| ED-014 | P1 | External playtest | Findings recorded and critical blockers resolved |
| ED-015 | P2 | Public landing page | Clear description, trailer/screenshots and playable link |

## Priority definitions
- P0: release blocker or core reliability.
- P1: required for a credible first public demo.
- P2: valuable follow-up or expansion.

## Backlog hygiene
Every item should have an owner, status, acceptance criteria and test evidence when work begins. Split tasks that cannot be completed and reviewed independently.
