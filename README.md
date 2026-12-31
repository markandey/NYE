# New Year Countdown

**Live:** [markandey.github.io/NYE](https://markandey.github.io/NYE/)

Offline-capable Progressive Web App countdown clock for New Year's Eve.

The clock counts down to the next 1 January at 00:00:00 in the browser's local time zone, works every year without a hard-coded date, and celebrates after midnight. Themes include split-flap, nixie, neon, 7-segment LED, VFD, retro LCD, minimal, analog, gold champagne, and matrix.

## GitHub Pages

This project is meant to be served from a project site at:

`https://markandey.github.io/NYE/`

Asset paths, the web app manifest `start_url` / `scope`, and the service worker registration are relative, so the same files work at `/` locally and under the `/NYE/` subpath.

On push to `main`, `.github/workflows/pages.yml` runs the unit tests and deploys the static site with GitHub Pages (`build_type: workflow`).

## Local use

```bash
npm install
npm test
npm start
```

`npm test` rebuilds `js/app.bundle.js` for older Chromium browsers and checks that the shipped scripts stay within ES2017.

Then open `http://127.0.0.1:4173/NYE/`.

Sound stays off until you turn it on. Use **Preview** to rehearse the last few seconds before the big countdown, the finale, and the celebration. The finale defaults to the last 30 seconds and can be set to 10, 30, or 60 seconds.

## Fonts

Self-hosted fonts are licensed under the SIL Open Font License. See `fonts/licenses/`.
