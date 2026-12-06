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

## Chapter One measurements

Run `node tools/profile-game.js` to sample the pillars, split rock and lookout in a production-mode profiling build. On Windows, `ECHOES_GPU_MODE=low` requests the integrated adapter at 1366×768. The default requests the high-performance adapter at 1920×1080. `ECHOES_PROFILE_MINUTES=10` adds a warmed-session resource check and reload.

The v0.5.0 measurements used Windows kernel build 10.0.26300, Edge 158.0.4370.45, an Intel Core i7-14650HX and 15.6 GiB usable RAM. Each adapter was sampled in isolation for 5.5 seconds per scene after warm-up. Time to first play used loopback hosting.

- Integrated profile at 1366×768. Intel UHD Graphics, driver 32.0.101.7088. First playable in 1.10 seconds, average FPS of 105.1–135.6 and slowest 1% FPS of 47.9–71.1.
- Discrete profile at 1920×1080. RTX 4050 Laptop GPU, driver 32.0.16.1074. First playable in 1.19 seconds, average FPS of 144.0 and slowest 1% FPS of 128.4–133.6.
- Ten-minute RTX 4050 lookout session. Renderer counts stayed at 94 geometries and 4 textures. Chromium’s post-collection JavaScript heap ranged from 6.57 to 6.83 MB and measured 6.28 MB after a fresh reload. Reload left one canvas.

The initial concurrent workload triggered adaptive resolution on both adapters. These measurements describe a single laptop with two GPU profiles. A broader minimum configuration still needs a separate device test.

## Chapter One polish measurements

The v0.6.0 comparison used the same laptop, Edge version, viewport sizes and scene samples. Both adapters kept their full drawing-buffer resolutions. The test included a fixed 1.5-second view at the lookout after camera placement.

- Intel UHD at 1366×768 reached 124.2–134.2 average FPS and 70.5–71.1 slowest 1% FPS after the camera change. Before it, the equivalent route samples measured 126.4–133.8 average FPS and 70.7–71.3 slowest 1% FPS. First play took 1.15 seconds after the change.
- RTX 4050 Laptop at 1920×1080 measured 144.0 average FPS, 140.4–140.6 slowest 1% FPS and 1.15 seconds to first play after the change. The same scenes previously measured 144.0 FPS and 139.9–140.6 slowest 1% FPS.
- Before the change, the fixed view issued 208 camera ray queries on Intel UHD and 216 on the RTX 4050, taking about 689 ms and 536 ms of CPU time respectively. At the same settled pose the controller now issues zero queries. Movement or a change of view recomputes the clearance, and recovery continues on the cached value while standing still.
- During a three-minute RTX 4050 lookout session, the renderer held 98 geometries and 4 textures, including after reload. Post-collection JavaScript heap ranged from 6.69 to 6.90 MB and returned to 6.38 MB after reload. The reloaded game had one canvas.

These are local production-mode samples on one Windows laptop. Frame-rate differences between the paired route runs are small enough that the measurements establish saved collision work while idle without establishing a higher route frame rate.

## Results template
| Date/build | Device | Resolution | Avg FPS | 1% low | Load time | Notes |
|---|---|---|---:|---:|---:|---|
| TBD | TBD | TBD | TBD | TBD | TBD | Baseline pending |
