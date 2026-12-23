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
  esac
  cp -R "$item" dist/
done
