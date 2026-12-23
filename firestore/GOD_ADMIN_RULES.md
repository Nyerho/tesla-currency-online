# Tesla Currency Online administrator rules

## Identity

The first administrator is the Firebase Auth account identified by `FIREBASE_GOD_ADMIN_UID` and `FIREBASE_GOD_ADMIN_EMAIL` in the Cloudflare Pages build environment. Create the corresponding Firestore document at `admins/{FIREBASE_GOD_ADMIN_UID}` with `active: true`, `role: "god_admin"`, and `permissions: ["*"]`. Never store its password in Firestore, source control, seed files, or browser code.

## Access model

A signed-in user can access only their own profile and financial records. An active administrator document grants access to the admin console. The God Admin identity is additionally allowed to manage administrator documents. Firestore rules—not hidden UI controls—enforce these permissions.

## Collections

The application uses `users`, `admins`, `investments`, `deposits`, `withdrawals`, `trades`, `auditLogs`, and `siteContent`. Users can submit their own pending deposits and withdrawals. Administrators manage balances, investments, approvals, trades, funding instructions, site content, and audit records. Audit records are append-only from the client.

## Deployment

Set the Cloudflare Pages variables, deploy `firestore/firestore.rules` to the new Firebase project, create the Firebase Auth administrator account, and create its matching `admins/{uid}` document before opening `admin.html`.
