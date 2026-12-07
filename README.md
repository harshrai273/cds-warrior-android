# CDS Warrior 2027 — Ready-to-build Android app

A simple native Android app with a black-and-gold interface. It stores checklist ticks, study hours and latest mock/PYQ score locally on the phone using SharedPreferences. It works offline.

## Build the APK without Expo or EAS

1. Create a new GitHub repository.
2. Upload the contents of this folder to the repository root (not the ZIP itself).
3. Open the repository's **Actions** tab.
4. Select **Build CDS Warrior APK** and click **Run workflow** (or wait for the automatic build after pushing).
5. Open the completed green workflow run.
6. Under **Artifacts**, download `CDS-Warrior-APK`.
7. Extract the ZIP on your Android phone and install `app-debug.apk`.

No Expo account or EAS is used. GitHub Actions runs Gradle to compile the native Android app.

## App data
Data is saved locally on the device. Clearing app storage or uninstalling the app may erase it. This first simple version does not yet include cloud sync or backup/export.
