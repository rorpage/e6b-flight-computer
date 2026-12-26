# Development setup

The app is built with [React Native](https://reactnative.dev) and
[Expo](https://docs.expo.dev). For repo conventions, see
[AGENTS.md](../AGENTS.md).

## Run the app

You need Node.js 22 or newer.

```bash
npm install
npm start
```

Scan the code with the Expo Go app on a phone, or press `a` for an Android
emulator, `i` for an iOS simulator, or `w` for a browser. Weather does not load
in a browser, because the weather service blocks requests from web pages.

## Other commands

- `npm test` (Node's built-in test runner)
- `npm run typecheck` (TypeScript)
- `npm run lint` (ESLint, Expo config)

## Android builds

The `android/` folder is generated from `app.json` and is not committed. To
build an APK locally, you need JDK 17 and the Android SDK:

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/`.

GitHub Actions does the same thing:

- `.github/workflows/ci.yml` runs lint, type checks, and tests on every push to
  `main` and every pull request. On pull requests it also builds an APK, which
  you can download from the workflow run for 7 days.
- `.github/workflows/release-apk.yml` runs on every push to `main`. It
  publishes the APK as a dated release and updates the `latest-apk` release.

Builds include ARM phones and tablets only, which keeps the APK small. Most
emulators on Intel or AMD computers need a local build.

## Signing

Release APKs are signed with the standard React Native debug key that Expo's
template includes. The key is the same for every build, so updates install
over each other. The key is also public, so it does not prove who made an APK.
Install APKs only from this repo's releases page. Google Play requires a
private key.
