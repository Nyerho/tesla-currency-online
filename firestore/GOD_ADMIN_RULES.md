# TeslaBroker God Admin Rules

## Identity

The God Admin is the Firebase Auth account `admin@tsx.xyz` with UID/document ID `pJHXvt6VTYVFRlAgxAcZugD3QyG2`. The corresponding Firestore document belongs in `admins/pJHXvt6VTYVFRlAgxAcZugD3QyG2` with `role: god_admin`, `active: true`, and `permissions: ["*"]`. The password is never stored in Firestore, source control, seed files, or browser code.

## Roles

| Role | Scope | Rules |
| --- | --- | --- |
| `user` | Own profile and own financial records | May read and update permitted profile fields; cannot change role, status, KYC state, balances, or approval fields. |
| `admin` | Operational administration | May read active operational collections and create append-only audit records. |
| `god_admin` | Full platform control | May manage admins, users, content, financial records, approvals, settings, and emergency operations. All actions remain auditable. |

## God Admin responsibilities

The God Admin owns platform integrity, not merely the ability to click every control. Responsibilities include maintaining administrator access, reviewing KYC and financial approvals, protecting user data, supervising balances and investment records, managing public content and rates, reviewing audit logs, handling incidents, and offboarding administrators.

The God Admin must use least-privilege delegation, avoid approving their own high-risk financial changes when a second reviewer is available, preserve evidence, and never erase audit history to conceal a mistake. Emergency actions must be followed by a documented reason and retrospective review.

## Collection rules

`admins` contains authorized administrator profiles. Only the God Admin may create, update, or deactivate admin records. `users` contains profiles for Firebase Auth users. A successful registration creates one `users/{auth.uid}` profile with role `user`, active status, pending KYC status, and timestamps. Users cannot elevate their own role or alter their own status/KYC state. `auditLogs` is append-only: active admins may read and create, but no client may update or delete. Other operational collections are readable by active admins and writable only by the God Admin in the current baseline.

## Approval and audit

Record actor, action, target collection/document, reason, timestamp, and outcome for admin creation/deactivation, KYC decisions, investment/deposit/withdrawal approvals, balance adjustments, user suspension, deletion, settings changes, and emergency interventions. Keep approvals evidence-based and apply a second-person review for unusual or high-value actions.

## Security

Keep Firebase Admin service-account credentials server-side only. Use MFA for the God Admin account, rotate credentials after any suspected exposure, disable accounts immediately during offboarding, and preserve audit records during incidents. A UI button hidden in `admin.html` is not a permission boundary; Firestore rules and any server API must enforce the rule.

## Deployment note

Deploy `firestore/firestore.rules` before using the client-side one-time bootstrap in `firebase-client.js`. The supplied account can then sign in through `login.html`; the bootstrap creates/merges the God Admin document and its corresponding `users/{uid}` profile.
