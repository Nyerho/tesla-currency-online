#!/usr/bin/env bash
set -euo pipefail
rm -rf dist
mkdir -p dist
for item in ./*; do
  case "$item" in
    ./dist) continue ;;
    *) cp -R "$item" dist/ ;;
  esac
done
shopt -s dotglob nullglob
for item in .[!.]*; do
  case "$item" in
    .git|.gitignore|dist) continue ;;
    *) cp -R "$item" dist/ ;;
  esac
done

node <<'NODE'
const fs = require('fs');
const keys = {
  firebaseApiKey: 'FIREBASE_API_KEY',
  firebaseAuthDomain: 'FIREBASE_AUTH_DOMAIN',
  firebaseProjectId: 'FIREBASE_PROJECT_ID',
  firebaseStorageBucket: 'FIREBASE_STORAGE_BUCKET',
  firebaseMessagingSenderId: 'FIREBASE_MESSAGING_SENDER_ID',
  firebaseAppId: 'FIREBASE_APP_ID',
  firebaseMeasurementId: 'FIREBASE_MEASUREMENT_ID',
  firebaseGodAdminUid: 'FIREBASE_GOD_ADMIN_UID',
  firebaseGodAdminEmail: 'FIREBASE_GOD_ADMIN_EMAIL'
};
const config = Object.fromEntries(Object.entries(keys).map(([runtimeKey, envKey]) => [runtimeKey, process.env[envKey] || '']));
fs.writeFileSync('dist/runtime-config.js', `globalThis.TESLA_RUNTIME_CONFIG=${JSON.stringify(config)};\n`);
NODE

for html in dist/*.html; do
  sed -i 's#</head>#<script src="runtime-config.js"></script></head>#' "$html"
done
