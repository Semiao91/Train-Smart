# Train Smart

Offline Android training schedule built with Expo, React Native and TypeScript.
Finish workouts in order. Only the next workout can start; future days and weeks
are locked until you progress, regardless of calendar time. The program opens
on your active workout or first unfinished day. Completed sessions in this cycle
remain readable, including older logs recorded out of order. The four workouts rotate across
week boundaries. After 30 sessions the schedule starts again at Upper A in
week 1 of the next cycle. Tap a workout to view the ordered exercises, sets and
rep ranges stored in `src/modules/program/data/workouts.ts`. Browsing does not record completion.

Tap **Start Workout** to start the timer. Tap an exercise, enter kg (0 for
bodyweight) and reps, then save each set. Only saved sets persist. SQLite
keeps the active session and start time across restarts; background time counts.
One workout can be active at a time. Cancel an empty workout or confirm
**Finish Workout** after at least one set. Finishing locks the saved sets and
records the end time. Partial workouts count toward the 30 completed slots.
Each cycle uses new session IDs, preserving previous performance on this device.
Uninstalling the app or clearing app data removes these logs, so export a backup first.

Use **Settings > Export backup** to send a JSON file to another app, such as Drive
or Files. It holds every cycle, set, active workout and the default rest duration.
**Restore backup** checks the whole file, then asks before replacing all data on this
device. An invalid file or failed restore leaves current data unchanged. A running rest
countdown is not restored. Photos and templates are not included. Backups are
unencrypted; do not commit them.

Saving a new set starts a two-minute rest countdown. Edits do not restart it.
Use the gear icon to open **Settings > Default rest duration** and change it in
15-second increments. During rest,
pause, resume, skip or adjust the current countdown without changing the default.
The preview shows the next unsaved set. Allow Android notifications for local
rest alerts while locked; delivery depends on Android power and notification settings.
Completed workouts show a blue checkmark and remain available for review.

For testing, **Settings > Danger Zone > Clear workout data** requires confirmation.
It permanently removes all cycles, sets, active workouts and rest settings, then
returns to week 1. Templates and images are not removed.

## Offline photo preview

Every workout includes at least one exercise photo. Start a workout and tap a photographed exercise for a larger
view. Other exercises keep their numbered rows. Credits are available offline
at the bottom of the workout list.

Workout cards and details use photos from the corresponding exercises by default.
For a personal Android build, an ignored `assets/photos.android.ts` can export
`personalPhotos` keyed by workout or exercise name with static `require` calls
into `assets/personal/`. Keep both together outside Git. CI and clean checkouts
use `assets/photos.ts` instead. Do not distribute builds containing private images.

Photos from Wikimedia Commons, resized and saved as JPEGs:

- [Overhand Pull Up](https://commons.wikimedia.org/?curid=56518419) by Sgt. Dylan Bowyer, public domain.
- [Flat Barbell Press](https://commons.wikimedia.org/?curid=159052192) by Staff Sgt. Alexander Henninger, public domain.
- [LegExtensionMachineExercise.JPG](https://commons.wikimedia.org/?curid=42921) by GeorgeStepanek. The original and resized image are licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- [LyingLegCurlMachineExercise.JPG](https://commons.wikimedia.org/?curid=42923) by GeorgeStepanek, including the resized version under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- [Kadir Gırdoğlu](https://commons.wikimedia.org/?curid=53279973) by Siyahgiyen, including the resized version under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [David Jobson & Ziggy Chima; machine hack squat](https://commons.wikimedia.org/?curid=92280384) by brett jordan, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).

## Structure

- `src/App.tsx` sets up app-wide providers and the initial screen.
- `src/modules/workout` owns exercise logging, timing and SQLite persistence.
- `src/modules/backup` owns backup validation, export and restore. Increase `version` in
  `services/backup.ts` when the format changes, and keep reading older versions.
- `src/modules/program` owns the workout schedule, week selector and workout cards.
  Keep scheduling logic in `services` independent of React so Node can test it directly.
- `src/components` contains shared layout and UI elements. `src/theme` defines
  colors, spacing, corner radii and text styles. Use `@/` for imports from `src`.

## Development

Use Node 22.18+ on the 22.x line and npm. Run `npm ci`, then `npm start`
for Metro or `npm run android` with Android Studio, the Android SDK and JDK 17.
Native projects are generated by Expo; keep native configuration in app.json.

- `npm run lint` and `npm run format:check` check code style. `npm run format` applies Prettier.
- `npm run typecheck` checks application and test types.
- `npm test` runs both suites. `npm run test:node` checks the schedule and SQLite
  lifecycle, and `npm run test:ui` runs Android component tests with Jest Expo
  and React Native Testing Library. No emulator is required.
- `npm run test:ui -- --coverage` reports coverage for modules loaded by Jest
  and writes `coverage/index.html`. This does not include the Node suite.
- `npm run build` exports the Android JavaScript bundle, not an APK.
- `npm run prebuild:android`, then `cd android` and `.\gradlew.bat :app:assembleRelease`
  on Windows build a standalone test APK. Use a short ASCII-only checkout path
  if Gradle rejects the Windows project path. This is not a distribution signing setup.

## Pull requests

Branch from current main and open a PR back to main. Three checks run on separate
GitHub-hosted runners in parallel: **Code quality** (lint, formatting and types),
**Tests** (Node, SQLite and Android UI with Jest coverage) and **Android build**
(native arm64 release APK). All three are required on main, including for admins.
Merge manually only after verification.
Do not commit personal records, screenshots or signing keys.

## Android smoke test

1. Launch the standalone APK in airplane mode. Expect Upper A, Lower A, Upper B.
2. Confirm Lower A, Upper B and Week 2 are locked. Open Settings, change rest,
   cancel a reset and verify the preference is retained.
3. Start Upper A, save a set, edit it, then restart offline. Verify the timer
   includes elapsed time, the saved value is restored and another start is blocked.
4. Cancel the partial finish prompt, then confirm it. Check that Upper A is
   completed and only Lower A unlocks. Finish Lower A and then Upper B.
5. Expect Week 2 selected with Lower B available. Review Week 1, then reopen
   the app and verify Week 2 is selected again.
6. Export a backup, clear workout data, then restore the file. Verify progress, sets and
   rest duration return and no rest countdown starts. Try a non-backup file and verify
   it is rejected without changing data.
