# Changelog

## 1.1.0 — Hybrid storage foundation
- Replaced the Android import flow with persistent Android Storage Access Framework document references.
- Added source-aware reading: Android documents are staged temporarily while open and cleaned up on reader exit.
- Added explicit offline pin/unpin copies in private app storage.
- Added a configurable temporary archive cache ceiling and storage controls.
- Added phone, removable storage and installed cloud document-provider selection through Android's system picker.
- Kept a browser fallback that stores a private copy where persistent document URIs are unavailable.
- Added native Android plugin source and installation script.

## 1.0.0 — Initial KuroShelf foundation
- Original KuroShelf branding and reader shell.
- Library, reading progress, statistics, themes and archive readers.

## 1.1.0 — Hybrid storage integration

- Added Android Storage Access Framework document selection and persistent URI references.
- Added temporary archive staging, configurable cache limits, cleanup, offline pinning, relinking and storage statistics.
- Added Android debug APK GitHub Actions workflow and native plugin installation script.
- Fixed reader staging to pass book identity and configured cache limit to the native storage plugin.
