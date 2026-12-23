# TeslaBroker static site

This repository is a static multi-page website. Cloudflare Pages serves the HTML, CSS, JavaScript, and assets directly; Firebase remains the browser-side authentication and Firestore backend.

## Deploy with Cloudflare Pages

Create a Pages project from this repository with the following settings:

- **Framework preset:** None
- **Root directory:** `/`
- **Build command:** leave blank
- **Build output directory:** `/` (the repository root)

No Node.js build step is required. Cloudflare Pages automatically reads the root-level [`_headers`](_headers) file during deployment and provides clean URLs for the HTML pages.

Cloudflare Pages clean URLs serve `/dashboard`, `/login`, `/register`, and the other page paths directly from their corresponding `.html` files. The root URL is served by `index.html` automatically. There are no custom HTML rewrites because rewriting a clean URL back to `.html` creates a redirect loop on Pages.

## Firebase configuration

Firebase is initialized in `firebase-client.js` using the web configuration for project `tsxx-1f467`. Browser Firebase configuration is not a server secret. Do not add Firebase Admin credentials, service-account JSON, or private keys to this repository or to client-side Cloudflare environment variables.

The current site does not contain a server/API layer. If server-side Firestore access is added later, it must be implemented separately as a Cloudflare Worker or another protected service rather than exposing Admin SDK credentials in Pages assets.

## Local verification

From the repository root:

```sh
python3 -m http.server 4173
```

Then verify the root page and clean aliases:

```sh
curl -I http://127.0.0.1:4173/
curl -I http://127.0.0.1:4173/login.html
curl -I http://127.0.0.1:4173/register.html
```

Python’s simple server does not provide Cloudflare Pages clean-URL behavior; verify clean URLs in a Cloudflare Pages preview/deployment.
