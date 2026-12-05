# Changelog

## 1.0.0 — KuroShelf identity pass
- Extracted reader web assets and bundled reader libraries from the supplied Inkpage APK.
- Added a separate Android application ID and local storage namespaces.
- Applied KuroShelf branding and a dark navy/blue visual system.
- Added project metadata and JavaScript syntax checks.

## Build workflow correction
- Use `npm install` because this initial source snapshot does not include a package-lock file; `npm ci` would fail.
