# CDS Warrior 2027 — Android app

An offline-first Android preparation tracker built with Expo / React Native and SQLite.

## Features
- Dashboard with exam countdown and preparation stats
- Daily checklist and study-session logging
- Topic-by-topic Mathematics, English and GK syllabus checklist
- Mock-test / PYQ score history
- Daily reflection and weekly review
- SQLite storage on the phone
- JSON backup export and import

## Requirements
- Node.js LTS
- Android phone with Expo Go for development preview, or Android Studio emulator
- Expo account for building an installable APK with EAS Build

## Run on your Android phone (development preview)
1. Install Node.js LTS on your computer.
2. Extract this ZIP.
3. Open a terminal in the extracted `cds-warrior-2027` folder.
4. Run:

   ```bash
   npm install
   npx expo start
   ```

5. Install **Expo Go** from Google Play on your Android phone.
6. Scan the QR code shown in the terminal/browser using Expo Go. Keep your computer and phone on the same Wi-Fi network.

The app creates `cdswarrior.db` on the phone and stores preparation records locally. This preview runs through Expo Go; it is not yet a standalone APK.

## Build an installable APK
For a standalone APK, use Expo Application Services (EAS):

1. Create/sign in to an Expo account at https://expo.dev/
2. In the project folder run:

   ```bash
   npm install
   npm install -g eas-cli
   eas login
   eas build:configure
   eas build --platform android --profile preview
   ```

3. EAS builds the APK in the cloud. When it finishes, open the build link on your Android phone and download/install the APK.
4. Android may ask you to allow installation from that browser. Only install the APK you built from your own Expo project.

For a Play Store release, use the `production` profile, which creates an Android App Bundle (AAB), and follow Google Play's publishing requirements.

## Data and privacy
- Study records are stored locally in the app's SQLite database.
- No account, server, analytics, or cloud sync is configured.
- Uninstalling the app or clearing its storage can remove its local database. Export a backup from **More → Export Backup** first.
- Import a previously exported JSON backup using **More → Import Backup**.

## Important
The exam date is configured as 11 April 2027 for the countdown. Always confirm the current official UPSC notification for dates, eligibility, and application instructions.
