# KuroShelf 2.0

KuroShelf is an original Android-first manga and comic reader. Inkpage was used only as a broad usability reference; KuroShelf has its own name, visual identity, storage model and implementation.

## Features

- Japanese Minimal visual design with Washi, Sakura, Matcha and Ink Wash palettes.
- Library search, tags, favorites, sorting and custom collections.
- Reading progress, daily reading goals and reading statistics.
- Manga right-to-left, comic left-to-right and vertical webtoon reading modes.
- Adjustable page fitting, reader backgrounds, spread mode, tap navigation and optional page transitions with reduced-motion support.
- ZIP backup and restore for library metadata, reading progress, statistics, tags, collections, cover images, browser-managed imports and preferences.
- Restore validation and atomic IndexedDB replacement: a failed restore rolls back instead of leaving a partially replaced library.
- Archive/PDF/EPUB handling through bundled JSZip, PDF.js and libarchive WebAssembly assets. Compatibility depends on the individual file; password-protected archives are not supported.

## Hybrid storage

KuroShelf keeps original files where they already live.

| Source | Original file | KuroShelf behavior |
|---|---|---|
| Phone / SD card | Stays in its selected location | Stores a persistent Android Storage Access Framework URI; stages a temporary archive only while reading |
| Cloud document provider | Stays in the provider | Uses provider URI; may stage locally when random access is unavailable |
| Offline-pinned book | Original remains untouched | Makes an explicit managed copy in app-private offline storage |
| Browser fallback | Browser cannot persist a SAF URI | Stores an app-private archive copy |

The cache limit starts at 512 MiB (256 MiB, 512 MiB, 1 GiB and 2 GiB choices). Temporary staged archives are cleaned up when no longer needed. Offline-pinned files are separate from cache and are not removed by cache cleanup. Removing a library entry does not delete the original file selected through Android's document picker.

Cloud providers are accessed through Android's Storage Access Framework when their installed app/provider exposes the selected document. KuroShelf does not provide dedicated provider OAuth APIs or account-specific cloud sync.

## Build Android

Requirements: Node.js 22+, JDK 21, Android SDK Platform 36 and Android Build Tools 36.0.0. The project uses Capacitor 8.6.3.

```bash
npm install
npm run check
npx cap add android
npm run android:install-native
npx cap sync android
cd android
./gradlew assembleDebug
```

Debug APK output: `android/app/build/outputs/apk/debug/app-debug.apk`.

The GitHub Actions workflow **KuroShelf 2.0 Android debug APK** validates the source and creates a debug APK. The **KuroShelf 2.0 release build** workflow creates a signed release APK and Android App Bundle (AAB) after the repository upload-key secrets are configured. See [the release checklist](docs/RELEASE_CHECKLIST.md).

## Backup and restore notes

Backups preserve KuroShelf-managed library data and browser-fallback imported copies. They do not duplicate original files selected through Android's Storage Access Framework, nor native Android offline-pinned copies; those files remain in their original locations. After restoring on a different installation or device, Android document-provider permissions may need to be granted again by relinking affected source files. Keep a separate copy of original CBZ/CBR/PDF/EPUB files.

## Release and testing status

The maintainer reports that the app's main functions are working on their device. Broad compatibility testing across Android versions, document providers, removable SD cards, very large archives and low-storage conditions is still recommended. A successful CI build does not mean Google Play has approved a release.

New Google Play submissions must target Android 16 / API 36. The release workflow is configured for this target. Publishing also requires a valid upload key, a signed AAB, a public privacy policy, completed Play Console declarations and store listing assets.

- [Release checklist](docs/RELEASE_CHECKLIST.md)
- [Play Store listing draft](docs/PLAY_STORE_LISTING.md)
- [Privacy policy](PRIVACY_POLICY.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)

## Privacy

No KuroShelf account is required. No advertising or analytics SDK is included. Document access is granted by Android's system picker. See the full [privacy policy](PRIVACY_POLICY.md).
