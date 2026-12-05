# KuroShelf

KuroShelf is an independent Android manga and comic reader project derived from the reader implementation in the user-provided Inkpage reference APK.

- Android application ID: `com.kuroshelf.reader`
- Separate app identity and local storage namespace
- Manga (right-to-left), comics (left-to-right), and vertical webtoon reading modes
- Library search, sorting, favourites, reading progress, and statistics
- Bundled JSZip, PDF.js, and libarchive/WebAssembly runtime assets in the source archive

## Source package

The complete prepared source snapshot is available as **KuroShelf-1.0.0-source.zip** in the originating ChatGPT conversation. It contains the web app, bundled runtime assets, app icon, validation script, and Android GitHub Actions workflow.

## Build status

This repository's initial commit is a project handoff/documentation commit. It is **not** a compiled or device-verified release. The source snapshot has not yet been validated on a physical Android device, and inherited archive-format support must be regression-tested.

See `docs/RELEASE-STATUS.md` for the current validation checklist.
