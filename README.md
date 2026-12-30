# TUNILOV

A mobile-first social discovery prototype combining a personalized feed, short videos, discovery, messaging and profile experiences.

## Project status
This first milestone is a deployable frontend prototype. It uses sample content and local UI state; real accounts, persistent data, uploads, chat delivery, matching and live audio/video require backend services and are not represented as working yet.

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Android APK
The GitHub Actions workflow **Android APK** creates an installable debug APK and attaches it to a GitHub Release on each push to `main`.

## Web deployment
The **Deploy web app** workflow publishes the Vite build to GitHub Pages.

- Android package: `com.tunilov.app`
- App name: `TUNILOV`

## Privacy and legal release status

The app is intentionally gated by `VITE_DATA_TRANSFER_AUTHORIZED=false` until Tunisian cross-border data-transfer authorisation or an approved alternative hosting arrangement is documented. See [the privacy compliance release checklist](docs/PRIVACY_COMPLIANCE.md) before enabling production access.
