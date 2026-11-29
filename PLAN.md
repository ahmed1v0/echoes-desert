# First chapter design and release gates

The chapter follows a route from the trailhead and guide, through a compressed sandstone entrance, past the twin standing rocks, into an open basin with an arch. A visibly fractured rock marks the base of the climb to the lookout. The route uses sightlines and changes in scale and elevation to communicate direction.

## Release gates

- Opening loads the actual 3D scene and exposes one launch button.
- Movement and sprint use the camera heading. Collision and stance follow the terrain. The camera pulls forward when rock obstructs its view.
- The guide opens the Arabic mission. The three discoveries unlock in order, the lookout completes the mission, and reload starts a new run.
- Stage the visual review from the trailhead, the pillars, the arch, the split rock and the lookout. The landmarks should read clearly from their likely approaches.
- Check browser controls and Arabic panels at 1366×768 and 1920×1080. Use the browser suite in `tools/browser-test.js` to repeat the automated sections.
- Confirm the production archive includes the complete source, a runnable static build, and notices.

## External validation

The rendering target is 60 FPS at 1080p on a mid-range gaming desktop or laptop. Validate median FPS and 1% lows during traversal on representative hardware. The browser automation uses a software renderer and verifies functionality.

Invite Jordanian reviewers to assess the fictional characters, Arabic, and clothing. Observe fresh Arabic-speaking players completing the route and adjust the environmental cues where they hesitate.
