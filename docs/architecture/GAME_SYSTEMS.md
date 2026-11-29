# Game Systems

## Runtime lifecycle
1. Show a loading state.
2. Initialize renderer, scene, camera and required resources.
3. Load world models and environment assets.
4. Initialize player, controller, mission and audio.
5. Present the start experience.
6. Run update/render while the game is active.
7. Pause or gate gameplay input when overlays/dialogue are active.
8. Dispose resources and listeners on teardown or reload where applicable.

## Player and camera
Movement must respect world bounds, terrain and obstacle collision. Camera behavior must avoid clipping through nearby geometry and remain usable at the lookout and in narrow passages.

## Mission
Mission progression is data-driven where possible. The current chapter documents three ordered landmark discoveries and a final lookout objective. Validate objective ordering and prevent early visits from incorrectly advancing the mission.

## Dialogue and interaction
Dialogue state must be coordinated with controller input. Opening dialogue clears held movement state; closing dialogue restores controls without stuck keys.

## Audio
Separate music, ambient sound and effects. Expose volume controls and handle browser autoplay restrictions with an explicit user gesture.

## Persistence
Proposed local persistence stores settings and completed chapter state. Use a version field and defensive parsing. Do not persist transient runtime objects.

## UI state
Main menu, gameplay HUD, dialogue, pause/settings and completion screens should have explicit mutually compatible states. Prevent overlapping panels and inaccessible focus states.

## Error handling
Asset load failures should produce a useful message and allow a retry or safe exit. Avoid leaving a partially initialized render loop running after fatal initialization failure.
