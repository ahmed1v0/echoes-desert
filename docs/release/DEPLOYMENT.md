# Deployment

## Recommended initial architecture
Static hosting for the Vite production build, delivered over HTTPS through a CDN. The game is client-side and does not require an application server, database or account service for the first release.

## Build
Use the scripts and package manager already defined by package.json. Verify the build from a clean checkout and inspect the generated dist directory.

For the Chapter One demo, run `npm run build` then `python tools/build_public_demo.py <new-output-directory>`. The output serves a bilingual landing page at `/` and the game at `/play/`. `version.json` identifies the Git revision and package version. Static hosting needs only this output. The private source ZIP uses `python tools/package_release.py` and is built from a clean, committed checkout.

Run `node tools/test-public-demo.js <directory-or-https-url>` before and after deployment. It verifies both landing languages, video and captions, static file types, the game deep link, reload, guide interaction and the WebGL 2 fallback. Record the actual host caching behavior with the release evidence.

## Hosting options
The Chapter One preview uses Sites static hosting and a separate checkout containing the compiled demo. Keep the GitHub source private. Cloudflare Pages can serve the same output if the project later moves hosts.

The [live preview](https://echoes-desert-chapter-one.glazedpuppy9.chatgpt.site/) serves v0.5.0 from Git commit `6b0c0e1188fb753b3f206868381f259c48428256`. The homepage and GLB both returned `Cache-Control: public, max-age=0, must-revalidate`. The terrain returned `304 Not Modified` when requested with its ETag. The host returned a normal `200` video response to the test range request. A clean browser loaded the metadata, captions, assets and game successfully over HTTPS.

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

For a rollback, redeploy the last verified saved Site version. Check `version.json`, open `/play/` directly, reload it and confirm the game reaches the guide. Keep the private ZIP and checksum for the matching Git revision.

The v0.5.0 source and build ZIP contains 132 checked entries. The extracted `dist/` ran under a nested HTTP path in Edge and passed Arabic startup and guide interaction. GitHub verified the uploaded archive and its checksum sidecar against the local files. ZIP SHA-256 `007a776564576bbbf71d0f29aefdffe47cef9d3d878573bc3254849ca86b3bac`. [Private prerelease](https://github.com/ahmed1v0/echoes-desert/releases/tag/v0.5.0)

## Persistence
Browser local storage is sufficient for settings and simple progress in the initial release. Explain that browser data may be cleared and is not synced across devices.

## Not required initially
Backend API, user accounts, cloud saves, database, multiplayer services or server-side game simulation.
