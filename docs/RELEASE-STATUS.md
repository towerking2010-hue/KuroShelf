# Release status — KuroShelf 1.1.0 hybrid-storage source

## Implemented in this source package
- Android SAF multi-file picker for phone storage, SD cards and installed cloud document providers.
- Persistent URI references stored with library metadata instead of permanent duplicate archive blobs on Android.
- Temporary staged archive files for the existing JS archive readers, released when the reader closes.
- Configurable cache ceiling and cleanup of older staged archives when a new archive is staged.
- Explicit offline pin/unpin copies in private app storage.
- Source relinking from the Android document picker.
- Browser fallback with an explicit private-copy behavior.

## Checks performed
- `npm run check`: passed (6 JavaScript modules parsed by Node).
- `node --check scripts/install-android-native.mjs`: passed.
- ZIP integrity check: passed.
- Static source feature checks: passed.

## Not yet verified
- Android Java compilation and APK assembly: not run in this environment (Android SDK / Gradle unavailable).
- Physical-device tests: not run.
- Provider-by-provider cloud tests, removable SD card tests, low-storage tests, large CBZ tests, and offline recovery tests: pending.
- Format support should not be considered release-certified until each supported archive/PDF/EPUB type is tested with representative files.

Do not label this package a device-verified APK release. The included GitHub Actions workflow builds a debug APK after the complete source tree is committed to the repository.
