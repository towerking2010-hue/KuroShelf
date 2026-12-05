# KuroShelf release status

## Current state

- Project identity: KuroShelf
- Application ID planned in the prepared source: `com.kuroshelf.reader`
- Reference app: user-provided Inkpage APK
- Prepared source snapshot: KuroShelf 1.0.0
- Physical-device verification: not yet performed
- Signed release APK: not yet produced

## Required before release

1. Import the complete `KuroShelf-1.0.0-source.zip` source snapshot into this repository, including bundled vendor assets.
2. Install Node.js 20+, JDK 21, Android SDK Platform 35, and Android Build Tools in CI.
3. Run the JavaScript checks and build the Android debug APK.
4. Verify installation alongside Inkpage on a real Android device.
5. Test CBZ/ZIP, CBR/RAR, CB7/7z, CBT/TAR, PDF, and EPUB independently.
6. Test large files, offline restart, library persistence, reading progress, and backup/restore.
7. Produce and verify a signed release APK separately from the debug build.

Do not describe inherited format paths as verified until each format passes a real import-and-read test.
