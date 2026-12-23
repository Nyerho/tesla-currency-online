# Tesla Currency Online

This repository is a static multi-page website. Cloudflare Pages serves the HTML, CSS, JavaScript, and assets directly; Firebase remains the browser-side authentication, Firestore, and Storage backend.

## Deploy with Cloudflare Pages

Use these settings:

- **Framework preset:** None / Other
- **Root directory:** `/`
- **Build command:** `bash build-static.sh`
- **Build output directory:** `dist`

The build script reads the Cloudflare Pages variables listed below, creates `dist/runtime-config.js`, and injects it into every HTML page before Firebase modules load.

## Cloudflare variables

Set these for both Production and Preview:

```env
FIREBASE_API_KEY=...
FIREBASE_AUTH_DOMAIN=...
FIREBASE_PROJECT_ID=...
FIREBASE_STORAGE_BUCKET=...
FIREBASE_MESSAGING_SENDER_ID=...
FIREBASE_APP_ID=...
FIREBASE_MEASUREMENT_ID=...
FIREBASE_GOD_ADMIN_UID=...
FIREBASE_GOD_ADMIN_EMAIL=...
```

The Firebase Web App values are client-visible configuration, not service-account secrets. Never add a Firebase Admin SDK private key or service-account JSON to Pages assets or browser code.

## Firebase setup

Deploy `firestore/firestore.rules` to the new Firebase project. Create the first administrator document in `admins/{FIREBASE_GOD_ADMIN_UID}` with `active: true`. The administrator document ID must match the Firebase Auth user UID. The admin UI uses that document to authorize access to `admin.html`.

## Local verification

```sh
python3 -m http.server 4173
```

For a Cloudflare-style package check:

```sh
./build-static.sh
find dist -maxdepth 1 -type f | sort
rm -rf dist
```
