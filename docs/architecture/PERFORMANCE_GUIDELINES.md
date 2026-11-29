# Performance Guidelines

## Goals
Set measurable minimum and recommended hardware profiles before public release. A single high-end FPS result is not sufficient to establish broad compatibility.

## Measure before optimizing
Track:
- Initial load and time to playable.
- Average FPS and 1% low FPS.
- Frame-time spikes during traversal.
- Renderer draw calls and triangle counts.
- Geometry, texture and memory growth.
- Asset download sizes.
- Behavior after extended play.

## Three.js guidance
- Reuse geometries and materials where appropriate.
- Use LOD for distant complex models when it improves measured performance.
- Avoid unnecessary real-time shadows and expensive post-processing.
- Keep texture dimensions and formats appropriate.
- Dispose of unused geometries, materials and textures.
- Avoid creating allocations in hot per-frame loops.
- Use renderer diagnostics to identify actual bottlenecks.

## Performance budgets
Do not invent fixed budgets before profiling representative scenes and hardware. Record measured baseline and agreed targets in quality/PERFORMANCE_TESTING.md.

## Degradation strategy
Prefer reducing shadow quality, render resolution or distant detail over breaking core gameplay. If WebGL2 is unavailable, show a clear compatibility message.
