# UI/UX Guidelines

## Core principles
- Keep the world visually dominant.
- Present one clear primary objective.
- Use concise mission and dialogue text.
- Keep the route objective and navigation actions together. Keep pause, journal and settings below the objective as separate supporting controls.
- Make controls discoverable on first launch.
- Ensure menus can be navigated without relying only on a mouse.
- Provide visible focus and hover states.
- Support Arabic RTL and English LTR layouts.

## Required screens for the first public chapter
- Loading screen and loading failure.
- Main menu.
- Control/help panel.
- Gameplay HUD and objective.
- Guide dialogue.
- Pause menu.
- Settings: audio and sensitivity at minimum.
- Chapter completion screen.

## Interaction behavior
- Pause and dialogue overlays must gate gameplay input.
- Escape should behave consistently and must not accidentally skip important dialogue.
- Buttons should have clear labels and adequate hit targets.
- Avoid blocking the view with persistent panels.
- Preserve the view at the lookout by placing the completion prompt low on the screen. Settings can scroll independently of its action buttons.
- Keep progress feedback brief and non-intrusive.

## Responsive behavior
The first release targets desktop browsers. The interface should still handle common desktop window sizes and resizing gracefully. Mobile support is not promised until touch controls are implemented and tested.

## UX validation
Observe first-time players. Do not explain controls unless they are stuck; record where they hesitate, miss prompts or misunderstand objectives.
