# Train Smart

An offline Android app for following a 10-week Upper / Lower program and logging every set.
Built with Expo, React Native, TypeScript and SQLite. No account, no server.

<p>
  <img src="docs/screenshots/program.jpg" width="240" alt="Program overview" />
  <img src="docs/screenshots/workout.jpg" width="240" alt="Workout details" />
  <img src="docs/screenshots/settings.jpg" width="240" alt="Settings with backup" />
</p>

## Features

- **Guided schedule:** 30 workouts per cycle, unlocked in order. A new cycle starts after the last one.
- **Set logging:** weight and reps per set, with your previous performance alongside.
- **Rest timer:** starts after each new set, with pause, skip, adjust and lock-screen alerts.
- **Safe progress:** an active workout survives restarts, and everything stays on the device.
- **Backup and restore:** export all data to a JSON file from Settings and restore it on any device.

Uninstalling the app or clearing its storage deletes your logs, so export a backup first.
Restoring replaces the data on the device. Backup files are not encrypted.

## Install

1. On an Android phone, download the APK from the [latest release](https://github.com/Semiao91/Train-Smart/releases/latest).
2. Open it and allow your browser or file manager to install unknown apps when asked.

To update, install the newer APK over the old one. Your data is kept.

## Development

Requires Node 22.18+ (22.x).

```sh
npm ci
npm start
```

| Command | Purpose |
| --- | --- |
| `npm test` | Schedule, SQLite, backup and UI tests |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm run format` | Apply Prettier |
| `npm run android` | Native debug build (needs the Android SDK and JDK 17) |

Code is grouped by feature in `src/modules`: `program` (schedule), `workout` (logging and rest),
`backup` and `settings`. Shared UI is in `src/components` and `src/theme`.
`android/` is generated, so change native settings in `app.json` or `plugins/`.

Open pull requests against `main`. Code quality, tests and an Android build must pass.
Never commit personal records, personal photos or signing keys.

## Release APK

Needs the Android SDK and JDK 17. On Windows, the checkout path must be short and ASCII-only, such
as `C:\dev\train-smart`; prebuild fails in folders with accented characters. A fresh clone does not
include personal photos, so copy those ignored files across.

**Once:** create a signing key outside the repository.

```sh
keytool -genkeypair -v -keystore C:/keys/train-smart.jks -alias train-smart -keyalg RSA -keysize 4096 -validity 10000
```

Add it to `.gradle/gradle.properties` in your home folder:

```properties
trainSmartKeystore=C:/keys/train-smart.jks
trainSmartKeystorePassword=your-password
```

Back up the key and password. Without them, installed copies can never be updated.

**Every release:** raise `version` and `android.versionCode` in `app.json`, then build:

```powershell
npm ci
npm run prebuild:android -- --clean
cd android
.\gradlew.bat :app:assembleRelease
```

The APK is `android/app/build/outputs/apk/release/app-release.apk`. Install it over the current
version to keep your data. If Gradle warns that no release keystore is configured, the APK is
signed with the debug key: do not install it.

Before publishing, check on a phone in airplane mode: log and edit a set, restart mid-workout,
finish it and see the next one unlock, then export, clear and restore a backup.

## Photos

Bundled exercise photos come from Wikimedia Commons; see the
[credits and licenses](assets/exercises/CREDITS.md).

Personal builds can override them with an ignored `assets/photos.android.ts` that exports
`personalPhotos`, keyed by workout or exercise name, with `require` calls into `assets/personal/`.
Do not share APKs that contain them. Build public releases from a fresh clone, which uses only the
bundled photos. Both builds share the same signing key, so either can update the other.
