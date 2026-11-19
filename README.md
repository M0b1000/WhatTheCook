# WhatTheCook

A responsive frontend demonstration of the meal-discovery flow in [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), built with React, TypeScript, and Vite. The latest [userflow-v2 snapshots](output/design-snapshots/2026-11-12-userflow-v2/README.md) provide the visual reference.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open the Local URL printed by Vite (normally `http://127.0.0.1:5173`). To check the production output:

```sh
npm run build
npm run preview
```

The build produces static files in `dist/`. No server API, environment variables, account, or external service is required. The development and preview servers bind to loopback by default.

## Try the flow

Open **Settings** from the dashboard header to see the local demo account. **Loved food** opens a two-column gallery based on the [approved gallery design](output/design-snapshots/2026-11-18-loved-food/loved-food-gallery-v2.png). The gallery starts empty. After you choose a main or side, **Your choices** shows your saved selections, most recent first. Choosing a dish twice creates two entries. Back returns to Settings, then the dashboard.

Under **Your choices**, press and hold a saved card until it settles and shows a minus button in the top-left corner. Tap the minus to remove that occurrence, including from the history restored on reload. With a keyboard, focus the card and press Enter or Space to reveal and focus its delete button. Tap outside or press Escape to dismiss it.

- **WhatTheCook?** opens three initial dish cards. Choose a dish immediately or browse past the last one to reach sensory preferences.
- Rate any number of cues from 1–5. Continue to cuisine, protein, and ingredient preferences, then view three refined dishes. Ratings remain independent and survive back navigation.
- **What would help?** opens manually from refined picks or automatically when the batch ends. Different, easier, and familiar each offer one additional three-dish batch. Help me choose offers exactly one dish. Exhaustion offers an explicit manual-hub action and a top-left Back action to reconsider the last recovery dish. Back from any assisted direction reopens the chooser, allowing an explicit change of direction; forward progression never restarts recovery automatically.
- **JustCookIt!** and recovery open the same searchable, categorized hub. Opening a preview records no positive preference. Only **Let's cook it** commits to a dish.
- The full recipe displays ingredients, method, illustrative nutrition, and an optional side. Choosing a side opens its recipe; Back to the main dish returns without another commitment. **Done** opens a confirmation dialog explaining that confirming the selection returns to the main dashboard. **Keep viewing recipe** or Escape closes the dialog and keeps the recipe open; **Confirm & go home** ends choosing and returns Home. This applies to main and side recipes and does not record another selection.

Swipe left to advance and right to revisit the previous card. Desktop users can drag, use the arrow buttons, or focus the card and press Right/Left. Swiping never commits. Advancing beyond the final dish exhausts that batch. Preference cue navigation cycles within the current stage or category; Continue controls stage progression.

Every deck displays the current card plus the cards remaining ahead of it, capped at five visible layers. Two remaining cards show two layers, four show four, and five or more show five. Browsing forward shrinks the stack and browsing backward restores layers. Preference stacks count the active stage or taste category; cycling from the last cue to the first restores that deck's full stack. A final card and the single Help me choose suggestion have no rear layers. This rule applies to initial dishes, refined dishes, assisted recovery, and both preference stages.

Each time a deck opens, its visible cards fly in from the left and land back to front. This includes entering discovery, opening a new preference category or recovery batch, and returning to a deck. On return, the current card lands last and browsing resumes from the saved position. Reduced-motion mode displays the stack immediately.

Recurring preference decks rebuild visibly when advancing beyond the last cue: the last card exits left, the deck briefly clears, and cue faces fly back from the left in reverse order. The first cue lands last, on top of the rebuilt stack. Browsing and rating input pause during the short sequence; category tabs, Continue, and page Back remain available and cancel the animation when leaving that deck. Moving to the previous card keeps the current deck in place. Reduced-motion mode restores the first card immediately, including when enabled during a rebuild. Finite dish batches still advance to the next stage or recovery state when exhausted.

Each discovery stage has one primary footer action. Stages 1 and 4 use **Let's cook it**, Stage 2 uses **Continue**, and Stage 3 uses **Show my dishes**. The separate rejection and next-cue/card buttons remain absent from these footer rows. Assisted recovery retains **Not this one** alongside **Let's cook it**.

On short phones, the dashboard scales its illustration to keep both entry choices visible. Discovery cards also size their photos to the available height. Longer content, including rating history and full recipes, scrolls vertically. The gallery retains two columns on narrow screens and wraps dish names below each photo.

Top-left Back follows actual page-visit history, including header links, on every applicable page except the main dashboard. The dashboard never shows Back. The hub returns to Home, the recovery chooser, or an apology according to its entry point. Previews return to the filtered hub, full recipes return to their selecting page, and sides return to the main recipe. Page positions, categories, and search are restored; ratings, skips, and selection records are not undone by ordinary Back navigation. Card swipes and control edits stay within a page and do not add history entries. Repeated Back presses move through earlier pages instead of toggling between two screens. This dashboard exception applies on initial load, after using the logo, after returning from another page, and after confirming Done. Confirmed Done ends the flow and clears navigation history.

## Demonstration boundaries

The user approved mobile-first responsive React/TypeScript, three-dish batches, optional independent 1–5 ratings, and short swipe/selection animations as **provisional demo choices**. Reduced-motion preferences disable animations. These choices do not settle later recommendation, profile, storage, or recipe-source decisions.

All dishes and recommendation batches are local fixtures in `src/data.ts`. The demo makes no recommendation, context-inference, or AI calls. Ratings and skipped refined dishes are retained in current-session state, but do not rank the fixture batches. Explicit commitments record a recipe ID, ISO selection timestamp, and source. The gallery displays these choices. A preview, rating, or Done confirmation adds no entry.

The demo stores selection history in this browser's local storage so it survives reloads. When browser storage is unavailable, the gallery uses the current page's in-memory choices. Navigation and ratings reset on reload. The read-only account represents the local demo profile.

Recipe details and nutrition are illustrative. The gallery uses four cropped photographs from its approved design snapshot. Other dish images reuse SVG viewports from three existing concept PNGs. Related fixtures share images. The mascot and icons are native SVG, and Nunito fonts are bundled locally. All runtime assets are local.

## Validation

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Unit tests cover the four stages, independent ratings, bounded recovery, retained skips, preview/commit separation, duplicate commit events, selection timestamps, side navigation, and Done semantics. Playwright tests exercise actual controls at mobile and desktop sizes, including touch swipes, keyboard navigation, search, empty results, and horizontal overflow. Deck checks cover remaining-card counts across all routes, category changes, cue wrapping, and the five-card cap using an expanded test-only fixture. Animation checks cover reverse return order, staggered left entry, repeated input, navigation cancellation, and reduced-motion handling. Navigation checks include dashboard Back visibility and main/side Done confirmation, cancellation, and keyboard focus. Browser tests start a local Vite server unless one is already running on port 5173.

The narrow-screen browser checks follow a journey at 280 CSS pixels wide and measure rendered text and controls for clipping. At 320 × 568 and 360 × 640, they also check that both dashboard choices fit before scrolling and that the recovery illustration leaves its heading clear.

## Source layout

| File | Responsibility |
| --- | --- |
| `src/App.tsx` | Screens, accessible controls, and navigation |
| `src/flow.ts` | Pure flow state, page-visit history, and transitions |
| `src/data.ts` | Typed demonstration recipes, cues, and fixed batches |
| `src/styles.css` | Responsive theme, layouts, and reduced-motion behavior |
| `src/components/Artwork.tsx` | Snapshot photo viewports, SVG mascot, and icons |
| `src/components/SwipeCard.tsx` | Card stacks, swipe and keyboard browsing, and recurring-deck rebuild animation |
| `src/flow.test.ts` | Flow regression tests |
| `tests/frontend.spec.ts` | Browser journey and interaction checks |

The first frontend implementation is tracked in [issue #7](https://github.com/M0b1000/WhatTheCook/issues/7). The remaining-card stack refinement is tracked in [issue #9](https://github.com/M0b1000/WhatTheCook/issues/9).

Dashboard navigation and Done confirmation are tracked in [issue #11](https://github.com/M0b1000/WhatTheCook/issues/11).
