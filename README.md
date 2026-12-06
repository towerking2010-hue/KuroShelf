# KuroShelf 2.0

KuroShelf is an original Android-first manga and comic reader. Inkpage was used only as a broad usability reference; KuroShelf has its own name, visual identity, storage model and implementation.

## KuroShelf 2.0 features

- Japanese Minimal visual theme with Washi, Sakura, Matcha and Ink Wash palettes.
- User-created collections with book assignment and collection filtering.
- ZIP backup/restore for library metadata, reading progress, statistics, tags, collection assignments, cover images, browser-managed imports and app preferences.
- Optional subtle page transitions with reduced-motion support.
- Four Japanese Minimal palettes: Washi, Sakura, Matcha and Ink Wash.
- User-created collections with book assignment and collection filtering.
- ZIP backup/restore for library metadata, reading progress, statistics, tags, collection assignments, cover images, browser-managed imports and preferences.
- Restore validation and atomic IndexedDB replacement: a failed restore rolls back instead of leaving a partially replaced library.

- Library, search, tags, favorites, reading progress and reading statistics.
- Manga (right-to-left), comic (left-to-right) and webtoon reading modes.
- Archive/PDF/EPUB handling through the bundled JSZip, PDF.js and libarchive WebAssembly assets. Format compatibility still needs device-level test coverage.
- Android Storage Access Framework integration: select files from internal storage, SD cards, and installed document providers (including cloud providers that expose documents).
- Persistent document URI references: Android grants read access and KuroShelf stores the reference and metadata rather than keeping another permanent copy of the original archive.
- Temporary archive staging while a book is open, with automatic cleanup on reader exit and a configurable cache ceiling.
- Explicit offline pin/unpin copies in KuroShelf's private app storage. Originals are never moved or deleted.
- Browser fallback: importing through a normal browser file picker stores a private app copy because browsers cannot reliably retain Android document-provider permissions.

## Storage model

| Source | Original file | KuroShelf behavior |
|---|---|---|
| Phone / SD card | Stays in its selected location | Stores a persistent SAF URI; stages a temporary archive only while reading |
| Cloud document provider | Stays in the provider | Uses provider URI; stages locally when the provider cannot provide efficient random access |
| Offline-pinned book | Original remains untouched | Makes an explicit managed copy in app-private offline storage |
| Browser fallback | Browser cannot persist a SAF URI | Stores an app-private archive copy; delete it from KuroShelf to reclaim that copy |

The cache limit starts at 512 MiB (256 MiB, 512 MiB, 1 GiB and 2 GiB choices). Old temporary staged archives are removed to make room. A currently-open archive may temporarily exceed the limit by itself; it is removed when the reader closes. Offline-pinned files are not cache and are not removed by cache cleanup.

## Build Android

Requirements: Node.js 20+, JDK 21, Android SDK with API 35 and a working Android SDK environment. The included GitHub Actions workflow can build a debug APK when this complete source tree is pushed to the repository.

```bash
npm install
npm run check
npx cap add android
npm run android:install-native
npx cap sync android
cd android
./gradlew assembleDebug
```

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`.

For an existing generated Android platform, run `npm run android:install-native` again after `npx cap add android` or after regenerating the platform. The script installs the custom SAF plugin and MainActivity registration. To build in GitHub Actions, push this complete project to the repository and run the **Android debug APK** workflow from the Actions tab (or push a change to a watched path).

## Backup and restore notes

Backups preserve KuroShelf-managed library data and browser-fallback imported copies. They do not duplicate original files selected through Android's Storage Access Framework, nor native Android offline-pinned copies; those files remain in their original locations. After restoring on a different installation or device, Android document-provider permissions may need to be granted again by relinking the affected source files. Keep a separate copy of original CBZ/CBR/PDF/EPUB files.

## Important limitations / testing status

- Google Drive, OneDrive and other cloud services are accessed through Android's Storage Access Framework when their app/provider is installed and exposes the selected file. KuroShelf does not yet have dedicated provider OAuth APIs or account-specific sync.
- Cloud-provider streaming behavior varies. Some providers may require a full temporary archive staging copy before reading.
- Android SAF, removable SD card, cloud-provider, large-archive, low-storage and offline-download behavior must be verified on physical Android devices.
- No release APK is claimed by this source package until a successful Android build and device test have been completed.
- Password-protected archives are not supported.

## Privacy

No KuroShelf account is required. No analytics or ad SDK is included. Document access is granted by the Android system picker and can be revoked in Android settings.
