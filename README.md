# CineVault iOS starter

Netflix-inspired offline library for videos the user owns or is permitted to use.

## What is implemented
- Home screen ported from the CineVault web UI: animated hero with featured/resume title, Bebas Neue + Archivo fonts, gradient posters, Continue Watching + library rows, folders grid, expanding search, bottom tabs
- Custom Netflix-style player (landscape): tap-to-show controls, scrub bar, play/pause, +/-10s, mute, rotate, resume from last position
- SRT/WebVTT subtitles: add/replace/remove per movie, synced caption overlay (saved in SQLite)
- Import local videos from the iOS Files picker
- Copy selected videos into the app's private Documents folder
- Local SQLite catalogue
- Continue Watching row and playback-progress updates
- Native playback via `expo-video`

## Not implemented yet
- Real movie posters/metadata (cards use generated placeholder artwork)
- Create/rename/delete folders and move movies
- Testing across iPhone codecs and iOS versions

## Run on Windows
Install Node.js LTS. Open PowerShell in this folder and run:

```powershell
npm install
npx expo install --fix
npx expo start
```

Install Expo Go on the iPhone and scan the QR code while the PC and iPhone are on the same Wi-Fi. This is a development preview, not the standalone app.

## Free iPhone installation
This source folder is not an IPA. Windows cannot compile a native iOS app locally. A native iOS build needs macOS/Xcode, either on a Mac you can access or a macOS cloud runner. A free Apple ID can sign personal development builds, but provisioning typically expires after 7 days and has device/app limits. App Store distribution requires paid Apple Developer membership. Do not give your Apple ID password to unofficial signing services.

For reliable offline use, make sure videos are downloaded to the iPhone before importing; cloud-only Files items may need internet during import.


## Build an IPA from Windows using GitHub Actions (experimental unsigned build)

This repository includes `.github/workflows/build-ios.yml`. It asks a GitHub-hosted macOS runner to generate the iOS project, compile an unsigned app, and package an IPA artifact. This avoids needing a Mac locally. It does **not** sign the app.

1. Create a GitHub account and a new repository.
2. Upload the contents of this project folder to that repository (including the hidden `.github` folder).
3. Open the repository's **Actions** tab and enable Actions if prompted.
4. The workflow also runs automatically on every push to `main`/`master`. To run it manually, select **Build CineVault iOS IPA** and choose **Run workflow**.
5. When the run finishes, download the `CineVault-unsigned-IPA` artifact.
6. Extract the artifact ZIP to obtain `CineVault-unsigned.ipa`.
7. Use Sideloadly on Windows to sign/install that IPA with your Apple ID and connected iPhone.

This unsigned-build route is a best-effort workflow and may need adjustment if Expo/Xcode dependencies change. Sideloadly signing behavior can also vary with iOS and provisioning requirements. Never share your Apple ID password with anyone; enter it only into trusted software and use Apple's two-factor verification.

A free Apple ID sideload normally expires after 7 days. Sideloadly's auto-refresh needs your PC to be available and your iPhone connected by USB or configured Wi-Fi sync before expiry. See https://sideloadly.io/faq for current requirements.
