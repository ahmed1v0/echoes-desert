# Browser Compatibility

## Initial target
Desktop browsers with WebGL2 support. Mobile and touch devices are not part of the supported public scope until controls and performance are implemented and validated.

## Browser matrix
Test current stable versions of:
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
