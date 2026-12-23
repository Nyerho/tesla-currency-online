# Firestore configuration

This directory contains the Firebase web configuration and Firestore rules/indexes for the Tesla site.

## Security

The Firebase web config is safe to expose in browser code. The Firebase Admin service-account JSON is **server-only** and must never be committed, placed under `assets/`, or sent to the browser. Keep the supplied service-account JSON in a password manager or local ignored storage.

## Cloudflare Pages and Firebase

The site is deployed as a static Cloudflare Pages project. The browser-side Firebase web configuration is initialized directly by `firebase-client.js`; no Firebase Admin credentials are needed by Pages.

The current repository does not include a server-side Firestore API. Keep `FIREBASE_*` Admin SDK values out of Cloudflare Pages assets and browser-visible environment variables. If an API is added later, run it as a protected Cloudflare Worker or another server-side service.

The current repository is a static HTML site and does not yet include a serverless Firestore API. These files prepare the project for adding that API without leaking credentials.
