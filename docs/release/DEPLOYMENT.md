# Deployment

## Recommended initial architecture
Static hosting for the Vite production build, delivered over HTTPS through a CDN. The game is client-side and does not require an application server, database or account service for the first release.

## Build
Use the scripts and package manager already defined by package.json. Verify the build from a clean checkout and inspect the generated dist directory.

## Hosting options
Cloudflare Pages is the preferred initial option if it fits the existing workflow. Other static hosting providers are acceptable if they correctly serve the build output and assets.

## Deployment requirements
- Configure the correct Vite base path for the chosen domain/path.
- Ensure GLB, texture, audio and font assets are served with correct MIME types.
- Configure cache headers sensibly; use immutable caching for fingerprinted assets.
- Keep HTML revalidation short enough for new releases to become visible.
- Verify refresh and deep-link behavior.
- Serve over HTTPS.
- Do not expose secrets in client bundles.

## Release process
1. Run tests.
2. Build production output.
3. Run browser smoke test against production output.
4. Package and checksum release artifact if distributing ZIP.
5. Deploy to preview.
6. Verify on a clean browser/device.
7. Promote to production.
8. Keep previous build available for rollback.

## Persistence
Browser local storage is sufficient for settings and simple progress in the initial release. Explain that browser data may be cleared and is not synced across devices.

## Not required initially
Backend API, user accounts, cloud saves, database, multiplayer services or server-side game simulation.
