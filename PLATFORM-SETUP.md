# RedCoreGpt multi-platform setup

## Android
- Android minimum changed from API 29 (Android 10) to API 24 (Android 7.0).
- Android build version changed to 4.7.0 / versionCode 22.
- Run the existing `Build APK` GitHub Actions workflow to produce the APK.
- Android 7 compatibility is a declared minimum; test on physical Android 7, 8, 9 and current Android devices before public release. Some OS/browser/provider features can still vary by device.

## Windows 10/11 x64
- `package.json` and `desktop/` provide an Electron wrapper around the existing `RedCoreGpt.html` app.
- Add these files to the same repository root as `RedCoreGpt.html` and `config.json`.
- Run `npm install`, then `npm run build:win` on Windows to produce the NSIS installer in `dist/`.
- Or run GitHub Actions -> `Build RedCoreGpt for Windows` -> `Run workflow`, then download the `RedCoreGpt-Windows-x64` artifact.
- The desktop wrapper does not emulate Android native services. Features depending on `window.AndroidBridge` (Android notifications, native TTS/media, APK updater, native Google sign-in bridge, etc.) remain Android-only unless implemented separately for desktop. Browser-based chat and web capabilities can work subject to the configured services and permissions.

## Browser
- Keep publishing the same `RedCoreGpt.html` to the existing HTTPS hosting/repository flow. The browser version does not need an APK.
- Use HTTPS for production login, microphone, camera and other browser permission APIs.

## Security
- Do not commit real API keys, owner PINs, GitHub tokens, signing keys or other secrets into `config.json`, HTML, or this desktop package. Keep privileged secrets on a server or in GitHub Actions Secrets.
- Electron runs with context isolation, Node integration disabled, sandbox enabled, and external HTTPS links opened in the system browser.
