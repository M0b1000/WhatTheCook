# WhatTheCook

A responsive frontend demonstration of the [WhatTheCook meal-discovery flow](PROJECT_CONTEXT.md), built with React, TypeScript, and Vite. For the current dashboard artwork, tier colours, and card animations, see the [frontend design decisions](FRONTEND_DESIGN_DECISIONS.md). The [12 November concept snapshots](output/design-snapshots/2026-11-12-userflow-v2/README.md) show the earlier screen designs.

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

The resting tomato chef has a floating white **“whats on your mind?”** cloud, a moving white arrow, and a softly pulsing white outline. Tap the chef or cloud, or focus either and press Enter or Space, to open the meal choices. The cues disappear as the hat tips and the view zooms in. Two buttons float into the centre on Free, and Premium adds **plan my week!**. Reduced motion keeps the cues still and shows the choices immediately.

Open **Settings** from the dashboard header to switch between the Free and Premium demo accounts. The demo opens on Free on your first visit and remembers the selected account in this browser. **Loved food** opens a two-column gallery based on the [approved gallery design](output/design-snapshots/2026-11-18-loved-food/loved-food-gallery-v2.png). Free starts with your existing saved choices, or an empty gallery on a fresh browser. Premium starts with sample choices. After you choose a main or side, **Your choices** shows your saved selections, most recent first. Choosing a dish twice creates two entries. Back returns to Settings, then the dashboard.

Under **Your choices**, press and hold a saved card until it settles and shows a minus button in the top-left corner. Tap the minus to remove that occurrence, including from the history restored on reload. With a keyboard, focus the card and press Enter or Space to reveal and focus its delete button. Tap outside or press Escape to dismiss it.

- **what should I cook?** opens three initial dish cards on Free. Premium adds **Balance my week** ahead of those three. Choose a dish immediately, or browse past the last one and tap **Choose flavours & textures** inside the end frame to reach sensory preferences.
- Rate any number of cues from 1–5. Use **Choose cuisines & ingredients** to reach cuisine, protein, and ingredient preferences, then **Find my dishes** to view three refined dishes. Ratings remain independent and survive back navigation.
- **What would help?** opens manually from refined picks or through **What else can I try?** inside the refined deck’s end frame. Different, easier, and familiar each offer one additional three-dish batch. Their end frames offer **Continue** to the apology, where **I’ll do it myself** opens the manual hub. Help me choose offers exactly one dish; **Not this one** opens the apology directly. Back from the apology restores the recovery end frame or the single Help me choose dish. Back from any assisted direction reopens the chooser, allowing an explicit change of direction; forward progression never restarts recovery automatically.
- **I know what to cook!** and recovery open the same searchable, categorized hub. Opening a preview records no positive preference. Only **Let's cook it** commits to a dish.
- The full recipe displays ingredients, method, illustrative nutrition, and serving count. Premium also offers optional sides. Each side opens in preview and requires its own **Let's cook it** selection. Back from the selected side opens its preview, followed by the main recipe. **Done** opens a confirmation dialog explaining that confirming the selection returns to the main dashboard. **Keep viewing recipe** or Escape closes the dialog and keeps the recipe open; **Confirm & go home** ends choosing and returns Home. This applies to main and side recipes and does not record another selection.

### Compact page headers

Discovery shows four small progress bars above a compact title: **Dishes for you**, **Flavours & textures**, **Cuisines & ingredients**, then **Your matches**. Yellow bars accumulate from one to four as you advance; the remaining bars stay muted. Stage information remains available to assistive technology as **Stage N of 4**, without visible stage labels, eyebrow labels, or subheadings.

Recovery shows **What would help?**, followed by the chosen option as the assisted result title, including **Help me choose** and Premium’s **Something cheaper**. The exhausted state uses **Sorry, no match this time**. The manual page is titled **Recipe hub**; its dashboard entry remains **I know what to cook!**. Recovery and hub headers contain only their title, with no progress bars or secondary heading copy.

Discovery titles are a little larger and the four progress bars smaller, with the same positions, order, tight spacing, and natural wrapping. Recovery and other non-stage compact titles retain their size. Descriptions inside recovery options, card details, end frames, navigation, and guidance remain available. Swaps, recipe previews, full recipes, weekly plans, and account headers retain their existing presentation.

See the [FigJam compact-header and card-size reference](https://www.figma.com/board/y5OIUfZz7tL4bGtCU0CSKq/WhatTheCook-userflow?node-id=104-420) for the title, progress, and stable-card rules linked to their flow nodes.

### Contextual guide

Home keeps its existing chef and reveal cues, with no guide overlay. As you explore the demo, short guide groups explain controls when you first encounter them. A dimmed screen spotlights the live target, with a cloud-shaped explanation and an arrow. Wait for a deck's entrance animation to finish before its guide appears.

Tap the screen, spotlight, or callout to advance the explanation, or use **Back** and **Next** beside the step counter. The last tip uses **Got it**. Those actions operate the guide only: they never swipe a card, add a rating, select a dish, navigate, or export a file. Completing a group closes its overlay; another group can appear when its feature is encountered. Keyboard users can operate the guide controls; Escape behaves like **Skip guide**. The guide respects reduced motion and follows its target as the responsive layout changes.

The shared groups cover dish browsing and **Let's cook it**, optional ratings in Stage 2, category tabs in Stage 3, their progression actions, and the difference between browsing a hub recipe and committing from its preview. At **What would help?**, one guide outlines the whole recovery-options group in both tiers. It introduces directions based on how you feel or what you fancy and explains that **I’ll do it myself** opens the recipe hub. This group appears once per opening across tier changes, replacing the separate Premium **Something cheaper** tip.

Premium introduces the balancing card and **Discover more**, eligible **Spice it up** offers, whole-recipe prices, optional sides, the weekly plan and PNG export, and cooking stats when you encounter those features. The balancing guide explains that the card helps balance recent picks and that **Discover more** offers more balancing options. The concept is not restricted to vegetable dishes; the current demo still uses vegetable fixtures. Optional Premium groups wait until their first target is in view; the guide does not jump down the page to unseen features.

The first Premium deck introduces **Explore the deck**, **Found your meal?** with **Let's cook it**, **Balance your week**, **Discover more balancing options**, then **A price for the whole recipe**. The balancing group has two steps: first the whole **Balance my week** card, explaining its purpose, then the separate **Discover more** button, explaining the expansion. Price follows as its own tip. If you already completed shared dish guidance on Free in this opening, the Premium sequence starts with the whole balancing card, then its button and price. The deck and vegetable demo fixtures are unchanged.

**Skip guide** suppresses all remaining groups for the current opening. Open Settings and choose **Replay guide** to clear seen and skipped tips. This control has no right-arrow icon. Replay stays in Settings and confirms **“Guide restarted. Tips will appear as you explore.”** Visit the relevant page or control yourself to see its guidance again.

Guide progress stays in memory. Reloading or reopening the demo, including restoring a page from the browser's back-forward cache, starts fresh. Returning Home, confirming recipe Done, or switching tiers does not reset it. Shared tips appear once across both tiers within the same opening. Guide interactions do not change stored selections, ratings, or navigation history.

### Try Premium

Use **Try Premium** at the top right of any Free page to compare the four shared feature groups and all six Premium additions. The button uses the existing gold-striped chef hat, tilted 30 degrees clockwise, with a brief shake that stops after two cycles. Reduced motion keeps the hat still. On small screens, the accessible brand name remains available while its icon leaves space for the entry button and Settings or Back.

The comparison displays **£2.99/month** or **£19.99/year**. **Get Premium** switches to the existing local Premium demo account and opens its resting dashboard. No payment or subscription is created. Back from the comparison restores the previous Free page, its controls, and its scroll position. Free and Premium histories remain separate, and contextual guide progress is retained within the opening.

You can also switch to **Premium** in Settings and use Back to return to the dashboard. Switch back to Free there whenever you want.

- Open **what should I cook?** to see **Balance my week**. This labelled demo card appears first on every new run and illustrates balancing recent picks. Choose it or swipe past it to the usual dishes. **Discover more** offers more balancing suggestions: the current demo uses two vegetable fixtures, which fly in one at a time over the original stack as the card slides left. The first new dish lands on top. With reduced motion enabled, it appears immediately.
- In Stage 1, swipe to **Tomato & garlic pasta**. Tap **Spice it up** in the upper-right corner of its photo. The sample account starts with five selections of this dish in the previous seven days. Preview the chilli-flake swap and choose **Let's cook it** to save that variation. Removing enough recent picks from Loved food also removes the swap offer.
- Select **Tomato & garlic pasta** to preview either of its two sides. Choose a side, then use Back twice to return and try the other. Each choice records its pairing. The next time you choose that main, its most recently chosen available side appears first.
- Compare estimated GBP totals beside dish names. Under **What would help?**, **Something cheaper** opens a lower-cost batch with the usual recovery and Back controls.
- Open **plan my week!** on the dashboard for a sample Monday–Sunday menu with breakfast, lunch and dinner. The quick pasta lunch slot can use a recent Loved food pick. **Save week as PNG** exports all 21 meals in one image with the Premium wine-red background.
- In **Settings**, open the account profile and **Your cooking stats**. Top meals count explicit selections. A separate fixture function supplies the fixed sample variety score.

Swipe left to advance and right to revisit the previous card. Desktop users can drag, use the arrow buttons, or focus the card and press Right/Left. Swiping never commits. Advancing beyond the final dish in a multi-card deck stops at an end frame. Preference cue navigation also stops at an end frame within the current stage or category; the stage action controls progression.

Every deck displays the current card plus the cards remaining ahead of it, capped at five visible layers. Two remaining cards show two layers, four show four, and five or more show five. Browsing forward shrinks the stack and browsing backward restores layers. Preference stacks count the active stage or taste category; explicitly restarting from the end frame restores that deck's full stack. A final card and the single Help me choose suggestion have no rear layers. This rule applies to initial dishes, refined dishes, assisted recovery, and both preference stages.

Cards keep the same width and height for a given viewport as their content changes, using the taller **Balance my week** card as the size reference. Shorter content may leave blank space. This applies across initial and refined dishes, sensory cues and all cuisine/protein/ingredient categories, and every assisted recovery result, including the single **Help me choose** card and Premium’s **Something cheaper** deck. Dimensions respond to viewport resizing, and end frames match the cards. Deck animations, swiping, navigation, and reduced-motion behavior are preserved.

Each time a deck opens, its visible cards fly in from the left and land back to front. This includes entering discovery, opening a new preference category or recovery batch, and returning to a deck. On return, the current card lands last and browsing resumes from the saved position. Returning to a saved end frame restores the frame without a re-deal. Reduced-motion mode displays the stack immediately.

The Stage 2 sensory deck and each Stage 3 category deck stop at a plain end frame after the last cue in both tiers. Its responsive bounds, border, and corners match the actual card. It centres **You have reached the end of the deck**, the **back to the top of the deck?** button, **or swipe right to go back.**, and the stage’s progression button, in that order. The progression button uses the same style as the restart button: **Choose cuisines & ingredients** in Stage 2 or **Find my dishes** in Stage 3. Swiping right or using the previous-card arrow returns to the final cue; forward navigation at the end does not wrap. Ratings are retained, and category tabs remain available. Hide the duplicate outside action only at the end frame. **Choose cuisines & ingredients** advances directly from Stage 2 to Stage 3; **Find my dishes** advances from any Stage 3 category to refined dishes. Neither opens a confirmation dialog. Back restores the end frame. The Full Recipe View’s **Done** action retains its confirmation dialog.

Only the restart button re-deals the active deck. Cue faces fly back from the left in reverse order, with the first cue landing last on top. Browsing and rating input pause during the short sequence; category tabs and page Back remain available and cancel the animation when leaving that deck. Ratings are preserved. Reduced-motion mode restores the first card immediately on restart, including when enabled during a rebuild.

Stage 1, Stage 4, and multi-card assisted recovery decks show a plain, responsive card-sized end frame with **Nothing catches your eye?**, an inside progression button, and **Swipe right to review these options.** The frame matches the actual card’s border and corners. Swiping right or using the previous-card arrow restores the final dish and its actions. Forward navigation at the end stays on the frame. Only the inside button advances: **Choose flavours & textures** opens sensory preferences from Stage 1, **What else can I try?** opens recovery choices from Stage 4, and **Continue** opens the apology from a multi-card recovery batch. Back restores the end-frame position. This applies in both tiers, including Premium’s balancing deck after any expansion and the **Something cheaper** batch.

Each discovery stage has one primary footer action while viewing a card. Stages 1 and 4 use **Let's cook it**, Stage 2 uses **Choose cuisines & ingredients**, and Stage 3 uses **Find my dishes**. The Stage 2 and Stage 3 regular actions have no tick icons; their end-frame actions remain text-only. Multi-card assisted recovery also offers only **Let's cook it** and uses swiping to pass dishes. Hide the outside action row at an end frame, which provides the appropriate inside progression button described above. Only the single **Help me choose** result retains **Not this one** alongside **Let's cook it**; it has no swiping or end frame, and rejection opens the apology directly.

The resting chef stays centred with its feet just above the bottom of the window as the viewport changes. Discovery cards also size their photos to the available height. Longer content, including rating history and full recipes, scrolls vertically. The gallery retains two columns on narrow screens and wraps dish names below each photo.

Top-left Back follows actual page-visit history, including header links, on every applicable page except the main dashboard. The dashboard never shows Back. Returning from a dashboard route restores the revealed choices. Returning from Settings restores the dashboard as it was opened. Confirming Done from a full recipe returns to the resting chef. The hub returns to Home, the recovery chooser, or an apology according to its entry point. Previews return to the filtered hub, full recipes return to their selecting page, and selected sides return through their preview to the main recipe. Page positions, categories, and search are restored; ratings, skips, and selection records are not undone by ordinary Back navigation. Card swipes and control edits stay within a page and do not add history entries. Repeated Back presses move through earlier pages instead of toggling between two screens. This dashboard exception applies on initial load, after using the logo, after returning from another page, and after confirming Done. Confirmed Done from a full recipe ends the flow and clears navigation history.

## Demonstration boundaries

The user approved mobile-first responsive React/TypeScript, three-dish batches, optional independent 1–5 ratings, and short swipe/selection animations as **provisional demo choices**. Reduced-motion preferences disable animations. These choices do not settle later recommendation, profile, storage, or recipe-source decisions.

Recipes, menus, sample prices, and recommendation batches come from local fixtures. The demo makes no recommendation, context-inference, or AI calls. Ratings and skipped refined dishes are retained in current-session state, but do not rank the fixture batches. Explicit commitments record a recipe ID, ISO selection timestamp, and source. The gallery displays these choices. A preview, rating, or Done confirmation adds no entry.

The demo stores selection history in this browser's local storage so it survives reloads. When browser storage is unavailable, the gallery uses the current page's in-memory choices. Navigation, ratings, and guide progress reset on reload. Guide state is never stored in browser storage. Free retains the original local storage format. Premium uses separate storage and seeded selection history. Profile data and the weekly menu are illustrative.

Recipe details and nutrition are illustrative. The gallery uses four cropped photographs from its approved design snapshot. Other dish images reuse SVG viewports from three existing concept PNGs. Related fixtures share images. The dashboard uses layers from the approved tomato chef illustrations. Other mascots and icons are native SVG, and Nunito fonts are bundled locally. All runtime assets are local.

## Validation

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Unit tests cover the four stages, tier switching, bounded recovery, balance-card expansion, swaps, side previews, selection history, and Done semantics. Playwright tests exercise actual controls at mobile and desktop sizes, including touch swipes, keyboard navigation, search, empty results, and horizontal overflow. Deck checks cover remaining-card counts across all routes, category changes, cue end frames with explicit restart and progression actions, finite-deck end frames and their progression actions, and the five-card cap using an expanded test-only fixture. Geometry checks verify consistent card dimensions and control positions while browsing, at end frames, and during insertion, then check responsive sizing and readable content after resizing. Animation checks cover reverse return order, staggered left entry, repeated input, navigation cancellation, and reduced-motion handling. Navigation checks include dashboard Back visibility and main/side Done confirmation, cancellation, and keyboard focus. Browser tests start a local Vite server unless one is already running on port 5173.

The narrow-screen browser checks follow a journey at 280 CSS pixels wide and measure rendered text and controls for clipping. At 320 × 568 and 360 × 640, they also check that the revealed dashboard choices fit before scrolling and that the recovery illustration leaves its heading clear.

## Source layout

| File | Responsibility |
| --- | --- |
| `src/App.tsx` | Screens, accessible controls, and navigation |
| `src/flow.ts` | Pure flow state, page-visit history, and transitions |
| `src/data.ts` | Typed demonstration recipes, cues, and fixed batches |
| `src/styles.css` | Responsive theme, layouts, and reduced-motion behavior |
| `src/components/Artwork.tsx` | Snapshot photo viewports, SVG mascot, and icons |
| `src/components/PremiumComparison.tsx` | Free-tier Premium entry, pricing, feature comparison, and demo upgrade |
| `src/components/SwipeCard.tsx` | Card stacks, swipe and keyboard browsing, deck end frames, and explicit re-deal animation |
| `src/guidance.ts` | Contextual guide copy, group definitions, and eligibility |
| `src/useFeatureGuide.ts` | In-memory guide progress, context, skipping, and replay |
| `src/components/GuideOverlay.tsx` | Modal guidance, live target positioning, and keyboard controls |
| `src/components/guide-overlay.css` | Responsive guide cloud, spotlight, arrow, and motion preferences |
| `src/flow.test.ts` | Flow regression tests |
| `tests/frontend.spec.ts` | Browser journey and interaction checks |

The first frontend implementation is tracked in [issue #7](https://github.com/M0b1000/WhatTheCook/issues/7). The remaining-card stack refinement is tracked in [issue #9](https://github.com/M0b1000/WhatTheCook/issues/9).

Dashboard navigation and Done confirmation are tracked in [issue #11](https://github.com/M0b1000/WhatTheCook/issues/11).

The contextual guide is tracked in [issue #45](https://github.com/M0b1000/WhatTheCook/issues/45). Its [confirmed behavior](PROJECT_CONTEXT.md#contextual-first-use-guide-26-november-2026) and [visual requirements](FRONTEND_DESIGN_DECISIONS.md#contextual-first-use-guide-26-november-2026) are separate from the provisional profile-setup flow.

The compact discovery, recovery, and hub headers and consistent deck dimensions are tracked in [issue #47](https://github.com/M0b1000/WhatTheCook/issues/47).

The Premium comparison and demo upgrade are tracked in [issue #49](https://github.com/M0b1000/WhatTheCook/issues/49).
