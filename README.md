# Storefront concept sample

**Live:** https://dizang.github.io/studio01-concept/ — static concept only, not a Shopify store and not real commerce.

Static, offline-first concept page created from the currently confirmed project brief. Open `index.html` in a browser.

## What is represented

- California-only initial sales territory and an Instagram-oriented apparel storefront.
- Compact three-piece catalog shown as a horizontal slider: swipe on touch, drag with a mouse, arrows/dots/rail for pointer and keyboard, and a live "Piece n of 3" status for screen readers.
- Scroll is depth-linked rather than flat: hero copy, photo, ghost wordmark, details mark and closing headline each move at a different rate, and a smoothed velocity term gives the page a sense of weight. All of it is driven from one rAF loop reading native scroll.
- Reduced-motion mode flattens every transform, hides the progress line, keeps the slider reachable by native scrolling, and uses an opacity-only entrance. No autoplay loops.
- Without JavaScript the deck stays a normal horizontally scrollable list and the dead arrow/dot controls are hidden, so nothing appears broken.

## What is not real or connected

- “Studio 01,” “Piece 01–03,” and all marketing copy are generic draft content, not approved brand/product names.
- Each `PHOTO` frame is an image brief, not actual product photography. Replace only after the supply chain and garment samples are confirmed.
- No prices, SKUs, specific sizes/colors, shipping rates, delivery estimates, or return terms are represented.
- This folder is a static front-end sample only: no Shopify integration, cart, payment flow, customer data, analytics, forms, or live store.

## Files

- `index.html` — sample storefront page.
- `ds/styles.css` — local design tokens, responsive page styles, and the slider layout.
- `app.css` — scroll-depth layers, slider depth, entrance states, and reduced-motion fallbacks.
- `app.js` — slider controls (buttons, dots, drag, keyboard, rail, status) plus the scroll-depth loop and pointer tilt.
- `responsive-qa-out/full-page-preview.png` — visual review capture; not a required site asset.

## Preview and QA

No packages, remote fonts, CDNs, or external image requests are required. Serve the folder over HTTP (a plain `file://` open still renders, but the slider behaves best over HTTP) and open `index.html`.

Checked on this build, in a real browser at 1440×900 and 390×844:

- Slider reaches all three positions (scrollLeft 0 → 860 → 1329 at 1440 px), dots and the "Piece n of 3" status track it, and the next arrow disables at the end.
- No page-level horizontal overflow at 390 px (`body.scrollWidth` 390 = viewport 390).
- Reduced-motion mode reports `transform: none` on depth layers and hides the progress line while the deck stays scrollable.
- With JavaScript disabled the deck remains a scrollable list and the arrow/dot controls are hidden.
- No console errors or unhandled rejections during the run.

The earlier `qa/motion-smoke-test.js` was removed: it mocked the old grid/reveal DOM and no longer reflected this build, so it was replaced by the browser checks above.
