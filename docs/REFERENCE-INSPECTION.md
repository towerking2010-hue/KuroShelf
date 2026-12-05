# Reference APK inspection

Reference: user-provided `app-debug.apk`.

Observed embedded assets include HTML/CSS/JavaScript modules (`app.js`, `archive.js`, `db.js`, `reader.js`, `stats.js`), JSZip, PDF.js, and libarchive WebAssembly. The embedded Capacitor config identifies the original package as `com.inkpage.reader` / `Inkpage`. This project changes the package ID to `com.kuroshelf.reader` and local data names to `kuroshelf-library` and `kuroshelf.settings`.

The original source paths expose local book import, archive/page rendering, reader settings, reading progress and statistics. This inspection does not prove every archive type works in the new package.
