---
version: alpha
name: Rust Letterbox
description: "A warm, tactile dark style for camera and video tools: a pure black stage letterboxed between two flat rust bands, chunky rounded-heavy type, tiny all-caps labels under bold glyphs, and one vermilion capsule that straddles the seam between stage and band. Amber means 'on', lime means 'confirm', and a white pill with a vermilion glyph marks the thing that plays or records."
colors:
  primary: "#FF3D0A"
  accent: "#FFC31F"
  dark:
    band: "#7C2100"
    band-deep: "#5A1700"
    stage: "#060606"
    panel: "#161514"
    panel-hi: "#22201E"
    scrim: "#0000006B"
    hairline: "#FFFFFF1A"
    ink: "#FFFFFF"
    secondary: "#FFFFFF9E"
    tertiary: "#FFFFFF61"
    vermilion: "#FF3D0A"
    amber: "#FFC31F"
    lime: "#7CC62E"
typography:
  figure: { fontFamily: SF Pro Rounded, fontSize: 52px, fontWeight: 800, lineHeight: 1.0, letterSpacing: 0px }
  display: { fontFamily: SF Pro Rounded, fontSize: 34px, fontWeight: 800, lineHeight: 1.1, letterSpacing: 0px }
  caption-burn: { fontFamily: SF Pro Rounded, fontSize: 24px, fontWeight: 800, lineHeight: 1.15 }
  card-title: { fontFamily: SF Pro Rounded, fontSize: 21px, fontWeight: 800, lineHeight: 1.2 }
  capsule: { fontFamily: SF Pro Rounded, fontSize: 18px, fontWeight: 800, lineHeight: 1.0 }
  band-title: { fontFamily: SF Pro Rounded, fontSize: 17px, fontWeight: 800, lineHeight: 1.0 }
  row-title: { fontFamily: SF Pro Rounded, fontSize: 16px, fontWeight: 800, lineHeight: 1.2 }
  body: { fontFamily: SF Pro Rounded, fontSize: 15px, fontWeight: 700, lineHeight: 1.3 }
  chip: { fontFamily: SF Pro Rounded, fontSize: 13px, fontWeight: 800, lineHeight: 1.0 }
  meta: { fontFamily: SF Pro Rounded, fontSize: 12.5px, fontWeight: 700, lineHeight: 1.3 }
  caps: { fontFamily: SF Pro Rounded, fontSize: 11px, fontWeight: 800, lineHeight: 1.0, letterSpacing: 0.9px }
  rail-label: { fontFamily: SF Pro Rounded, fontSize: 9.5px, fontWeight: 800, lineHeight: 1.0, letterSpacing: 0.4px }
rounded:
  stage: 0px
  clip: 10px
  thumb: 12px
  tile: 20px
  card: 24px
  capsule: 9999px
  key: 9999px
spacing:
  margin: 16px
  text-margin: 20px
  band-top: 40px
  band-bottom: 52px
  straddle-offset: 26px
  capsule-height: 56px
  key-size: 50px
  card-padding: 18px
  card-gap: 14px
  rail-gap: 22px
---

# Design System: Rust Letterbox (iOS)

All dimensions are iOS points (front matter writes `px`; 1px = 1pt). Reference device: iPhone 17 Pro, 402pt wide. Demo product: **Rustle**, a pocket film studio.

## 1. Visual Theme & Atmosphere

Rust Letterbox looks like a viewfinder held in a warm leather grip. Every screen is the same three-part sandwich: a flat **rust band** (`#7C2100`) under the status bar, a square-edged **black stage** (`#060606`) that holds all content, and a second rust band above the home indicator. The bands are flat colour only — no gradients, shadows or texture.

The signature move is **the straddle**: the primary action is a 56pt vermilion capsule (`#FF3D0A`) centred exactly on the seam between the stage and the lower band, half on black, half on rust. It is flanked by two 50pt round keys — a black one on the left (dismiss / settings) and a deep-rust one on the right (utility). Nothing else is allowed to cross the seam.

Type is one family, SF Pro Rounded, almost always at heavy weight. Icons are bold filled glyphs with a **9.5pt all-caps label** directly beneath — a camera's engraved dial labels. State is expressed by colour, never by a container: amber (`#FFC31F`) means a toggle is on or a thing is selected, lime (`#7CC62E`) confirms, vermilion acts or cancels.

**Key Characteristics:**
- Rust band / black stage / rust band on every screen; stage corners are square (0pt radius)
- Vermilion 56pt capsule + two 50pt round keys straddling the lower seam, offset −26pt
- Band chips: 26pt deep-rust (`#5A1700`) capsules left and right, heavy 17pt title or timecode centred
- SF Pro Rounded heavy everywhere; timecodes and figures use monospaced digits
- Glyph + 9.5pt caps label pairs; active pair turns amber, no pill behind it

## 2. Color Palette & Roles

### Structure
- **Band** `#7C2100` — top and bottom letterbox bands; also low-value chart bars and the audio track badge.
- **Band Deep** `#5A1700` — chips inside the band, the right-hand round key.
- **Stage** `#060606` — the only content background.
- **Panel** `#161514` / **Panel Hi** `#22201E` — stat cards, tiles, track wells.
- **Scrim** black 42% — capsules floating over footage (sound pill, zoom pill, mode pill).
- **Hairline** white 10%, 0.5pt — row separators only, inset to the text edge.

### Signal colours
- **Vermilion** `#FF3D0A` — the straddling capsule, record dot, waveform, bars above average, cancel capsule, the glyph inside white pills.
- **Amber** `#FFC31F` — active rail/tool item, selected clip frame and handles, focus bracket, "today" bar, DRAFT tags, burned-in text track.
- **Lime** `#7CC62E` — confirm capsule and EXPORTED tags. Nothing else.
- **White** — primary text, glyphs, the live-control pill, playhead, zoom knob.

### Text
- Ink `#FFFFFF`; Secondary white 62% (caps labels, greetings); Tertiary white 38% (meta, axis labels).

## 3. Typography & Hierarchy

| Role | Font | Size | Weight | Tracking | Use |
|---|---|---|---|---|---|
| Figure | SF Pro Rounded | 52pt | 800 | 0 | Headline stat, monospaced digits |
| Display | SF Pro Rounded | 34pt | 800 | 0 | Screen title on the stage |
| Caption Burn | SF Pro Rounded | 24pt | 800 | 0 | On-footage text overlay, lowercase |
| Card Title | SF Pro Rounded | 21pt | 800 | 0 | Featured reel title |
| Capsule | SF Pro Rounded | 18pt | 800 | 0 | Straddling capsule label |
| Band Title | SF Pro Rounded | 17pt | 800 | 0 | Centre of the top band; timecode |
| Row Title | SF Pro Rounded | 16pt | 800 | 0 | Reel rows |
| Caps | SF Pro Rounded | 11pt | 800 | +0.9 | Section labels, tags (10pt) |
| Rail Label | SF Pro Rounded | 9.5pt | 800 | +0.4 | Under every rail / tool glyph |

Principles: never lighter than bold. All-caps is reserved for labels of 11pt and below; titles are sentence or title case. Anything that counts time uses `.monospacedDigit()`.

## 4. Component & Surface Craft

- **Top band**: 40pt row, 16pt side margins. Left and right chips (26pt tall, 14pt horizontal padding, optional 11pt heavy glyph); centred 17pt title.
- **Straddle bar**: lives in the 52pt bottom band, offset −26pt. Capsule 168×56 with shadow `vermilion 35% / r14 / y6`; round keys 50pt with shadow `black 35% / r8 / y4`; 30pt side margins.
- **Decision band** (editing a single property): no straddle. A 62×38 vermilion ✕ capsule left, lime ✓ capsule right, amber caps label + white value centred.
- **Rail**: vertical stack on the stage's trailing edge, 60pt wide column, 22pt gap, 22pt bold glyph + caps label, soft black text shadow so it survives bright footage.
- **Scrim pills**: 36pt (sound, zoom) or 46pt (mode) capsules of 42% black. The mode pill's selected segment is an 84×46 white capsule with a vermilion glyph.
- **Look swatch**: 60pt circle of imagery, 12pt heavy label, 14pt gap; row bleeds off the trailing edge (clipped to the stage width, never widening it).
- **Featured reel**: 164pt tall, 22pt radius, bottom-half black gradient, solid amber tag top-left, white play pill bottom-right.
- **Reel row**: 84×56 thumbnail (12pt radius) with a duration capsule, title + meta, tinted status tag (16% fill).
- **Clip strip**: 52pt tall filmstrip, 10pt radius; selected clip gains a 3pt amber frame with 12pt amber handles and dark grip lines; others drop to 72% opacity.

## 5. Layout, Spacing & Rhythm

- Stage content margin 16pt for cards, 20pt for free-standing text.
- Card padding 18pt, card gap 14pt, tile gap 10pt.
- Keep the bottom 40pt of the stage free on straddle screens so the capsule never covers content.

## 6. Data, Media & Interactive States

- **Bars**: 24pt-wide full capsules. Below average = Band rust, at/above average = Vermilion, today = Amber with an amber value above and a white weekday below.
- **Waveform**: 2pt vermilion bars on a 4pt pitch inside a Panel well, 10pt radius.
- **Playhead**: 2pt white line with a 12×14 white capsule head; always horizontally centred.
- **Viewfinder aids**: thirds grid in white 22% at 0.75pt; focus bracket is four amber corner strokes, 2.5pt, round caps, sized to sit outside its subject (156pt around the sun).
- **Active / selected**: amber glyph + label, or white ring on swatches. Disabled: 38% opacity. Pressed: scale 0.96.

## 7. Do's & Don'ts

**Do**
- Keep both rust bands on every screen, flat and unadorned.
- Let exactly one row of controls straddle the lower seam.
- Pair every standalone glyph with a caps label.
- Use amber for state, vermilion for action, lime for confirmation — one meaning each.

**Don't**
- Don't round the stage corners or float it as a card.
- Don't add gradients, blur or glass to the bands; scrim pills are plain 42% black.
- Don't use regular or medium weights, or any serif.
- Don't draw pills behind active rail items — colour alone carries state.
