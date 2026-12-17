# Cinema Preview HK (PWA)

An installable, offline-capable 3D Hong Kong cinema seat sightline, ergonomic fit, and movie trailer preview Progressive Web App covering **51 HK cinemas** and **267 auditoriums** (`IMAX`, `IMAX with Laser`, `Infinity Vision`, `LUXE`, `THX`, `4DX`, `MX4D`, and standard houses).

**Live PWA (GitHub Pages):** https://eugmars825.github.io/cinema-preview-hk/

## Features

- **4-Step Guided Flow**: Pick a now-showing or upcoming movie & HK cinema -> choose your seat on an interactive seat map -> inspect 3D first-person optical sightlines -> launch official HK ticketing guides.
- **In-Scene Movie Trailer Playback**: Projects the selected movie's trailer directly onto the 3D theater screen with an interactive mute/unmute audio toggle.
- **Spatial Glass UI & Mobile Gesture Control**: Zero-border warm dark-glass HUD, horizontal drag/arrow carousels, row scrubber slider, drag-to-look gimbal, and single-language toggle (`繁體中文` / `English`).
- **Ergonomic Fit & Subtitle Occlusion Check**: Adjust viewer height (`145–195 cm`) and test front-row viewer head occlusion in real time.
- **Installable Offline PWA**: Includes `manifest.webmanifest`, crisp SVG/PNG app icons (`180px`, `192px`, `512px`, `512px` maskable), and a same-origin `sw.js` service worker with network-first HTML navigation fallback and cached static assets.

## Install as an App (PWA)

- **iOS (Safari)**: Open https://eugmars825.github.io/cinema-preview-hk/ -> Share -> **Add to Home Screen**.
- **Android / Desktop (Chrome / Edge)**: Open the site -> click the browser's **Install Cinema Preview HK** prompt in the address bar / menu.

## Local Development & Verification

```bash
npm ci
npm run typecheck
npm run build
npm run preview
```
