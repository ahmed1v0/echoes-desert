# Browser Compatibility

## Initial target
Desktop browsers with WebGL2 support. The game provides touch controls in portrait and landscape. Physical iPhone and Android device performance still needs release testing.

## Chapter One verification

The full browser suite passed on Windows with Microsoft Edge 158.0.4370.45, Google Chrome 158.0.8127.38, and the Playwright Firefox 159.0 build. The checks covered Arabic RTL and English LTR, resize while paused, both texture paths, audio settings, pointer lock and focus changes, load recovery, and a complete mission with an optional Echo. Edge used software WebGL for repeatability, and Firefox used Playwright's WebGL-enabled test configuration.

The Firefox run exposed an audio-listener compatibility error. The game now uses the available AudioListener interface so a browser without the newer parameters can still play spatial audio and complete the render loop.

The rotation fix passed the Edge touch suite at 390 × 844, 844 × 390, and compact Arabic and English layouts. Playwright WebKit 27.2 with its iPhone 13 profile also started the production build in portrait, preserved the pause menu through a landscape resize, and resumed with touch controls.

## Future compatibility passes

Use current installed desktop browsers for each major release:
- Chrome on Windows.
- Edge on Windows.
- Firefox on Windows.
- Safari on macOS, if macOS support is advertised.

## Checks
- WebGL2 availability and clear fallback message.
- Production asset loading.
- Keyboard and mouse input.
- Pointer lock and focus-loss behavior.
- Audio playback after user gesture.
- Window resize and supported aspect ratios.
- Refresh and direct URL navigation.
- Arabic RTL and English LTR layout.
- No critical console errors.

## Support policy
Publish only browsers and platforms actually tested. Keep this matrix updated for each public release.
