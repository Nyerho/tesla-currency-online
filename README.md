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

## Brevo email notifications

The Cloudflare Pages Function at `functions/api/notifications.js` sends authenticated email notifications through Brevo. The Brevo API key is used only by the server-side function; never put it in JavaScript, `runtime-config.js`, or a committed file.

In **Cloudflare Pages → Settings → Variables and Secrets**, add these values for both Production and Preview:

```env
BREVO_API_KEY=...          # Secret; paste the API key from Brevo
BREVO_SENDER_EMAIL=...     # Verified sender address in Brevo
BREVO_SENDER_NAME=...      # Optional; defaults to Tesla Account Notifications
BREVO_REPLY_TO=...         # Optional; defaults to the sender address
```

If the mails land in spam, follow [EMAIL-DELIVERY.md](EMAIL-DELIVERY.md). The sender domain needs SPF, DKIM and DMARC records at the DNS host (Dynadot).

The function also uses the existing `FIREBASE_API_KEY` and `FIREBASE_PROJECT_ID` settings to validate Firebase ID tokens and look up authorized account records. After adding the Brevo values, redeploy the Pages site so the function can send mail. Before configuration, notification attempts safely return “Brevo is not configured yet”; they do not block sign-in or a transaction.

Notifications are wired for sign-in, new-account welcome, deposit and withdrawal submissions, final deposit/withdrawal/investment decisions, admin main-balance credits/debits, investment profit/loss adjustments, account verification status changes, and withdrawal verification codes. Account email-verification links are sent by Firebase Authentication using its configured email template; Brevo sends the surrounding account and verification-status notices.

Keep Brevo sender authentication/domain configuration current in Brevo. Delivery can only succeed after the sender address has been verified there.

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
