# Performance Testing

## Purpose
Establish repeatable evidence for loading and frame-rate behavior before publishing hardware requirements.

## Test profiles
- Minimum: a representative laptop with integrated graphics.
- Recommended: a recent mid-range laptop or desktop GPU.
- High: a dedicated gaming GPU.

Record exact CPU, GPU, RAM, OS, browser, driver and display resolution for every run.

## Measurements
- Initial download size.
- Time to first interactive/playable state.
- Average FPS after warm-up.
- 1% low FPS or equivalent frame-time percentile.
- Frame-time spikes during a fixed route.
- Renderer draw calls and triangle count.
- Memory usage and growth over a 10–15 minute session.
- Behavior during scene reload.

## Procedure
1. Use a production build, not the Vite development server.
2. Use the same browser version and viewport for comparisons.
3. Run the same route and camera movements.
4. Warm up the scene before collecting results.
5. Repeat runs and record median results.
6. Compare changes against a saved baseline.

## Initial target
Aim for a stable 60 FPS on the recommended profile. Establish a realistic minimum profile from measured results rather than claiming universal 60 FPS.

## Results template
| Date/build | Device | Resolution | Avg FPS | 1% low | Load time | Notes |
|---|---|---|---:|---:|---:|---|
| TBD | TBD | TBD | TBD | TBD | TBD | Baseline pending |
