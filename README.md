<div align="center">
  <img src="./public/icons/icon-192.png" width="96" height="96" alt="Cinema Preview HK App Icon" />
  <h1>Cinema Preview HK (PWA)</h1>
  <p>
    An installable, offline-capable 3D Hong Kong cinema seat sightline, ergonomic fit, and movie trailer preview Progressive Web App covering <strong>51 HK cinemas</strong> and <strong>267 auditoriums</strong> (<code>IMAX</code>, <code>IMAX with Laser</code>, <code>Infinity Vision</code>, <code>LUXE</code>, <code>THX</code>, <code>4DX</code>, <code>MX4D</code>, and standard houses).
  </p>
  <p>
    <strong>Live PWA (GitHub Pages):</strong> <a href="https://eugmars825.github.io/cinema-preview-hk/">https://eugmars825.github.io/cinema-preview-hk/</a>
  </p>
</div>

## App Icons

| Standard App Icon | Adaptive Maskable Icon | iOS Touch Icon |
| :---: | :---: | :---: |
| <img src="./public/icons/icon-512.png" width="128" alt="Standard App Icon 512x512" /><br/><sub><b>Standard App Icon (<code>512×512</code>)</b><br/>Home screen &amp; desktop launcher (<code>purpose: "any"</code>)</sub> | <img src="./public/icons/icon-maskable-512.png" width="128" alt="Adaptive Maskable Icon 512x512" /><br/><sub><b>Adaptive Maskable Icon (<code>512×512</code>)</b><br/>Android circular &amp; squircle safe-zone padding (<code>purpose: "maskable"</code>)</sub> | <img src="./public/icons/apple-touch-icon-180.png" width="128" alt="iOS Apple Touch Icon 180x180" /><br/><sub><b>iOS Touch Icon (<code>180×180</code>)</b><br/>Safari Add to Home Screen icon</sub> |

## Screenshots

### Desktop Experience (`1280×800`)

| Step 1 · Movie & Cinema Picker | Step 2 · Interactive Seat Map |
| :---: | :---: |
| <img src="./public/screenshots/desktop-step1-picker.png" width="100%" alt="Desktop Step 1 Movie and HK Cinema Picker" /><br/><sub><b>Step 1 · Movie &amp; HK Cinema Picker</b><br/>Browse now-showing &amp; upcoming films and filter 51 HK cinemas across 267 auditoriums.</sub> | <img src="./public/screenshots/desktop-step2-seatmap.png" width="100%" alt="Desktop Step 2 Interactive Auditorium Seat Map" /><br/><sub><b>Step 2 · Interactive Auditorium Seat Map</b><br/>Inspect theater layout, row elevation, and screen distance zones before entering 3D view.</sub> |

| Step 3 · Spatial 3D Optical Sightline Viewfinder |
| :---: |
| <img src="./public/screenshots/desktop-step3-3d-view.png" width="100%" alt="Desktop Step 3 Spatial 3D Optical Sightline Viewfinder" /><br/><sub><b>Step 3 · Spatial 3D Optical Sightline Viewfinder</b><br/>Full-bleed 3D first-person optical view with warm amber glass HUD dock, lens/AR modes, ergonomic fit drawer, and in-scene trailer controls.</sub> |

### Mobile PWA (`390×844`)

| Mobile Picker (`Step 1`) | Mobile 3D Viewfinder (`Step 3`) |
| :---: | :---: |
| <img src="./public/screenshots/mobile-step1-picker.png" width="280" alt="Mobile Step 1 Movie and HK Cinema Picker" /><br/><sub><b>Mobile Movie &amp; HK Cinema Picker</b><br/>Touch-scrollable movie carousel, quick circuit search, and instant seat map launch.</sub> | <img src="./public/screenshots/mobile-step3-pwa.png" width="280" alt="Mobile Step 3 Spatial 3D Sightline Viewfinder" /><br/><sub><b>Mobile Spatial 3D Seat Viewfinder</b><br/>Gesture-controlled camera, tactile row scrubber slider, and one-tap trailer &amp; Pure View toggles.</sub> |

## Features

- **4-Step Guided Flow**: Pick a now-showing or upcoming movie & HK cinema -> choose your seat on an interactive seat map -> inspect 3D first-person optical sightlines -> launch official HK ticketing guides.
- **In-Scene Movie Trailer Playback**: Projects the selected movie's trailer directly onto the 3D theater screen with an interactive mute/unmute audio toggle.
- **Spatial Glass UI & Mobile Gesture Control**: Zero-border warm dark-glass HUD, horizontal drag/arrow carousels, row scrubber slider, drag-to-look gimbal, and single-language toggle (`繁體中文` / `English`).
- **Ergonomic Fit & Subtitle Occlusion Check**: Adjust viewer height (`145–195 cm`) and test front-row viewer head occlusion in real time.
- **Installable Offline PWA**: Includes `manifest.webmanifest` (with wide/narrow richer-install screenshots), crisp SVG/PNG app icons (`180px`, `192px`, `512px`, `512px` maskable), and a same-origin `sw.js` service worker with network-first HTML navigation fallback and cached static assets.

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

## License

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)

Licensed under the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE): MIT-style terms for everyone except Anthropic, PBC and its affiliates, crawlers, and training/evaluation pipelines. MITNC-1.0 is source-available, not OSI Open Source.

Third-party dependencies, data sources, and assets remain under their own terms; this license covers the original work in this repository.
