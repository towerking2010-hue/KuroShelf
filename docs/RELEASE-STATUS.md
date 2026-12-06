# KuroShelf 2.0 release status

## Current source and build

- Japanese Minimal 2.0 feature set is implemented on `feature/kuroshelf-japanese-2.0`.
- The publishing branch upgrades Capacitor to 8.6.3 and prepares Android 16 / API 36 targeting.
- Hybrid Android Storage Access Framework storage remains in place: original files stay in their selected locations, while KuroShelf stores persistent URI references and uses temporary staging or explicit offline pins.
- The release workflow is configured to build a signed APK and Android App Bundle (AAB), plus a 512px Play listing icon.
- A privacy policy, third-party notices, Play listing draft and release checklist are included.

## Required account-owner setup

The signed release workflow requires four GitHub Actions secrets. See [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md). Never commit or share the keystore or passwords.

The repository owner must also publish the privacy policy at a stable public URL, complete the Play Console listing and declarations, and provide store screenshots and support contact details.

## Verification still required

- The API 36 / Capacitor 8.6.3 Android CI build must pass.
- The signed release workflow must run after the upload-key secrets are configured; the generated AAB must pass signature verification.
- Review the release APK/AAB and Play pre-launch report on supported Android versions and screen sizes.
- Complete Play Console policy declarations and submit for review.

A successful debug build or CI run does not mean Google Play has approved the app. Do not describe the app as published until Play Console confirms approval and rollout.
