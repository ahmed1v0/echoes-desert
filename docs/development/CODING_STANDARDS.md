# Coding Standards

## General
- Follow the existing JavaScript ES module style.
- Prefer clear names and small cohesive functions.
- Avoid unnecessary dependencies and abstractions.
- Keep gameplay content data-driven when appropriate.
- Do not introduce TypeScript or a framework migration without an explicit decision.
- Keep comments focused on non-obvious reasoning.

## Runtime and Three.js
- Avoid unnecessary work and allocations inside animation/update loops.
- Reuse geometry/material resources when appropriate.
- Dispose resources and remove listeners during teardown.
- Keep input state explicit and clear it on blur, pause and dialogue transitions.
- Avoid coupling mission rules to rendering implementation.

## Error handling
- Handle asynchronous asset loading failures.
- Do not silently swallow errors that make the game unusable.
- Provide user-facing recovery for expected loading failures.
- Avoid leaving partial runtime state after failed initialization.

## Tests
- Add regression coverage for bug fixes.
- Test gameplay behavior through public interactions where practical.
- Keep test-only hooks out of production builds.
- Ensure tests are deterministic and clean up browser/server resources.

## Git workflow
- Use focused branches and descriptive commits.
- One logical change per commit.
- Run relevant tests and production build before merging.
- Do not commit generated output, secrets or local caches unless intentionally required.
