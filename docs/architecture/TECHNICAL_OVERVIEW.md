# Technical Overview

## Current documented stack
- Three.js for 3D rendering.
- Vite for development server and production bundling.
- JavaScript ES modules.
- GLB/glTF models and animation clips.
- JSON configuration for world and mission data.
- Browser automation and Node-based tests.
- Python tooling for asset generation and release packaging.

Confirm package versions and exact commands in package.json before changing dependencies.

## Runtime shape
The browser loads the application, initializes the renderer and scene, loads world assets, creates the player/controller and mission systems, then runs the render/update loop.

## Architectural principles
- Keep rendering, world loading, player control, mission state, audio and UI responsibilities separated.
- Keep world and mission content data-driven.
- Avoid a backend for the initial single-player release.
- Load assets predictably and surface actionable loading failures.
- Dispose of GPU resources when scenes or assets are replaced.
- Avoid adding frameworks or abstractions without a demonstrated need.

## Deployment shape
A Vite production build is static content and can be hosted on a static hosting provider/CDN. The browser loads HTML, JavaScript, models, textures and audio. No application server or database is required for the initial release.

## Compatibility
Three.js WebGLRenderer requires WebGL2. Provide a clear unsupported-device message and test target browsers.

## Security and privacy
- Never commit credentials or private tokens.
- Treat analytics as optional and privacy-conscious.
- Do not collect personal data without a documented purpose and privacy notice.
- Do not rely on client-side storage for sensitive information.
