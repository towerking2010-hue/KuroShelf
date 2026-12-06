# KuroShelf 2.0 publishing checklist

## Automated release build

The `Android release build` workflow creates a signed APK for direct distribution and a signed Android App Bundle (AAB) for Google Play. It targets Android 16 / API 36, which is required for new Google Play apps and app updates from 31 August 2026.

### One-time upload-key setup

Create an upload keystore locally and keep a separate secure backup. Never commit the keystore or passwords to Git.

Example (run locally; choose and securely store your own passwords):

```bash
keytool -genkeypair -v -keystore kuroshelf-upload.jks -keyalg RSA -keysize 4096 -validity 10000 -alias kuroshelf-upload
base64 -w 0 kuroshelf-upload.jks
```

On Windows PowerShell, create the same keystore with `keytool`, then copy its Base64 value with:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes('kuroshelf-upload.jks')) | Set-Clipboard
```

Paste that value into the `KUROSHELF_KEYSTORE_BASE64` secret.

Add these four repository Actions secrets under **Settings → Secrets and variables → Actions**:

- `KUROSHELF_KEYSTORE_BASE64`: the complete Base64 output from the keystore file.
- `KUROSHELF_KEYSTORE_PASSWORD`: the keystore password.
- `KUROSHELF_KEY_ALIAS`: `kuroshelf-upload` (or the alias you chose).
- `KUROSHELF_KEY_PASSWORD`: the key password.

Do not paste any of these secrets into a chat, issue, commit, or workflow log. Keep the original keystore in at least two secure locations. Losing the upload key can prevent future updates unless the Play upload-key reset process is used.

### Build a release

1. After adding all four secrets, open **Actions → KuroShelf 2.0 release build**.
2. Choose **Run workflow** on the publishing branch.
3. Download the `KuroShelf-2.0.0-release` artifact.
4. Use the `.aab` file for Google Play. Use the signed `.apk` for direct distribution/testing.
5. For a GitHub Release, create and push a version tag such as `v2.0.0`; the workflow attaches both files.

The Android version is currently `versionCode 2` and `versionName 2.0.0`. Increase versionCode for every subsequent Play upload.

## Google Play Console tasks (account-owner actions)

- Create the app listing and confirm the final app name, package ID (`com.kuroshelf.reader`) and default language.
- Enroll in Play App Signing and upload the signed AAB using the upload key.
- In **Settings → Pages → Build and deployment**, set the source to **GitHub Actions** once. The `Publish KuroShelf privacy policy` workflow then deploys the `docs` folder; use `https://towerking2010-hue.github.io/KuroShelf/privacy-policy/` as the privacy-policy URL after the workflow succeeds. The HTML source is in `docs/privacy-policy/index.html`.
- Complete the Data safety form accurately. The current implementation is designed not to collect or share user data; verify every answer against the final binary and any future SDK changes.
- Complete the app-content declarations, target audience, content rating questionnaire, ads declaration (no ads are included), app access instructions (no login required), and any applicable financial-features declarations.
- Supply store listing text, support contact, app icon, phone screenshots and any required feature graphic.
- Review Android 16/API 36 behavior and Play pre-launch report results. Test on a range of Android versions and screen sizes.
- If the Play Console developer account is a personal account created after 13 November 2023, run a closed test with at least 12 testers opted in continuously for 14 days, then apply for production access.
- If distributing in the European Economic Area or other regulated regions, complete any applicable trader/contact and consumer-law declarations in Play Console.
- Submit to an internal testing track first. Review crashes, ANRs, compatibility warnings and policy feedback before production rollout.

## Release gate

A successful CI build is not the same as Google Play approval. Publish only after the signed AAB is generated, the store declarations and listing are complete, and Play Console accepts the release for review.
